#!/usr/bin/env node
/**
 * scan_repo.mjs — Zero-dependency read-only repository reconnaissance CLI
 * for the audit-architecture skill.
 *
 * Satisfies the 10 Agentic CLI Standards:
 * - Zero interactive prompts
 * - Node.js 18+ stdlib only
 * - Concise --help contract
 * - Actionable error messages on stderr
 * - Structured JSON/summary stdout separated from stderr diagnostics
 * - Bounded stdout (<4,000 chars default) with --output <file> option
 * - Read-only and idempotent
 * - Closed input validation
 * - Safe argument-array git invocation (no shell interpolation)
 * - Distinct exit codes: 0 success, 1 invalid args/unreadable path, 2 scan error
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import process from 'node:process';

const SKIP_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'build',
  'out',
  'target',
  '.next',
  '.nuxt',
  '.svelte-kit',
  '.venv',
  'venv',
  '__pycache__',
  'vendor',
  '.gradle',
  '.idea',
  '.vscode',
  'coverage',
  '.cache',
  'bin',
  'obj',
  '.terraform',
]);

const SOURCE_EXTS = new Set([
  '.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx',
  '.py', '.go', '.rs', '.java', '.kt', '.kts',
  '.cs', '.rb', '.php', '.c', '.cc', '.cpp', '.h', '.hpp',
  '.swift', '.dart', '.ex', '.exs', '.scala', '.sql', '.sh',
]);

const MAX_SCAN_FILE_BYTES = 256 * 1024;
const MAX_SAMPLE_HITS = 5;
const MAX_STDOUT_CHARS = 3800;

const USAGE = `scan_repo.mjs — Read-only architecture reconnaissance scanner

Usage:
  node scripts/scan_repo.mjs --path <dir> [--format json|summary] [--max-files <n>] [--output <file>]

Options:
  --path <dir>       Required. Root directory of the target repository.
  --format <fmt>     Optional. Output format: "json" (default) or "summary".
  --max-files <n>    Optional. Max files to traverse (1..50000, default: 2000).
  --output <file>    Optional. Write full output to <file>, or "-" for raw stdout.
  -h, --help         Show this help text and exit 0.

Exit codes:
  0  Scan succeeded.
  1  Invalid CLI arguments or unreadable target path.
  2  Unexpected scan or output I/O error.

Examples:
  node scripts/scan_repo.mjs --path . --format json
  node scripts/scan_repo.mjs --path /repo --format summary --max-files 5000`;

function failArg(message) {
  process.stderr.write(`Error: ${message}\nRun with --help for usage.\n`);
  process.exit(1);
}

function parseArgs(argv) {
  const opts = {
    targetPath: null,
    format: 'json',
    maxFiles: 2000,
    output: null,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
      return opts;
    }
    if (arg === '--path') {
      const val = argv[++i];
      if (!val || val.startsWith('--')) failArg('Missing value for --path. Example: --path .');
      opts.targetPath = val;
    } else if (arg === '--format') {
      const val = argv[++i];
      if (val !== 'json' && val !== 'summary') {
        failArg(`Invalid --format "${val ?? ''}". Allowed values: json, summary.`);
      }
      opts.format = val;
    } else if (arg === '--max-files') {
      const val = argv[++i];
      const parsed = Number.parseInt(val, 10);
      if (!Number.isFinite(parsed) || String(parsed) !== val || parsed < 1 || parsed > 50000) {
        failArg(`Invalid --max-files "${val ?? ''}". Provide an integer between 1 and 50000.`);
      }
      opts.maxFiles = parsed;
    } else if (arg === '--output') {
      const val = argv[++i];
      if (!val || (val.startsWith('--') && val !== '-')) {
        failArg('Missing value for --output. Provide a file path or "-".');
      }
      opts.output = val;
    } else {
      failArg(`Unknown argument "${arg}". Allowed flags: --path, --format, --max-files, --output, --help.`);
    }
  }

  if (!opts.targetPath) {
    failArg('Missing required flag --path <dir>. Example: node scripts/scan_repo.mjs --path . --format json');
  }
  return opts;
}

function toPosix(relPath) {
  return relPath.split(path.sep).join('/');
}

function isTestFile(relPosix) {
  const base = path.posix.basename(relPosix);
  const lower = relPosix.toLowerCase();
  return (
    /(?:^|\/)(?:__tests__|tests?|spec)\//.test(lower) ||
    /\.(?:test|spec)\.[^.]+$/i.test(base) ||
    /^test_.*\.py$/i.test(base) ||
    /_test\.go$/i.test(base) ||
    /(?:Test|Tests)\.(?:java|kt|cs|rb|php)$/i.test(base)
  );
}

function detectGitHotspots(rootDir) {
  const gitDir = path.join(rootDir, '.git');
  if (!fs.existsSync(gitDir)) {
    return { available: false, reason: 'no .git directory', top_files: [] };
  }
  try {
    const out = execFileSync(
      'git',
      ['-C', rootDir, 'log', '-n', '200', '--name-only', '--pretty=format:'],
      { encoding: 'utf8', timeout: 5000, maxBuffer: 4 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] }
    );
    const counts = new Map();
    for (const rawLine of out.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) continue;
      counts.set(line, (counts.get(line) || 0) + 1);
    }
    const topFiles = [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([file, commits]) => ({ file, commits }));
    return { available: true, commits_sampled: 200, top_files: topFiles };
  } catch (err) {
    return { available: false, reason: err.code || 'git_unavailable', top_files: [] };
  }
}

function addSample(bucket, location) {
  bucket.count += 1;
  if (bucket.samples.length < MAX_SAMPLE_HITS) {
    bucket.samples.push(location);
  }
}

function scanSourceContent(relPosix, content, smells, fitnessSet, testToolSet) {
  const lines = content.split(/\r?\n/);
  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];
    const loc = `${relPosix}:${idx + 1}`;

    if (/(?:@ts-ignore|@ts-expect-error|eslint-disable|#\s*noqa\b|#\s*type:\s*ignore|@SuppressWarnings|\bnolint\b)/.test(line)) {
      addSample(smells.lint_suppressions, loc);
    }
    if (/(?:catch\s*\([^)]*\)\s*\{\s*\}|catch\s*\{\s*\}|except(?:\s+(?:Exception|BaseException))?\s*:\s*(?:pass|\.\.\.)\s*$)/.test(line)) {
      addSample(smells.broad_or_empty_catches, loc);
    }
    if (/(?:shell\s*:\s*true|shell\s*=\s*True|\beval\s*\(|dangerouslySetInnerHTML|execSync\s*\([^)]*\$\{)/.test(line)) {
      addSample(smells.shell_or_eval_risks, loc);
    }
    if (/(?:\b(?:it|test|describe)\.skip\s*\(|@pytest\.mark\.skip\b|\bSkipTest\b|\bt\.Skip\s*\()/.test(line)) {
      addSample(smells.skipped_tests, loc);
    }
    if (/\b(?:TODO|FIXME|HACK|XXX)\b/.test(line)) {
      smells.todo_fixme_count += 1;
    }
    if (/\b(?:ArchUnit|ArchUnitNET|NetArchTest|pytestarch|SpringModulith|ApplicationModules)\b/.test(line)) {
      fitnessSet.add(`code-ref:${relPosix}`);
    }
    if (/\b(?:hypothesis|fast-check|jqwik|stryker|pitest|QuickCheck)\b/i.test(line)) {
      testToolSet.add(line.match(/\b(?:hypothesis|fast-check|jqwik|stryker|pitest|QuickCheck)\b/i)[0].toLowerCase());
    }
  }
}

function scanRepository(rootDir, maxFiles) {
  const extCounts = new Map();
  const ecosystems = new Set();
  const manifests = [];
  const lockfiles = [];
  const ciWorkflows = [];
  const fitnessConfigs = new Set();
  const testTools = new Set();
  const governanceDocs = {};
  const adrFiles = [];

  const smells = {
    lint_suppressions: { count: 0, samples: [] },
    broad_or_empty_catches: { count: 0, samples: [] },
    shell_or_eval_risks: { count: 0, samples: [] },
    skipped_tests: { count: 0, samples: [] },
    todo_fixme_count: 0,
  };

  let filesScanned = 0;
  let sourceFilesScanned = 0;
  let testFilesCount = 0;
  let capped = false;
  let unreadableCount = 0;

  const queue = [''];

  while (queue.length > 0 && !capped) {
    const relDir = queue.shift();
    const absDir = relDir ? path.join(rootDir, relDir) : rootDir;
    let entries;
    try {
      entries = fs.readdirSync(absDir, { withFileTypes: true });
    } catch {
      unreadableCount += 1;
      continue;
    }

    entries.sort((a, b) => a.name.localeCompare(b.name));

    for (const entry of entries) {
      if (filesScanned >= maxFiles) {
        capped = true;
        break;
      }
      const relPath = relDir ? path.join(relDir, entry.name) : entry.name;
      const relPosix = toPosix(relPath);

      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) {
          queue.push(relPath);
        }
        continue;
      }

      if (!entry.isFile()) continue;
      filesScanned += 1;

      const base = entry.name;
      const lower = relPosix.toLowerCase();
      const ext = path.extname(base).toLowerCase() || '(none)';
      extCounts.set(ext, (extCounts.get(ext) || 0) + 1);

      if (isTestFile(relPosix)) testFilesCount += 1;

      // Manifests & ecosystems
      if (base === 'package.json') { manifests.push(relPosix); ecosystems.add('node/js'); }
      else if (base === 'tsconfig.json') { ecosystems.add('typescript'); }
      else if (base === 'pyproject.toml' || base === 'requirements.txt' || base === 'setup.py') { manifests.push(relPosix); ecosystems.add('python'); }
      else if (base === 'go.mod') { manifests.push(relPosix); ecosystems.add('go'); }
      else if (base === 'Cargo.toml') { manifests.push(relPosix); ecosystems.add('rust'); }
      else if (base === 'pom.xml' || /^build\.gradle(\.kts)?$/.test(base)) { manifests.push(relPosix); ecosystems.add('java/kotlin'); }
      else if (base.endsWith('.csproj') || base.endsWith('.sln')) { manifests.push(relPosix); ecosystems.add('dotnet'); }
      else if (base === 'Gemfile') { manifests.push(relPosix); ecosystems.add('ruby'); }
      else if (base === 'composer.json') { manifests.push(relPosix); ecosystems.add('php'); }
      else if (base === 'Dockerfile' || /^docker-compose.*\.ya?ml$/i.test(base)) { manifests.push(relPosix); }

      // Lockfiles
      if ([
        'package-lock.json', 'pnpm-lock.yaml', 'yarn.lock', 'bun.lock', 'bun.lockb',
        'uv.lock', 'poetry.lock', 'Pipfile.lock', 'go.sum', 'Cargo.lock',
        'Gemfile.lock', 'composer.lock', 'packages.lock.json',
      ].includes(base)) {
        lockfiles.push(relPosix);
      }

      // CI workflows
      if (
        lower.startsWith('.github/workflows/') ||
        base === '.gitlab-ci.yml' ||
        base === 'Jenkinsfile' ||
        base === 'Makefile' ||
        base === 'Justfile'
      ) {
        ciWorkflows.push(relPosix);
      }

      // Fitness function configs
      if (
        /^\.dependency-cruiser\./.test(base) ||
        base === '.importlinter' ||
        base === '.go-arch-lint.yml' ||
        base === 'packwerk.yml' ||
        base === 'nx.json'
      ) {
        fitnessConfigs.add(relPosix);
      }

      // Mutation/property test configs
      if (/^stryker\.conf\./i.test(base)) testTools.add('stryker');

      // Governance docs at root or docs/
      if (['ARCHITECTURE.md', 'AGENTS.md', 'CLAUDE.md', 'GEMINI.md', 'README.md', 'SPEC.md'].includes(base) && !relDir) {
        try {
          const text = fs.readFileSync(path.join(rootDir, relPath), 'utf8');
          governanceDocs[base] = {
            path: relPosix,
            lines: text.split(/\r?\n/).length,
            bytes: Buffer.byteLength(text, 'utf8'),
          };
        } catch {
          governanceDocs[base] = { path: relPosix, error: 'unreadable' };
        }
      }
      if (/^docs\/adr\/.*\.md$/i.test(lower)) {
        adrFiles.push(relPosix);
      }

      // Scan source files for smell indicators
      if (SOURCE_EXTS.has(ext)) {
        const absFile = path.join(rootDir, relPath);
        try {
          const stat = fs.statSync(absFile);
          if (stat.size <= MAX_SCAN_FILE_BYTES) {
            sourceFilesScanned += 1;
            const text = fs.readFileSync(absFile, 'utf8');
            scanSourceContent(relPosix, text, smells, fitnessConfigs, testTools);
          }
        } catch {
          unreadableCount += 1;
        }
      }
    }
  }

  const topExtensions = [...extCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([ext, count]) => ({ ext, count }));

  const hasPkgManifest = manifests.some((m) =>
    /(?:package\.json|pyproject\.toml|go\.mod|Cargo\.toml|Gemfile|composer\.json)$/.test(m)
  );

  return {
    target_path: toPosix(path.resolve(rootDir)),
    summary: {
      files_scanned: filesScanned,
      source_files_scanned: sourceFilesScanned,
      test_files_detected: testFilesCount,
      capped,
      max_files: maxFiles,
      unreadable_entries: unreadableCount,
      ecosystems: [...ecosystems].sort(),
      top_extensions: topExtensions,
    },
    manifests_and_lockfiles: {
      manifests: manifests.slice(0, 15),
      manifests_total: manifests.length,
      lockfiles: lockfiles.slice(0, 10),
      lockfiles_total: lockfiles.length,
      missing_lockfile_risk: hasPkgManifest && lockfiles.length === 0,
    },
    governance_docs: {
      root_files: governanceDocs,
      adr_count: adrFiles.length,
      adr_samples: adrFiles.slice(0, 5),
    },
    ci_and_fitness: {
      ci_files: ciWorkflows.slice(0, 10),
      fitness_configs: [...fitnessConfigs].sort().slice(0, 10),
      advanced_test_tools: [...testTools].sort(),
    },
    code_smell_indicators: smells,
    git_hotspots: detectGitHotspots(rootDir),
  };
}

function formatSummary(report) {
  const lines = [
    `Repo Scan Summary: ${report.target_path}`,
    `- Files scanned: ${report.summary.files_scanned} (source: ${report.summary.source_files_scanned}, tests: ${report.summary.test_files_detected}, capped: ${report.summary.capped})`,
    `- Ecosystems: ${report.summary.ecosystems.join(', ') || 'none detected'}`,
    `- Manifests (${report.manifests_and_lockfiles.manifests_total}): ${report.manifests_and_lockfiles.manifests.slice(0, 6).join(', ') || 'none'}`,
    `- Lockfiles (${report.manifests_and_lockfiles.lockfiles_total}): ${report.manifests_and_lockfiles.lockfiles.slice(0, 6).join(', ') || 'none'} (missing_risk=${report.manifests_and_lockfiles.missing_lockfile_risk})`,
    `- Governance docs: ${Object.keys(report.governance_docs.root_files).map((k) => `${k}(${report.governance_docs.root_files[k].lines ?? '?'}L)`).join(', ') || 'none'}; ADRs: ${report.governance_docs.adr_count}`,
    `- CI files: ${report.ci_and_fitness.ci_files.join(', ') || 'none'}`,
    `- Fitness configs: ${report.ci_and_fitness.fitness_configs.join(', ') || 'none'}`,
    `- Advanced test tools: ${report.ci_and_fitness.advanced_test_tools.join(', ') || 'none'}`,
    `- Smell hints: lint_suppressions=${report.code_smell_indicators.lint_suppressions.count}, broad_catches=${report.code_smell_indicators.broad_or_empty_catches.count}, shell_eval=${report.code_smell_indicators.shell_or_eval_risks.count}, skipped_tests=${report.code_smell_indicators.skipped_tests.count}, todo_fixme=${report.code_smell_indicators.todo_fixme_count}`,
    `- Git hotspots: ${report.git_hotspots.available ? report.git_hotspots.top_files.slice(0, 5).map((h) => `${h.file}(${h.commits})`).join(', ') || 'none' : `unavailable (${report.git_hotspots.reason})`}`,
  ];
  return lines.join('\n') + '\n';
}

function boundJsonOutput(report) {
  let serialized = JSON.stringify(report, null, 2);
  if (serialized.length <= MAX_STDOUT_CHARS) return serialized + '\n';

  // Trim sample arrays progressively to stay strictly under harness truncation ceiling
  const trimmed = structuredClone(report);
  for (const key of ['lint_suppressions', 'broad_or_empty_catches', 'shell_or_eval_risks', 'skipped_tests']) {
    trimmed.code_smell_indicators[key].samples = trimmed.code_smell_indicators[key].samples.slice(0, 2);
  }
  trimmed.manifests_and_lockfiles.manifests = trimmed.manifests_and_lockfiles.manifests.slice(0, 8);
  trimmed.ci_and_fitness.ci_files = trimmed.ci_and_fitness.ci_files.slice(0, 5);
  trimmed.git_hotspots.top_files = trimmed.git_hotspots.top_files.slice(0, 5);
  trimmed.stdout_truncated = true;

  serialized = JSON.stringify(trimmed);
  if (serialized.length > MAX_STDOUT_CHARS) {
    process.stderr.write('Warning: Output exceeded stdout cap; emitting minimal summary. Use --output <file> for full report.\n');
    const minimal = {
      target_path: report.target_path,
      stdout_truncated: true,
      summary: report.summary,
      manifests_total: report.manifests_and_lockfiles.manifests_total,
      lockfiles_total: report.manifests_and_lockfiles.lockfiles_total,
      missing_lockfile_risk: report.manifests_and_lockfiles.missing_lockfile_risk,
      governance_docs: Object.keys(report.governance_docs.root_files),
      adr_count: report.governance_docs.adr_count,
      fitness_configs: report.ci_and_fitness.fitness_configs.slice(0, 5),
      smell_counts: {
        lint_suppressions: report.code_smell_indicators.lint_suppressions.count,
        broad_or_empty_catches: report.code_smell_indicators.broad_or_empty_catches.count,
        shell_or_eval_risks: report.code_smell_indicators.shell_or_eval_risks.count,
        skipped_tests: report.code_smell_indicators.skipped_tests.count,
        todo_fixme_count: report.code_smell_indicators.todo_fixme_count,
      },
    };
    return JSON.stringify(minimal) + '\n';
  }
  return serialized + '\n';
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    process.stdout.write(USAGE + '\n');
    process.exit(0);
  }

  let stat;
  try {
    stat = fs.statSync(opts.targetPath);
  } catch (err) {
    failArg(`Target path "${opts.targetPath}" is not readable (${err.code || err.message}). Provide an existing directory.`);
  }
  if (!stat.isDirectory()) {
    failArg(`Target path "${opts.targetPath}" is not a directory. Pass the repository root folder.`);
  }

  let report;
  try {
    report = scanRepository(opts.targetPath, opts.maxFiles);
  } catch (err) {
    process.stderr.write(`Scan error: ${err.message}\n`);
    process.exit(2);
  }

  const fullText = opts.format === 'summary' ? formatSummary(report) : JSON.stringify(report, null, 2) + '\n';

  if (opts.output && opts.output !== '-') {
    try {
      fs.mkdirSync(path.dirname(path.resolve(opts.output)), { recursive: true });
      fs.writeFileSync(opts.output, fullText, 'utf8');
      process.stdout.write(JSON.stringify({ status: 'ok', output_file: toPosix(path.resolve(opts.output)), files_scanned: report.summary.files_scanned }) + '\n');
      process.exit(0);
    } catch (err) {
      process.stderr.write(`Failed to write output file "${opts.output}": ${err.message}\n`);
      process.exit(2);
    }
  }

  if (opts.output === '-') {
    process.stdout.write(fullText);
  } else if (opts.format === 'summary') {
    process.stdout.write(fullText);
  } else {
    process.stdout.write(boundJsonOutput(report));
  }
  process.exit(0);
}

main();
