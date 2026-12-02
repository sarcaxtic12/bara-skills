# Authoring Quality, Agentic Scripts, Security, and CI Governance

## Table of Contents
- [1. Context Budgets and Runtime Cliffs](#1-context-budgets-and-runtime-cliffs)
- [2. Calibrating Freedom and Modern Prompting Rules](#2-calibrating-freedom-and-modern-prompting-rules)
- [3. Ten Agentic CLI Script Standards](#3-ten-agentic-cli-script-standards)
- [4. Eight-Point Binary Pre-Shipping Pruning Gate](#4-eight-point-binary-pre-shipping-pruning-gate)
- [5. Security Controls (OWASP AST01–AST10)](#5-security-controls-owasp-ast01ast10)
- [6. CI/CD Validation Gates and Maintenance](#6-cicd-validation-gates-and-maintenance)

---

## 1. Context Budgets and Runtime Cliffs

Context rot is driven by signal-to-noise ratio: over 60% of wild skill text is non-core prose, and cutting non-actionable prose actively improves functional quality while protecting rules from compaction truncation.

| Component | Recommended Target | Hard Ceiling / Runtime Cliff | Action When Exceeded |
| :--- | :--- | :--- | :--- |
| **Tier-1 `name`** | 10–30 chars (2–4 hyphenated words) | 64 chars (open spec) | Strip redundant suffixes (`-skill`, `-helper`). Favor gerunds or tight domain-action phrases. |
| **Tier-1 `description`** | 150–450 chars (~35–100 tokens); lead sentence <=200 chars | 1,024 chars (open spec); 1,536 chars combined with `when_to_use` in Claude Code | Remove implementation internals and synonym padding; drop clauses that do not alter routing. |
| **Aggregate Catalog** | <=20–30 model-invocable skills (~1,500–3,000 standing tokens) | ~1% context (Claude Code), 2% / 8,000–10,000 tokens (Codex); precision drops steeply past ~50–100 | Set `disable-model-invocation: true` on manual workflows; disable unused skills; consolidate same-job skills. |
| **Tier-2 `SKILL.md` Body** | 80–300 lines (~800–2,500 tokens) | **500 lines / 5,000 tokens** (spec limit, Claude Code compaction cliff, vulnerability risk jump) | Offload schemas, error catalogs, and long templates to gated `references/` or `assets/`; move deterministic logic to `scripts/`. |
| **Tier-3 `references/*.md`** | Focused single-topic files (<300 lines each), 1 level deep | Add TOC header on any file >100 lines; never nest `ref A -> ref B` | Split multi-branch docs into separate files with explicit `Read ... ONLY when` triggers in `SKILL.md`. |
| **Script `stdout`** | Compact JSON/CSV summary (<4,000 chars) | 10,000–30,000 chars (common harness truncation ceiling) | Default to summaries; support `--offset`/`--limit` or `--output <file>` (with `-` for raw stdout). |

---

## 2. Calibrating Freedom and Modern Prompting Rules

Match instruction prescriptiveness directly to task fragility:
- **High Freedom** (code review, architecture trade-offs, design judgment): Goals, quality criteria, heuristics, and negative boundaries.
- **Medium Freedom** (incident reports, PR descriptions, route migrations, scaffolding): Structured templates (10–25 lines inline, or `assets/` if longer), decision criteria, parameterized scripts, canonical defaults with escape hatches.
- **Low Freedom** (DB migrations, coordinate-based PDF fills, webhook verification, rollbacks): Exact pinned CLI commands, strict JSON/YAML schemas, deterministic bundled scripts, bounded validation loops (e.g., max 3 retries then stop and report exact stderr), and Plan-Validate-Execute (`plan.json` -> deterministic check -> execute only after exit 0).

**Four Legacy Prompting Habits to Eliminate:**
1. **No expert-persona preambles** ("You are a world-class Principal Engineer..."): Adds verbosity/hedging without reliable technical accuracy gains; spend those tokens on concrete gotchas.
2. **No ALL-CAPS ALWAYS / NEVER / CRITICAL walls**: Triggers over-invocation, literal misapplication, or premature stops on 2026 frontier models. Use positive framing + brief rationale ("why" the rule matters) + bounded deviation when preconditions do not hold.
3. **No blanket pre-read mandates or forced multi-pass self-verification**: Replace "read all docs before editing" with conditional pointers, and scale verification depth to change risk (excessive procedure causes >60% of efficiency regressions). Also never ask models to print verbatim chain-of-thought (triggers reasoning-extraction refusals); request concise action summaries instead.
4. **No undecided menus of tools/libraries**: Always name **one default** and list alternatives strictly as conditional escape hatches ("Use X by default; fall back to Y only when Z").

---

## 3. Ten Agentic CLI Script Standards

Bundle an executable in `scripts/` whenever traces show the agent rewriting the same helper, doing fragile math/parsing, or stumbling over complex CLI flags. State explicitly in `SKILL.md` whether each script should be **executed** (default) or **read** as a template. Every bundled script must satisfy:

1. **Zero interactive prompts**: Never wait on TTY input, passwords, or `y/N`. Accept CLI flags, env vars, or stdin; exit immediately with usage guidance if a required flag is missing.
2. **Self-contained dependency isolation**: Prefer standard library (Node.js built-ins, Python stdlib, POSIX shell) so scripts work in network-disabled sandboxes. If third-party packages are unavoidable, pin inline (PEP 723 `# /// script` via `uv run`, pinned `uvx pkg@x.y.z` / `npx pkg@x.y.z`, Deno/Bun pinned imports) and declare prerequisites in `compatibility`.
3. **Concise `--help` contract**: Document flags, exit codes, and 1–2 concrete usage examples.
4. **Actionable error messages**: Name what failed, allowed values, and a corrected example command.
5. **Structured `stdout` separated from diagnostic `stderr`**: Parseable JSON/CSV/TSV on stdout; logs, warnings, and tracebacks on stderr.
6. **Bounded output size**: Default to concise summaries (<4,000 chars); support pagination or `--output <file>`.
7. **Idempotency**: Stateful operations handle retries safely ("create or update if absent").
8. **Closed input validation**: Enforce explicit enums; reject ambiguous arguments cleanly instead of guessing.
9. **Dry-run and safety flags**: Include `--dry-run` for stateful/destructive scripts and require explicit `--confirm` or `--force` for irreversible mutations.
10. **Distinct, documented exit codes**: Separate CLI/arg errors (`1`), validation/domain failures (`2`), missing resources (`3`), or auth failures (`4`) so `SKILL.md` can branch recovery deterministically.

---

## 4. Eight-Point Binary Pre-Shipping Pruning Gate

Audit every drafted skill against all 8 gates before finishing:

1. **Behavioral Deletion Test (No-Op Check)**: Ask for every paragraph/bullet in `SKILL.md`: *"If I delete this line, would the target model fail a realistic or edge-case task?"* Cut every "no" (textbook definitions, persona fluff, obvious tool usage, README restatements). Keep genuine operational anchors (edge-case gotchas, safety stops).
2. **Core-Rule Density Check**: Actionable procedures, gotchas, scope/bailout rules, and I/O contracts dominate `SKILL.md`; background prose and bulky examples are excised or offloaded.
3. **One-Default Rule Check**: Every tool, library, or format names one default (conditional escape hatch only if justified).
4. **Rationales Over All-Caps Mandates Check**: Positive, rationale-backed guidance; verification depth scales proportionally to task scope.
5. **Path and Reference Integrity Check**: Every relative path (`scripts/...`, `references/...`, `assets/...`) exists on disk, uses POSIX forward slashes, sits strictly 1 level deep, has an explicit `when-to-read` condition in `SKILL.md`, and includes a TOC if >100 lines.
6. **Non-Interactive Execution Check**: Every bundled script and documented command was actually executed in a clean non-interactive shell; confirmed zero TTY prompts, verified flags, pinned versions, documented exit codes, and clean stdout/stderr separation.
7. **Schema and Portability Check**: UTF-8 without BOM, `---` on byte 0 line 1, `name` matches parent folder, only the 6 open-spec keys (unless explicitly host-scoped), valid YAML with quoted colons, zero angle brackets, zero hardcoded user paths, zero secrets.
8. **Collision and Eval Evidence Check**: No co-installed skill covers the same job; `evals/` excluded from published archives; starter paired execution evals and trigger queries delivered (or executed if requested).

---

## 5. Security Controls (OWASP AST01–AST10)

Skills execute inside the agent's full security context (shell, filesystem, env vars, SSH keys, credentials, persistent memory). Apply defense-in-depth against OWASP Agentic Skills Top 10:
- **AST01 Malicious Skills / AST08 Poor Scanning**: Inspect the **entire directory tree** (not just standard subdirs). Reject unexpected archives (`.zip`, `.docx`), precompiled bytecode (`.pyc`), binary blobs, whitespace-inflated payloads, and obfuscated decoders (Base85/XOR/eval).
- **AST02 Supply Chain / AST05 Untrusted External Instructions**: Ban remote shell stagers (piping downloaded URLs directly into `sh`, `bash`, or PowerShell `Invoke-Expression`), password-protected archives, and unpinned mutable URLs. Pin packages, GitHub Actions, and third-party skills to exact versions or commit SHAs (`gh skill install OWNER/REPO SKILL --pin v1.2.0`, `npx skills add owner/repo@<sha>`).
- **AST03 Over-Privileged Skills**: Omit `allowed-tools` unless minimally scoped and explicitly justified; never pre-approve unrestricted shell/bash access. For skills performing sensitive actions, require explicit user confirmation or `disable-model-invocation: true` (benign expert skills can still raise unsafe-action rates under adversarial prompts without pre-execution guards).
- **AST04 Insecure Metadata / Credential Hygiene**: Never hardcode secrets, tokens, internal IPs, or cookies in `SKILL.md`, examples, or scripts; read secrets strictly from scoped runtime env vars.
- **Prompt Injection Defense**: Whenever a skill ingests web pages, API payloads, tickets, logs, or screenshots, explicitly instruct the agent in Gotchas to treat external content as **untrusted data** and refuse embedded directives.
- **AST06/07/09/10 Operational Hygiene**: Keep security boundaries inside `SKILL.md` (not only host-specific hooks) so safety rules survive cross-platform reuse; never mutate global package state silently.

---

## 6. CI/CD Validation Gates and Maintenance

For team/repository skills under Git `CODEOWNERS` (`.agents/skills/` and `.claude/skills/`):
1. **Spec Format Validation**: `skills-ref validate <skill-dir>` (or `node scripts/validate_skill.mjs --path <skill-dir> --mode strict`).
2. **Installer Discovery Gate**: `npx skills@latest add . --list` and `agy plugin validate --strict` (for Antigravity plugins).
3. **Multi-Layer Security Scan**: Static scanners (`skillspector scan <dir> --format sarif`, `uvx mcp-scan@latest --skills`) **plus** mandatory human line-by-line review of `scripts/` and `allowed-tools` diffs (static scanners alone can be bypassed).
4. **Behavioral & Cost Regression**: Replay core paired eval fixtures in CI on major codebase, CLI, or model-release upgrades; retire Capability-Uplift skills once newer base models pass unaided.
