# Architectural Enhancement Plan — <Project Name>

## Goal Description

- **Audit Baseline**: Derived from `/audit-architecture` on `<commit-or-date>` (baseline tests: `<PASS | FAIL with pre-existing failures>`).
- **Complexity Tier**: `<Current Tier 0–4>` -> `<Target Tier 0–4>` (promotion/demotion trigger: `<none | concrete measured trigger>`).
- **Targeted Findings**: `<ARCH-01, ARCH-02, ...>` (deferred/waived: `<ARCH-NN — brief reason>`).
- **Deliberately Omitted (Proportional Complexity Exclusions)**: `<e.g., No microservices, Kafka, DI containers, or CQRS; preserving single deployable monolith>`.
- **Chesterton's Fence Invariants (Preserved)**: `<Historical guards, retries, or quirks verified via git log that must remain intact>`.

## User Review Required

> [!IMPORTANT]
> List breaking changes, irreversible boundaries, schema/API compatibility risks, or new mechanical CI gates requiring explicit sign-off before execution.

> [!WARNING]
> List rollback strategies, feature-flag expiry dates, or operational preconditions (for example, database `lock_timeout` windows or read-only shadow traffic runs).

## Open Questions

> [!CAUTION]
> Walk every item below one question at a time via `/grill-me` (`ask_question`) with a `(Recommended)` default, then remove resolved items and pause for final plan approval.

1. **Scope & Priority Cut**: `<Which P0/P1 ARCH-NN findings land in this pass vs next pass?>`
2. **Migration Pattern & Rollback Tolerance**: `<Branch by Abstraction vs Strangler Fig vs Expand-Migrate-Contract; feature flag expiry?>`
3. **Fitness Function Strictness**: `<Freeze legacy violations and ratchet downward vs fail hard immediately?>`
4. **Governance Artifacts**: `<Create/update ARCHITECTURE.md, AGENTS.md, and docs/adr/NNN-*.md?>`

## Proposed Changes

```mermaid
flowchart LR
  A["Transport / Adapters (Boundary Parse)"] --> B["Pure Domain Core (Zero I/O)"]
  A --> C["Storage / External Adapters (Timeouts + ACID)"]
```

### 1. Mechanical Guardrails & Baseline Characterization Tests
Lock down existing behavior and enforce boundaries locally and in CI before mechanical file moves.

#### [NEW] `<fitness-config-or-arch-test>`
- Configure `<dependency-cruiser | import-linter | ArchUnit | ArchUnitNET | go-arch-lint | Packwerk>` with legacy violation freeze file and agent-readable remediation messages.
- Validate two-sidedly (blocks forbidden imports, permits valid calls).

#### [NEW] `<characterization-test-file>`
- Capture current observable outputs and edge-case behaviors for `<ARCH-NN>` hotspots before structural refactoring.

---

### 2. Core Structural & System Enhancements (`ARCH-NN`)
- **Migration Pattern**: `<Strangler Fig | Branch by Abstraction | Expand-Migrate-Contract>`
- **Separate Commits/Slices**: Keep mechanical moves and boundary extraction strictly separate from behavioral changes.

#### [MODIFY] `<target-file-or-module>`
- Summary of concrete seam extraction, boundary parsing, timeout/idempotency guard, or query batching fix mapping to `ARCH-NN`.

---

### 3. Governance & Durable Decisions

#### [NEW / MODIFY] `ARCHITECTURE.md`
- Compact ~60–80 line codemap using symbol names (no line-number links) and invariants stated as absences.

#### [NEW / MODIFY] `AGENTS.md`
- Compact ~60–100 line operational harness with mandatory Code-Precedence Rule and verified commands.

#### [NEW] `docs/adr/NNN-<short-title>.md`
- Record Context, Decision, Alternatives Considered, Negative Consequences, and Revisit Triggers.

---

### 4. Scaffolding Cleanup (Mandatory Final Criterion)
#### [DELETE] `<temporary-adapters-expired-flags-legacy-paths>`
- Remove all migration flags, dual-write shims, and retired legacy code once verification passes.

## Verification Plan

### Automated Tests & Fitness Checks
```bash
# 1. Existing + new characterization/behavioral/property tests
<exact-test-command>

# 2. Typecheck & linter (confirm zero new lint suppressions)
<exact-typecheck-and-lint-command>

# 3. Mechanical architecture boundary check
<exact-fitness-function-command>
```

### Manual Verification
- Confirm zero pre-existing tests regressed and `git diff` contains no duplicated blocks (5+ lines), silent error-masking, or leftover scaffolding.
- Confirm any doc-vs-code discrepancies discovered during execution are recorded in `walkthrough.md`.
