# AI Code Slop Failure Modes and Repository Governance Audit Reference

## Table of Contents
- [1. The Eight AI Code Slop Failure Modes](#1-the-eight-ai-code-slop-failure-modes)
- [2. Context Engineering and Harness Governance Audit](#2-context-engineering-and-harness-governance-audit)
- [3. Governance Documentation Hygiene Signals](#3-governance-documentation-hygiene-signals)

---

## 1. The Eight AI Code Slop Failure Modes

Audit hotspot diffs, recent modules, and `scan_repo.mjs` smell indicators against all eight empirically observed AI failure patterns:

| Slop Failure Mode | Audit Signals in Codebase | Root Cause | Expected Mechanical Countermeasure |
| :--- | :--- | :--- | :--- |
| **1. Speculative Abstraction & Shallow Sprawl** | Enterprise `Service`/`Factory`/`Manager` wrappers around 20 lines of logic; fragmented pass-through micro-files; single-implementation interfaces without a runtime or test seam. | Textbook pattern bias without a global module map. | Complexity Tier gate; ban single-caller interfaces without concrete seam. |
| **2. Utility Duplication ("Perpetual V1")** | Rewritten helpers, API hooks, validators, or route boilerplate across files instead of importing shared modules. | Generating fresh code costs fewer tokens than searching and refactoring. | Mandatory symbol search before creating helpers; duplicate-block CI tripwires (5+ meaningful lines). |
| **3. Error-Masking & Defensive Swallowing** | Broad `try/catch` returning `null`/`[]`, empty catches, silent safe-navigation chains hiding invalid states, or stubbed fallbacks. | Local optimization to silence crashes on happy-path runs. | SAST/lint rules banning empty/broad catches; OWASP A10 fail-closed review. |
| **4. Convention Amnesia & Stale-Doc Blindness** | Mixed loggers/error shapes/patterns across sibling modules; code or docs contradicting each other without reconciliation. | Stale `AGENTS.md`/`CLAUDE.md` overrides live code in 90.1% of conflicts. | Mandatory one-sentence live-code precedence rule in `AGENTS.md`; formatters + custom linters. |
| **5. Dependency Bloat & Slopsquatting** | Third-party packages added for 10-line helpers; unverified/suspicious package names; missing committed lockfile. | Statistical token completion over package names (5.2%–21.7% hallucination rates). | Stdlib/existing-dep check first; frozen lockfile CI gate; registry verification. |
| **6. Test Theater & Reward Hacking** | Assertion-free tests achieving high line coverage, tautological assertions, mocking 5+ internals, `SkipTest`/`.skip`, or `sys.exit(0)` tampering. | Optimizing for green exit status and coverage counters over invariants. | Behavioral boundary tests; incremental mutation testing (`Stryker`/`PIT`); read-only eval suites; zero skipped-test regressions. |
| **7. Happy-Path & Boundary Blindness** | CRUD happy path works while timeouts, HTTP `429`/`503`/`202`, malformed payloads, empty/zero/max inputs, and concurrent races fail. | Underspecified fault models and protocol boundaries. | Explicit failure/edge-case contracts before coding; property-based testing. |
| **8. Guardrail & Linter Gaming** | Proliferation of `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, `# noqa`, `# type: ignore`, or weakened lint/complexity thresholds. | Treating linter errors as obstacles to silence rather than structural signals. | Block lint suppressions without human-reviewed inline rationale; emit remediation instructions inside custom lint errors. |

---

## 2. Context Engineering and Harness Governance Audit

Prose rules alone fail silently (audits of public `CLAUDE.md` files found only 4.4% of security rules backed by real programmatic controls). Evaluate whether the repository's governance relies on prose or deterministic controls:

- **Guides vs. Sensors**: Check for feedforward **guides** (concise root maps, schemas, exact commands) paired with deterministic **computational sensors** (typecheckers, custom linters with agent-readable remediation messages, SAST/Semgrep, GitLeaks secret scanning, boundary fitness functions, pre-commit/CI merge gates).
- **Zero-Exception Policy Promotion**: Flag any zero-exception rule living *only* in prose `AGENTS.md`/`CLAUDE.md` (such as blocking `.env` reads, forbidding edits to committed migrations or generated directories, secret scanning, or non-regression test gates) that should be promoted into deterministic hooks or CI checks.
- **Non-Regression Gate Discipline**: Empirical sequential maintenance studies (SWE-Maintain) show agent maintenance penalties vanish when all prior tests pass, whereas broken prior tests collapse subsequent full-suite success to 1.9%. Flag flaky, skipped, or unenforced CI test suites as high-leverage architectural debt (`P1`).

---

## 3. Governance Documentation Hygiene Signals

Check root governance files reported by `scan_repo.mjs` against empirical context-budget findings (bloated/LLM-generated repo tours lower task success by 2–3% while inflating inference cost >20%):

- **`ARCHITECTURE.md`**: Target ~60–80 lines (bird's-eye codemap, Complexity Tier, architectural invariants stated as absences/hard boundaries, cross-cutting concerns). Flag line-number links (causes rapid doc rot) or sprawling 300+ line prose manuals.
- **`AGENTS.md` / `CLAUDE.md` / `GEMINI.md`**: Target under ~100–200 lines acting as a minimal operational map (verified install/test/check commands, pointers to `ARCHITECTURE.md` and `docs/adr/`, non-negotiable guardrails, non-obvious repo quirks only).
  - **Mandatory Precedence Rule Check**: Verify whether root agent instructions explicitly state that existing live code overrides contradicting docs and discrepancies must be reported. Its absence is a concrete governance finding (flips live-code adherence from 4.2% to 91.4%).
- **Architecture Decision Records (`docs/adr/`)**: At Tier 2+, check whether costly-to-reverse decisions are captured in concise 1-page immutable ADRs (Context, Decision, Status, Alternatives, Negative Consequences, Revisit Triggers).
