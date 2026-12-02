# Architecture Audit Report

- **Repository**: `<repo-name-or-path>`
- **Audit Scope**: Read-only software & systems architecture assessment (zero code edits)
- **Classified Complexity Tier**: `<Tier 0 | Tier 1 | Tier 2 | Tier 3 | Tier 4>`
- **Proportionality Verdict**: `<Right-Sized | Over-Engineered | Under-Engineered>`
- **Observed Stack & Datastore**: `<runtime, language, primary DB, broker/cache if any>`
- **Baseline Test Suite Status**: `<Verified Passing (<cmd>) | Failing (<summary>) | Not Executed (static audit) | Missing>`

## Executive Summary

<2–4 sentences summarizing structural health, primary architectural risks, and whether current complexity matches observed scale pressures.>

## Prioritized Findings

| ID | Severity | Category | Location | Finding Summary | Tier Alignment |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `ARCH-01` | `P0` | `Security` | `path/to/file:42` | `<Concise issue statement>` | `<Required at Tier N / Over-engineered for Tier N>` |
| `ARCH-02` | `P1` | `Boundary` | `path/to/file:18` | `<Concise issue statement>` | `<Required at Tier N>` |

### Detailed Findings

#### `ARCH-01` — `<Short Title>` (`P0` | `<Category>`)
- **Location**: `path/to/file:42`
- **Evidence**: `<Exact observed code pattern, dependency edge, or config snippet>`
- **Why It Matters**: `<Concrete failure mechanism, scaling cliff, security exploit, or maintenance drag>`
- **Tier Alignment**: `<Why this violates Tier N requirements or exclusions>`

## Strengths & Chesterton's Fence Notes

- **Preserve**: `<Verified well-structured modules, clear boundaries, or solid guardrails>`
- **Chesterton's Fence (Verify via Git Before Touching)**: `<Non-obvious guards, retries, or legacy quirks whose git history must be checked before any refactor>`

## Documentation vs. Live Code Discrepancies

- `<List every conflict found between ARCHITECTURE.md / AGENTS.md / README.md and live code, or "None detected.">`

## Deterministic Reconnaissance Evidence

- **Command**: `node scripts/scan_repo.mjs --path "<repo-root>" --format json`
- **Exit Code**: `0`
- **Key Metrics**: `<files scanned, ecosystems, lockfile status, governance docs, fitness configs, lint suppression count, broad catch count, top git hotspots>`

## Scope Closure

This audit was strictly read-only and modified zero files. To convert these `ARCH-NN` findings into a prioritized `/plan`, align on trade-offs via `/grill-me`, and apply non-breaking upgrades, invoke `/enhance-architecture`.
