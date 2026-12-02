# Primitive Selection, Cross-Platform Portability, and Invocation Controls

## Table of Contents
- [1. Primitive Selection Matrix](#1-primitive-selection-matrix)
- [2. Nine Skill Archetypes and Scoping Rules](#2-nine-skill-archetypes-and-scoping-rules)
- [3. Open Agent Skills Frontmatter Specification](#3-open-agent-skills-frontmatter-specification)
- [4. Cross-Platform Discovery Paths, Caps, and Extensions](#4-cross-platform-discovery-paths-caps-and-extensions)
- [5. Multi-Agent Layout and Invocation Controls](#5-multi-agent-layout-and-invocation-controls)

---

## 1. Primitive Selection Matrix

Use this heuristic before building a skill:
1. If an agent can infer the fact directly by reading repository code -> **delete the instruction**.
2. If deterministically checkable by AST, regex, or shell -> **make it a linter or lifecycle hook**.
3. If short (a few hundred tokens) and needed horizontally across most tasks where the model would confidently guess wrong -> **keep resident in `AGENTS.md` / `GEMINI.md` / `CLAUDE.md`**.
4. If it is a vertical, multi-step procedure, specialized API playbook, or script-backed workflow -> **build a Skill** (and keep canonical docs/`llms.txt` as source of truth).

| Primitive | Loading & Cost Profile | Use When | Do NOT Use When |
| :--- | :--- | :--- | :--- |
| **Agent Skill** (`SKILL.md`, model-invocable) | Tier 1 (~50–100 tokens standing); Tier 2 body persists once loaded + 1 round-trip fee; Tier 3 on demand. | Vertical, repeatable, multi-step procedures with clear start/stop conditions, bundled scripts, templates, or judgment-heavy domain workflows. | Broad horizontal facts needed every turn, one-line conventions, or purely deterministic lint rules. |
| **Manual-Only Skill / Slash Command** (`disable-model-invocation: true`) | 0 standing tokens (where supported); full body loads only on explicit `/name` or `$name`. | Side-effecting, destructive, or occasional user-initiated runbooks (deploys, rollbacks, release checklists) where autonomous triggering is dangerous or noisy. | Background conventions or implicit workflows users expect automatically. |
| **Standing Project File** (`AGENTS.md` / `GEMINI.md` / `CLAUDE.md`) | Full file paid on every request; keep strictly under 200 lines. | Short, universal, non-inferable repo invariants: build/test commands, compressed version-matched docs indexes, safe local-test permissions, mandatory skill triggers. | Auto-generated repo overviews (`/init` bloat inflates cost ~20% and can lower accuracy), long runbooks, pasted API manuals, or rare workflows. |
| **Path-Scoped Rules** (`.cursor/rules/*.mdc`, `.claude/rules/`) | Zero outside matching paths; full rule weight on matching globs. | Short declarative conventions tied strictly to specific file extensions, directories, or languages. | Cross-cutting multi-step workflows, script bundles, or cross-agent portable packages. |
| **Hooks & Deterministic Linters** | 0 LLM tokens unless returning feedback; 100% deterministic. | Non-negotiable safety guardrails (`PreToolUse`), formatting (`PostToolUse`), design-token/spacing checks, or rules checkable from code/commands. | Product judgment, ambiguous trade-offs, or multi-step reasoning. |
| **Standalone Script / CLI Tool** | Only stdout/stderr enters context; zero prompt maintenance. | Mechanical, repeatable computation, data fetching, file transforms, or programmatic verification. | Workflows needing adaptive planning or natural-language recovery around the tool (bundle script inside a Skill instead). |
| **MCP Server** | Low idle schema overhead with tool search; execution adds call round trips. | Live external I/O, authenticated APIs, databases, browser control, Slack/Jira/observability queries ("hands"). | Static procedures or documentation achievable via plain instructions and local CLI tools; avoid fragmenting single doc pages across chatty micro-calls. |
| **Subagent** (or `context: fork`) | Isolated context window; returns only distilled summary (1,000–2,000 tokens). | High-volume codebase exploration, parallel audits (security + perf + style), or heavy log triage that would rot primary context. | Simple single-file edits, sequential work needing shared state, or single grep lookups. |

---

## 2. Nine Skill Archetypes and Scoping Rules

Map each skill cleanly to **one primary archetype** to keep routing sharp:
1. **Library and API Reference** — version-pinned usage patterns, edge cases, non-obvious APIs.
2. **Product Verification** — end-to-end verification, visual/behavioral QA, acceptance checks.
3. **Data Fetching and Analysis** — structured queries, deterministic extraction, reporting.
4. **Business Process and Team Automation** — tickets, triage, release notes, structured handoffs.
5. **Code Scaffolding and Templates** — repeatable module/route/component generation.
6. **Code Quality and Review** — domain-specific review checklists and risk audits.
7. **CI/CD and Deployment** — release gates, rollout checks, staging/prod runbooks.
8. **Runbooks** — incident diagnosis, recovery procedures, log triage.
9. **Infrastructure Operations** — IaC, database migrations, container/cluster ops.

**Durability Classification:**
- **Encoded-Preference Skill**: Captures durable organizational/domain workflows, house styles, or safety invariants. Long-lived; maintain alongside the codebase.
- **Capability-Uplift Skill**: Temporary bridge compensating for a base-model gap (e.g., new framework APIs, complex format handling). Track for deprecation and retire when newer models pass baseline evals unaided.

**Scoping & Consolidation:**
- Focused bundles of **1–3 cohesive modules/skills per task** outperform monolithic mega-skills and heavily fragmented micro-skills.
- **One-File Meta-Skill Consolidation**: Never co-install two skills governing the same job (e.g., two PR-review or commit skills). Co-installed overlapping skills cut rule adherence from 93–99% down to 61–62% across all model sizes and silently hijack ~1 in 5 runs. Merge overlapping same-job skills into one unified `SKILL.md` that resolves contradictions explicitly, preserves all exclusive rules, and concludes with one verified example complying with every combined requirement.

---

## 3. Open Agent Skills Frontmatter Specification

To stay strictly portable across every compliant client (`skills-ref validate`, `claude.ai`, Claude/OpenAI Skills APIs, Codex, Cursor, VS Code/Copilot, Gemini CLI, Antigravity), use **only these 6 fields** in `SKILL.md` YAML frontmatter:

| Field | Required | Spec Constraints | Authoring & Portability Rules |
| :--- | :--- | :--- | :--- |
| `name` | Yes | 1–64 chars; lowercase unicode letters (`a-z`), digits (`0-9`), hyphens (`-`); no leading, trailing, or consecutive hyphens (`--`); must match parent directory name. | Never add manual namespace prefixes (`org:skill`, `org/skill`), which silently break VS Code. Avoid reserved words `claude` and `anthropic`, which Claude apps/API reject. |
| `description` | Yes | 1–1,024 chars; non-empty; states what the skill does and when to use it. | Target 150–450 chars; lead sentence <=200 chars. Omit `<` and `>`. Quote values containing `: ` or use folded scalar `>-`. End with a one-sentence negative boundary (`Do not use for ...`). |
| `license` | No | Short SPDX identifier (e.g., `MIT`, `Apache-2.0`) or pointer to bundled license file. | Include on shared or public skills. |
| `compatibility` | No | 1–500 chars; states environment requirements (runtimes, OS packages, network access). | Omit if no special dependencies. Use when scripts need specific binaries (`node 18+`, `uv`, `docker`, `git`) or internet access. |
| `metadata` | No | Map of string keys to string values. | Use unique namespaced keys (e.g., `author`, `version`). Keep values as strings (quote `"1.0.0"`). |
| `allowed-tools` | No | Experimental; space-separated pre-approved tools. | Treat as a high-risk security permission grant; omit unless strictly justified and minimally scoped. |

---

## 4. Cross-Platform Discovery Paths, Caps, and Extensions

| Platform / Runtime | Project & Personal Paths | Strictness & Context Caps | Key Host Extensions | Collision Precedence |
| :--- | :--- | :--- | :--- | :--- |
| **Google Antigravity & Gemini CLI** | Workspace: `.agents/skills/`, `.gemini/skills/`. User/Global: `~/.gemini/config/skills/` (Antigravity global), `~/.agents/skills/`, `~/.gemini/skills/`. | Silently skips if `---` not on line 1 or `name`/`description` missing. | `disable-model-invocation`, subagent delegation, `agy plugin validate --strict`, slash invocation `/<skill-name>`. | Workspace > Declared > Global (`~/.gemini/config/`) > Built-in; within a tier `.agents/skills/` overrides `.gemini/skills/`. |
| **Claude Code** | Project: `.claude/skills/`; Personal: `~/.claude/skills/`; nested & plugin dirs. | Ignores unknown keys. Listing cap ~1% context; `description + when_to_use` truncated at 1,536 chars. Auto-compaction keeps first **5,000 tokens/skill** (25,000 combined). | `when_to_use`, `disable-model-invocation`, `user-invocable`, `context: fork`, `paths`, `hooks`, `disallowed-tools`, `argument-hint`, `!cmd` injection. | Enterprise > Personal > Project > Bundled (reverses project-first convention). |
| **Claude.ai & Skills API** | Uploaded ZIP / `/v1/skills` container. | Hard error on any key outside the 6 open-spec fields; rejects XML tags and `claude`/`anthropic` in name; no network/package installs in container. | None (strict open spec only). | Workspace or upload scoped. |
| **OpenAI Codex & ChatGPT** | Repo: `.agents/skills/`; User: `~/.agents/skills/`; Admin: `/etc/codex/skills/`. | Initial list capped at 2% context (8,000 chars fallback; up to 10,000 tokens); shortens/omits overflow. | Sidecar `agents/openai.yaml` for UI metadata, `policy.allow_implicit_invocation: false`, MCP `dependencies.tools`; explicit `$skill` or `/skills`. | Does not merge duplicates; both can appear in selectors. |
| **Cursor** | Project: `.agents/skills/`, `.cursor/skills/` (reads `.claude/`, `.codex/`); User: `~/.agents/skills/`, `~/.cursor/skills/`. | Folder name must match `name`. Cloud Agents sync only `~/.cursor/skills/`; Cloud Automations load only repo `.cursor/skills/`. | `paths` (legacy `globs`), `disable-model-invocation`, `icon`, `color`; monorepo subdir auto-scoping. | Subdirectory skills auto-scope to files under that subtree. |
| **VS Code & GitHub Copilot** | Project: `.github/skills/`, `.claude/skills/`, `.agents/skills/`; Personal: `~/.copilot/skills/`, `~/.agents/skills/`. | Silently skips invalid names or manual prefixes. `gh skill` supports `--pin` versioning. | `argument-hint`, `user-invocable`, `disable-model-invocation`, experimental `context: fork`. | Project overrides user; primary root wins across multi-root workspaces. |

---

## 5. Multi-Agent Layout and Invocation Controls

- **Antigravity Global Skill (available everywhere via `/<name>`)**: `~/.gemini/config/skills/<skill-name>/SKILL.md`.
- **Portable Project Skill (multi-agent repo)**: Store canonical package at `.agents/skills/<skill-name>/`. For Claude Code compatibility, create a relative symlink `.claude/skills/<skill-name>` -> `../../.agents/skills/<skill-name>` (on Windows or when referencing inside Claude Code's `REVIEW.md`—which rejects symlinks and enforces a 30,000-byte cap—maintain a CI-checked copy instead).
- **Keep `SKILL.md` Spec-Pure**: Place Codex-only invocation policies and MCP dependencies in `agents/openai.yaml` sidecar; use host settings (`skillOverrides` in Claude Code) rather than polluting frontmatter when cross-client strict API compatibility is required.
- **Manual-Only / Destructive Runbooks**: Add `disable-model-invocation: true` (when targeting Antigravity, Claude Code, Cursor, VS Code) and/or `policy: { allow_implicit_invocation: false }` in `agents/openai.yaml` (Codex) so destructive actions require explicit `/name` or `$name` invocation and pay 0 standing catalog tokens where supported.
- **Monorepo Scoping**: Place app-specific skills under subdirectory roots (`apps/web/.agents/skills/`) to avoid polluting unrelated packages.
