# AI Anti-Slop Gates, Harness Calibration, and Repository Governance

## Table of Contents
- [1. Stage A: Pre-Coding Gate](#1-stage-a-pre-coding-gate)
- [2. Stage B: Pre-Submission Verification Gate](#2-stage-b-pre-submission-verification-gate)
- [3. Harness Cadence Calibration and Outer Sensors](#3-harness-cadence-calibration-and-outer-sensors)
- [4. Repository Governance Hygiene](#4-repository-governance-hygiene)
- [5. Proportional Verification Rigor Ladder](#5-proportional-verification-rigor-ladder)

---

## 1. Stage A: Pre-Coding Gate

Run these six checks before modifying any project source file during Stage 4 execution:

1. **Confirm Complexity Tier (0–4)**: Match the repository's actual tier from the audit and name the abstractions being deliberately omitted (no speculative layers, DI frameworks, message brokers, or single-caller interfaces without an active requirement).
2. **Verify Live Code Conventions**: Inspect neighboring modules and tests before editing. If `AGENTS.md`, `ARCHITECTURE.md`, or `README.md` conflicts with live conventions, follow live code and log every discrepancy for the walkthrough.
3. **Search Before Creating**: Symbol-search and grep for existing utilities, error classes, boundary parsers, DB helpers, and domain types. Reuse or cleanly extend them rather than generating duplicate helpers ("Perpetual V1" slop).
4. **Apply Zero-Trust Dependency Checks**: Default to standard libraries and already-installed dependencies. Never add a third-party package without explicit user approval in the plan and live registry/lockfile verification (defending against slopsquatting).
5. **State Invariants and Failure Modes Upfront**: Name boundary parsing schemas ("Parse, Don't Validate"), illegal states blocked by types (closed discriminated unions/sum types), typed operational errors vs fail-fast programmer assertions, and non-happy-path edge cases (empty/zero/max bounds, timeouts, retries, concurrency) before writing code.
6. **Constrain Blast Radius**: Modify the smallest coherent set of deep modules needed for the approved slice; avoid unsolicited style rewrites in unrelated files.

---

## 2. Stage B: Pre-Submission Verification Gate

Run these six checks before claiming Stage 4/5 completion (strict non-regression gates eliminate the multi-session agent maintenance penalty measured in SWE-Maintain):

1. **Verify Zero Regressions**: Run the full relevant test suite, typechecker, linter, and architectural boundary checks. Never leave pre-existing passing tests broken.
2. **Audit Against Guardrail Gaming**: Confirm zero new `# noqa`, `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, `SkipTest`, weakened assertions, or loosened complexity thresholds were introduced. If tests contradict the approved plan, stop and report the conflict to the user.
3. **Scan for Error-Masking and Fail-Open Paths**: Inspect every added or edited `try/catch`, fallback, and optional-chaining guard for silent exception swallowing, fail-open auth/policy checks (OWASP A10:2025 / CWE-636), or internal details/PII leaking into client errors or logs (CWE-209).
4. **Verify Behavioral Assertions**: Confirm every new test asserts concrete observable outputs and failure/boundary paths at deep module boundaries rather than assertion-free execution or brittle mocks of private internals.
5. **Inspect Diff Structure**: Review `git diff` for duplicated blocks (5+ consecutive meaningful lines), dead code, leftover debug prints, unremoved migration scaffolding, or speculative single-caller wrappers.
6. **Report Concrete Evidence**: Include exact verification commands run, exit codes, and observed outputs in `walkthrough.md`.

---

## 3. Harness Cadence Calibration and Outer Sensors

Organize repository guardrails into **guides** (feedforward steering before action) and **sensors** (feedback after action), implemented via two mechanisms:

- **Computational Sensors (Default First Choice)**: Fast, deterministic CPU checks—typecheckers, formatters, custom linters with agent-readable remediation messages, SAST (`Semgrep`), secret scanning (`GitLeaks`/`TruffleHog`), mechanical boundary checks (`dependency-cruiser`/`import-linter`/`ArchUnit`), lockfile checks, and test suites.
- **Inferential Sensors (Selective)**: Fresh-subagent semantic reviews for spec adherence and modularity, explicitly instructed to **"skip style"** so reviewers do not provoke speculative abstractions or noisy churn.

**Calibrate cadence to model capability**:
- **Frontier models**: Keep generation lean and run deterministic computational sensors once as an independent final completion gate (avoid continuous inner-loop behavioral harnesses that multiply token cost ~7–10x without reliability lift).
- **Smaller / cost-optimized models**: Pair generation with tighter inner-loop deterministic checks and acceptance tests to reach high acceptance at lower total cost.

---

## 4. Repository Governance Hygiene

Empirical evaluations show bloated, auto-generated instruction files lower task success by 2–3% while inflating token costs >20%, and stale instruction files override live code in 90.1% of agent decisions unless explicitly guarded.

- **Root File Size Caps**: Keep `ARCHITECTURE.md` to ~60–80 lines (bird's-eye codemap using symbol names rather than brittle file line links, revisited quarterly) and `AGENTS.md` to ~60–100 lines (a minimal operational map pointing just-in-time into `ARCHITECTURE.md`, `docs/adr/`, and `docs/runbooks/`).
- **Mandatory Code-Precedence Rule**: Place one explicit sentence at the top of `AGENTS.md` instructing agents to follow live code when documentation disagrees and report every discrepancy (proven to flip live-code adherence from 4.2% to 91.4%).
- **Promote Zero-Exception Policies Out of Prose**: Move non-negotiable policies—blocking `.env` reads, forbidding edits to committed migrations or generated folders, running secret scanners, and enforcing tests/typechecks before completion—into deterministic hooks (`PreToolUse`, `Stop`, pre-commit hooks, and CI merge gates).
- **Two-Strike Rule**: Whenever a human corrects the same recurring agent mistake twice, encode the fix as a linter rule, structural fitness test, or hook rather than lengthening prose instructions.

---

## 5. Proportional Verification Rigor Ladder

Layer verification depth strictly to repository tier and module criticality rather than chasing raw line-coverage vanity metrics:

| Level | Target Scope | Mechanism | When to Adopt |
| :--- | :--- | :--- | :--- |
| **1. Deep-Boundary Behavioral Tests** | All tiers (Tiers 0–4) | Realistic inputs and observable outputs at module boundaries; avoid mocking 5+ private internals | Always (mandatory baseline) |
| **2. Property-Based Testing** | Parsers, serializers, math/ledger logic, normalizers, state machines (Tiers 1–4) | `Hypothesis` (Python), `jqwik` (Java), `fast-check` (TS), `proptest` (Rust) verifying round-trips, idempotence, conservation laws | Whenever invariants hold across large input domains and defeat AI example-bias |
| **3. Incremental Mutation Testing** | Touched critical modules with AI-authored tests (Tiers 2–4) | `Stryker` (JS/TS/.NET), `PIT` (JVM) run incrementally on changed critical files, excluding logging/boilerplate | When tests hit high coverage yet risk surviving mutants; human owns specification oracle |
| **4. Formal / Deterministic Simulation Testing (DST)** | Foundational storage engines, consensus protocols, financial ledgers (Tier 3–4 critical infra) | Virtual clocks, seeded schedulers, injected disk/network faults from day one | Foundational greenfield infra only—do not retrofit onto conventional CRUD web apps |
