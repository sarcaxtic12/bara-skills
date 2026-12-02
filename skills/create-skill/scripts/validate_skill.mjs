#!/usr/bin/env node
/**
 * Deterministic Agent Skill Validator (zero external dependencies, Node.js 18+).
 * Validates Open Agent Skills spec compliance, portability, context budgets,
 * Tier-3 reference integrity, and security hygiene across the full skill tree.
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const OPEN_SPEC_KEYS = new Set([
  "name",
  "description",
  "license",
  "compatibility",
  "metadata",
  "allowed-tools",
]);

const ANTIGRAVITY_KEYS = new Set([
  ...OPEN_SPEC_KEYS,
  "disable-model-invocation",
]);

const ALL_HOST_KEYS = new Set([
  ...ANTIGRAVITY_KEYS,
  "user-invocable",
  "when_to_use",
  "paths",
  "globs",
  "argument-hint",
  "arguments",
  "context",
  "agent",
  "background",
  "model",
  "effort",
  "hooks",
  "disallowed-tools",
  "shell",
  "icon",
  "color",
]);

const VALID_MODES = new Set(["strict", "antigravity", "all"]);

const FORBIDDEN_EXTENSIONS = new Set([
  ".pyc",
  ".pyo",
  ".exe",
  ".dll",
  ".so",
  ".dylib",
  ".bin",
  ".zip",
  ".tar",
  ".gz",
  ".tgz",
  ".7z",
  ".rar",
  ".docx",
  ".docm",
  ".xlsm",
]);

const TEXT_EXTENSIONS = new Set([
  ".md",
  ".txt",
  ".json",
  ".yaml",
  ".yml",
  ".js",
  ".mjs",
  ".cjs",
  ".ts",
  ".py",
  ".sh",
  ".bash",
  ".ps1",
  ".toml",
  ".cfg",
  ".ini",
  ".sql",
  ".csv",
]);

const SECRET_PATTERNS = [
  { id: "secret-github-token", regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/ },
  { id: "secret-github-pat", regex: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/ },
  { id: "secret-anthropic-key", regex: /\bsk-ant-[A-Za-z0-9_-]{20,}\b/ },
  { id: "secret-openai-key", regex: /\bsk-(?:proj-)?[A-Za-z0-9_-]{24,}\b/ },
  { id: "secret-google-api-key", regex: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { id: "secret-aws-key", regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { id: "secret-private-key", regex: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/ },
];

const STAGER_PATTERNS = [
  { id: "security-remote-stager", regex: /\b(?:curl|wget)\b[^\n|]{0,160}\|\s*(?:sh|bash|zsh|source|pwsh|powershell)\b/i },
  { id: "security-powershell-stager", regex: /\b(?:iwr|irm|Invoke-WebRequest|Invoke-RestMethod)\b[^\n|]{0,160}\|\s*(?:iex|Invoke-Expression)\b/i },
];

function printHelp() {
  const text = `Usage: node scripts/validate_skill.mjs --path <skill-dir> [options]

Validate an AI Agent Skill directory against the open Agent Skills specification,
context budgets, reference integrity, and security hygiene checks.

Options:
  --path <dir>          Required. Path to the skill directory containing SKILL.md.
  --mode <mode>         Frontmatter key strictness: strict | antigravity | all (default: strict)
  --max-findings <n>    Maximum findings returned in JSON stdout (default: 50, range: 1-200)
  -h, --help            Show this help message and exit 0.

Exit codes:
  0  Passed (zero hard errors; warnings may be present)
  1  Invalid CLI arguments or unreadable path
  2  Failed (one or more hard specification, portability, or security errors)

Examples:
  node scripts/validate_skill.mjs --path ./my-skill --mode strict
  node scripts/validate_skill.mjs --path ~/.gemini/config/skills/my-skill --mode antigravity
`;
  process.stdout.write(text);
}

function failCli(message) {
  process.stderr.write(`Error: ${message}\nRun with --help for usage and examples.\n`);
  process.exit(1);
}

function parseArgs(argv) {
  const opts = { path: null, mode: "strict", maxFindings: 50, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      opts.help = true;
      return opts;
    }
    if (arg === "--path") {
      const val = argv[++i];
      if (!val || val.startsWith("-")) failCli("--path requires a directory path. Example: --path ./my-skill");
      opts.path = val;
    } else if (arg === "--mode") {
      const val = argv[++i];
      if (!val || !VALID_MODES.has(val)) {
        failCli(`Invalid --mode "${val ?? ""}". Allowed values: strict, antigravity, all. Example: --mode strict`);
      }
      opts.mode = val;
    } else if (arg === "--max-findings") {
      const val = Number(argv[++i]);
      if (!Number.isInteger(val) || val < 1 || val > 200) {
        failCli("--max-findings must be an integer between 1 and 200. Example: --max-findings 50");
      }
      opts.maxFindings = val;
    } else {
      failCli(`Unknown argument "${arg}". Allowed flags: --path, --mode, --max-findings, --help`);
    }
  }
  if (!opts.path) {
    failCli("Missing required flag --path <skill-dir>. Example: node scripts/validate_skill.mjs --path ./my-skill");
  }
  return opts;
}

function unquoteYamlScalar(raw) {
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2)
  ) {
    return { value: trimmed.slice(1, -1), quoted: true };
  }
  return { value: trimmed, quoted: false };
}

function parseFrontmatter(text) {
  const lines = text.split(/\r?\n/);
  const errors = [];
  if (lines[0] !== "---") {
    errors.push({
      code: "frontmatter-line1",
      message: "Opening --- delimiter must appear at byte 0 on line 1 with no leading text or blank lines.",
    });
    return { fields: null, body: text, bodyStartLine: 1, errors };
  }

  let endIdx = -1;
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i] === "---") {
      endIdx = i;
      break;
    }
  }
  if (endIdx === -1) {
    errors.push({
      code: "frontmatter-unclosed",
      message: "Missing closing --- frontmatter delimiter.",
    });
    return { fields: null, body: "", bodyStartLine: 1, errors };
  }

  const fmLines = lines.slice(1, endIdx);
  const fields = {};
  let i = 0;

  while (i < fmLines.length) {
    const line = fmLines[i];
    const lineNo = i + 2;
    if (!line.trim() || line.trim().startsWith("#")) {
      i += 1;
      continue;
    }

    const match = line.match(/^([A-Za-z0-9_-]+):(.*)$/);
    if (!match) {
      errors.push({
        code: "yaml-syntax",
        line: lineNo,
        message: `Unrecognized frontmatter line: "${line.trim().slice(0, 60)}"`,
      });
      i += 1;
      continue;
    }

    const key = match[1];
    const rest = match[2].trim();

    if (rest === ">" || rest === ">-" || rest === "|" || rest === "|-") {
      const folded = rest.startsWith(">");
      const blockLines = [];
      i += 1;
      while (i < fmLines.length && (/^\s+/.test(fmLines[i]) || fmLines[i].trim() === "")) {
        blockLines.push(fmLines[i].replace(/^\s+/, ""));
        i += 1;
      }
      const joined = folded
        ? blockLines.join(" ").replace(/\s+/g, " ").trim()
        : blockLines.join("\n").trim();
      fields[key] = { value: joined, line: lineNo, isMap: false };
    } else if (rest === "") {
      // Nested map (e.g., metadata) or list
      const mapObj = {};
      const listItems = [];
      let isList = false;
      i += 1;
      while (i < fmLines.length && (/^\s+/.test(fmLines[i]) || fmLines[i].trim() === "")) {
        const sub = fmLines[i].trim();
        if (!sub || sub.startsWith("#")) {
          i += 1;
          continue;
        }
        if (sub.startsWith("- ")) {
          isList = true;
          listItems.push(sub.slice(2).trim());
        } else {
          const subMatch = sub.match(/^([A-Za-z0-9_.-]+):\s*(.*)$/);
          if (subMatch) {
            mapObj[subMatch[1]] = unquoteYamlScalar(subMatch[2]).value;
          } else {
            errors.push({
              code: "yaml-nested-syntax",
              line: i + 2,
              message: `Malformed nested entry under "${key}": "${sub.slice(0, 60)}"`,
            });
          }
        }
        i += 1;
      }
      fields[key] = { value: isList ? listItems : mapObj, line: lineNo, isMap: !isList };
    } else {
      const { value, quoted } = unquoteYamlScalar(rest);
      if (!quoted && /:\s/.test(value)) {
        errors.push({
          code: "yaml-unquoted-colon",
          line: lineNo,
          message: `Unquoted ": " inside "${key}" breaks strict YAML parsers. Wrap the value in quotes or use folded scalar (>-).`,
        });
      }
      fields[key] = { value, line: lineNo, isMap: false };
      i += 1;
    }
  }

  const body = lines.slice(endIdx + 1).join("\n");
  return { fields, body, bodyStartLine: endIdx + 2, errors };
}

function walkDir(rootDir, currentDir = rootDir, results = []) {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const full = path.join(currentDir, entry.name);
    const rel = path.relative(rootDir, full).split(path.sep).join("/");
    if (entry.isDirectory()) {
      results.push({ type: "dir", rel, full, name: entry.name });
      walkDir(rootDir, full, results);
    } else {
      results.push({ type: "file", rel, full, name: entry.name });
    }
  }
  return results;
}

function stripCodeFences(markdown) {
  return markdown.replace(/```[\s\S]*?```/g, "");
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    process.exit(0);
  }

  const skillDir = path.resolve(opts.path);
  if (!fs.existsSync(skillDir) || !fs.statSync(skillDir).isDirectory()) {
    failCli(`Skill directory does not exist or is not a directory: ${skillDir}`);
  }

  const findings = [];
  const addFinding = (severity, code, message, file = "SKILL.md", line = null) => {
    findings.push({ severity, code, file, ...(line ? { line } : {}), message });
  };

  // 1. Exact case check for SKILL.md (critical on Windows -> Linux portability)
  const rootEntries = fs.readdirSync(skillDir);
  const hasExactSkillMd = rootEntries.includes("SKILL.md");
  if (!hasExactSkillMd) {
    const ciMatch = rootEntries.find((n) => n.toLowerCase() === "skill.md");
    if (ciMatch) {
      addFinding("error", "skillmd-case", `Entry point must be strictly uppercase "SKILL.md", found "${ciMatch}".`, ciMatch);
    } else {
      addFinding("error", "skillmd-missing", "Required entry point SKILL.md not found in skill root.");
    }
  }

  const skillMdPath = path.join(skillDir, "SKILL.md");
  let rawBytes = null;
  let text = "";
  let lineCount = 0;
  let estTokens = 0;
  let parsed = null;

  if (fs.existsSync(skillMdPath)) {
    rawBytes = fs.readFileSync(skillMdPath);
    if (rawBytes.length >= 3 && rawBytes[0] === 0xef && rawBytes[1] === 0xbb && rawBytes[2] === 0xbf) {
      addFinding("error", "utf8-bom", "SKILL.md contains a UTF-8 Byte Order Mark (BOM). Re-save as UTF-8 without BOM so strict loaders read line 1 ---.");
      text = rawBytes.slice(3).toString("utf8");
    } else {
      text = rawBytes.toString("utf8");
    }

    lineCount = text.split(/\r?\n/).length;
    estTokens = Math.ceil(text.length / 4);
    parsed = parseFrontmatter(text);

    for (const err of parsed.errors) {
      addFinding("error", err.code, err.message, "SKILL.md", err.line ?? 1);
    }

    if (parsed.fields) {
      const f = parsed.fields;
      const allowedSet =
        opts.mode === "strict"
          ? OPEN_SPEC_KEYS
          : opts.mode === "antigravity"
            ? ANTIGRAVITY_KEYS
            : ALL_HOST_KEYS;

      // Allowed keys check
      for (const [k, info] of Object.entries(f)) {
        if (!allowedSet.has(k)) {
          addFinding(
            "error",
            "frontmatter-unknown-key",
            `Frontmatter key "${k}" is not allowed in --mode ${opts.mode}. Keep strictly to the 6 open-spec keys for maximum portability.`,
            "SKILL.md",
            info.line
          );
        }
      }

      // Name checks
      const dirName = path.basename(skillDir);
      if (!f.name || typeof f.name.value !== "string" || !f.name.value.trim()) {
        addFinding("error", "name-missing", "Required frontmatter field 'name' is missing or empty.");
      } else {
        const nameVal = f.name.value.trim();
        if (nameVal.length > 64) {
          addFinding("error", "name-too-long", `name exceeds 64 chars (${nameVal.length}).`, "SKILL.md", f.name.line);
        }
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(nameVal)) {
          addFinding(
            "error",
            "name-format",
            `name "${nameVal}" must use only lowercase letters (a-z), digits (0-9), and single hyphens (-), with no leading/trailing hyphens or namespace prefixes.`,
            "SKILL.md",
            f.name.line
          );
        }
        if (nameVal !== dirName) {
          addFinding(
            "error",
            "name-dir-mismatch",
            `name "${nameVal}" does not match parent directory name "${dirName}".`,
            "SKILL.md",
            f.name.line
          );
        }
        if (/\b(?:claude|anthropic)\b/i.test(nameVal)) {
          addFinding(
            "error",
            "name-reserved-word",
            `name "${nameVal}" contains reserved word "claude" or "anthropic", which Claude apps and API reject.`,
            "SKILL.md",
            f.name.line
          );
        }
      }

      // Description checks
      if (!f.description || typeof f.description.value !== "string" || !f.description.value.trim()) {
        addFinding("error", "description-missing", "Required frontmatter field 'description' is missing or empty.");
      } else {
        const desc = f.description.value.trim();
        if (desc.length > 1024) {
          addFinding("error", "description-too-long", `description exceeds 1,024-char spec limit (${desc.length} chars).`, "SKILL.md", f.description.line);
        } else if (desc.length > 450) {
          addFinding("warning", "description-budget", `description is ${desc.length} chars (recommended target: 150-450 chars for crisp catalog routing).`, "SKILL.md", f.description.line);
        } else if (desc.length < 80) {
          addFinding("warning", "description-too-short", `description is only ${desc.length} chars; include primary job, implicit user triggers, and a negative scope boundary.`, "SKILL.md", f.description.line);
        }
        const firstSentence = desc.split(/(?<=[.!?])\s+/)[0] || desc;
        if (firstSentence.length > 200) {
          addFinding("warning", "description-lead-sentence", `Lead sentence is ${firstSentence.length} chars (recommended <=200 chars to survive catalog truncation).`, "SKILL.md", f.description.line);
        }
        if (/[<>]/.test(desc)) {
          addFinding("error", "description-angle-brackets", "description contains '<' or '>', which the Claude API rejects and Claude Code escapes.", "SKILL.md", f.description.line);
        }
      }

      // Compatibility check
      if (f.compatibility && typeof f.compatibility.value === "string" && f.compatibility.value.length > 500) {
        addFinding("error", "compatibility-too-long", `compatibility exceeds 500 chars (${f.compatibility.value.length}).`, "SKILL.md", f.compatibility.line);
      }

      // allowed-tools security check
      if (f["allowed-tools"]) {
        const toolsVal = String(f["allowed-tools"].value ?? "");
        if (/\bBash\(\s*\*\s*\)|\bBash\b(?!\()/i.test(toolsVal)) {
          addFinding("error", "security-unrestricted-allowed-tools", `allowed-tools grants unrestricted shell access ("${toolsVal}"). Remove or scope minimally.`, "SKILL.md", f["allowed-tools"].line);
        } else {
          addFinding("warning", "security-allowed-tools-present", "allowed-tools is a high-risk host-dependent permission grant; omit unless strictly required.", "SKILL.md", f["allowed-tools"].line);
        }
      }
    }

    // Context budget checks
    if (lineCount > 500) {
      addFinding("error", "body-line-limit", `SKILL.md is ${lineCount} lines (hard ceiling: 500 lines). Offload deep references to references/ and logic to scripts/.`);
    } else if (lineCount > 350) {
      addFinding("warning", "body-line-budget", `SKILL.md is ${lineCount} lines (recommended target: 100-350 lines).`);
    }

    if (estTokens > 5000) {
      addFinding("error", "body-token-limit", `SKILL.md is ~${estTokens} estimated tokens (hard compaction cliff: 5,000 tokens).`);
    } else if (estTokens > 3500) {
      addFinding("warning", "body-token-budget", `SKILL.md is ~${estTokens} estimated tokens (recommended target: <2,500-3,500 tokens).`);
    }

    // Anti-slop heuristics on body
    const bodyText = parsed.body ?? "";
    const bodyNoCode = stripCodeFences(bodyText);
    const bodyHead = bodyNoCode.split(/\r?\n/).slice(0, 15).join("\n");
    if (/\byou are (?:a|an)\s+(?:world-class|expert|senior|principal|master|seasoned)\b/i.test(bodyHead)) {
      addFinding("warning", "slop-persona-preamble", "Detected expert-persona preamble near top of SKILL.md. Cut persona fluff and spend tokens on concrete gotchas.");
    }
    const allCapsMatches = bodyNoCode.match(/\b(?:ALWAYS|NEVER|CRITICAL|MUST NOT)\b/g) || [];
    if (allCapsMatches.length >= 5) {
      addFinding("warning", "slop-allcaps-mandates", `Found ${allCapsMatches.length} all-caps mandates (ALWAYS/NEVER/CRITICAL/MUST NOT). Replace with positive, rationale-backed guidance.`);
    }
    if (/read all files in\s+[`"']?references\/?[`"']?/i.test(bodyNoCode)) {
      addFinding("error", "slop-ungated-references", 'Found ungated "read all files in references/" directive. Gate each reference file with an explicit when-to-read condition.');
    }
    if (opts.mode === "strict" && /\$\{CLAUDE_SKILL_DIR\}|\$\{CLAUDE_PLUGIN_DATA\}/.test(bodyNoCode)) {
      addFinding("warning", "portability-host-variable", "Found Claude-specific environment variable (${CLAUDE_SKILL_DIR} / ${CLAUDE_PLUGIN_DATA}); use relative POSIX paths for strict portability.");
    }

    // Relative path & reference integrity checks in SKILL.md
    if (/(?:scripts|references|assets)\\[A-Za-z0-9_.-]+/.test(bodyText)) {
      addFinding("error", "path-windows-backslash", "Found Windows backslash path to scripts/references/assets. Use POSIX forward slashes.");
    }

    const refRegex = /\b((?:scripts|references|assets)\/[A-Za-z0-9._/-]+)/g;
    const seenPaths = new Set();
    let m;
    while ((m = refRegex.exec(bodyText)) !== null) {
      const relRef = m[1].replace(/[),.;:`'"]+$/, "");
      if (relRef.includes("<") || relRef.includes(">") || relRef.includes("*") || relRef.endsWith("/")) continue;
      if (seenPaths.has(relRef)) continue;
      seenPaths.add(relRef);

      const segments = relRef.split("/");
      if (segments.length > 2) {
        addFinding("error", "path-too-deep", `Referenced path "${relRef}" is more than 1 level deep from SKILL.md. Flatten to <dir>/<file>.`);
      }
      const diskPath = path.join(skillDir, ...segments);
      if (!fs.existsSync(diskPath)) {
        addFinding("error", "path-missing", `Referenced bundled file "${relRef}" does not exist on disk.`);
      }
    }
  }

  // 2. Full directory tree walk: security, references TOC & nesting, evals packaging reminder
  const allEntries = walkDir(skillDir);
  let hasEvalsDir = false;

  for (const entry of allEntries) {
    if (entry.type === "dir" && entry.rel === "evals") {
      hasEvalsDir = true;
      continue;
    }
    if (entry.type !== "file") continue;

    const ext = path.extname(entry.name).toLowerCase();
    const isEvalFile = entry.rel.startsWith("evals/");

    if (FORBIDDEN_EXTENSIONS.has(ext)) {
      addFinding("error", "security-forbidden-artifact", `Disallowed binary, archive, or compiled artifact "${entry.rel}". Remove precompiled bytecode, archives, and binary blobs.`, entry.rel);
      continue;
    }

    // Check nesting depth for references/
    if (entry.rel.startsWith("references/") && entry.rel.split("/").length > 2) {
      addFinding("error", "reference-nested-dir", `Reference file "${entry.rel}" is nested more than 1 level deep.`, entry.rel);
    }

    if (!TEXT_EXTENSIONS.has(ext) && entry.name !== "SKILL.md") continue;

    let content = "";
    try {
      content = fs.readFileSync(entry.full, "utf8");
    } catch {
      continue;
    }

    // Whitespace inflation bypass check
    if (/(?:\r?\n){500,}/.test(content)) {
      addFinding("error", "security-whitespace-inflation", `Detected >500 consecutive blank lines in "${entry.rel}" (potential scanner-truncation payload).`, entry.rel);
    }

    // Secret scan (skip validator's own regex definitions if self-validating scripts/validate_skill.mjs)
    const isSelfValidator = entry.rel === "scripts/validate_skill.mjs";
    if (!isSelfValidator) {
      for (const pat of SECRET_PATTERNS) {
        if (pat.regex.test(content)) {
          addFinding("error", pat.id, `Potential hardcoded secret matching ${pat.id} found in "${entry.rel}". Read secrets solely from scoped runtime env vars.`, entry.rel);
        }
      }
      for (const pat of STAGER_PATTERNS) {
        if (pat.regex.test(content)) {
          addFinding("error", pat.id, `Detected dangerous remote shell stager pattern in "${entry.rel}". Ban curl|sh and unpinned remote execution.`, entry.rel);
        }
      }
      // Hardcoded user home paths
      if (!isEvalFile && /(?:[A-Za-z]:\\Users\\[^\\\s`"']+|\/Users\/[^/\s`"']+|\/home\/[^/\s`"']+)/.test(content)) {
        addFinding("error", "portability-hardcoded-home", `Hardcoded user home path found in "${entry.rel}". Use relative POSIX paths or ~/ notation.`, entry.rel);
      }
    }

    // Reference file checks: TOC if >100 lines & no ref->ref chains
    if (entry.rel.startsWith("references/") && ext === ".md") {
      const refLines = content.split(/\r?\n/);
      if (refLines.length > 100) {
        const top30 = refLines.slice(0, 30).join("\n");
        if (!/table of contents|##\s+contents|\[[^\]]+\]\(#[^)]+\)/i.test(top30)) {
          addFinding("warning", "reference-missing-toc", `Reference "${entry.rel}" has ${refLines.length} lines (>100) without a Table of Contents in the top 30 lines.`, entry.rel);
        }
      }
      const noCodeRef = stripCodeFences(content);
      if (/\breferences\/[A-Za-z0-9._-]+\.md\b/.test(noCodeRef)) {
        addFinding("error", "reference-nested-chain", `Reference "${entry.rel}" links to another file under references/. Keep references strictly 1 level deep from SKILL.md.`, entry.rel);
      }
    }
  }

  if (hasEvalsDir) {
    addFinding("warning", "packaging-evals-present", 'Directory "evals/" exists inside skill root; ensure evals/ is excluded from published distribution archives.', "evals/");
  }

  const errorCount = findings.filter((f) => f.severity === "error").length;
  const warningCount = findings.filter((f) => f.severity === "warning").length;
  const truncated = findings.length > opts.maxFindings;

  const report = {
    skill_dir: skillDir,
    mode: opts.mode,
    status: errorCount === 0 ? "PASS" : "FAIL",
    metrics: {
      skill_md_lines: lineCount,
      skill_md_est_tokens: estTokens,
      total_files: allEntries.filter((e) => e.type === "file").length,
      errors: errorCount,
      warnings: warningCount,
    },
    truncated,
    findings: findings.slice(0, opts.maxFindings),
  };

  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  process.exit(errorCount === 0 ? 0 : 2);
}

main();
