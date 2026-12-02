# Swarm Orchestration Guide for Deep Research

## Contents

1. [When to Use `/swarm` Mode](#1-when-to-use-swarm-mode)
2. [Model-Tiering Strategy (Quota & Speed Efficiency)](#2-model-tiering-strategy-quota--speed-efficiency)
3. [Roster Design & Non-Overlapping Track Briefs](#3-roster-design--non-overlapping-track-briefs)
4. [Board Hygiene & Single-Threaded Writes](#4-board-hygiene--single-threaded-writes)
5. [Wave Execution & Clean-Context Verifier Handoff](#5-wave-execution--clean-context-verifier-handoff)
6. [Clean Shutdown](#6-clean-shutdown)

---

## 1. When to Use `/swarm` Mode

Use `/swarm` orchestration for `/deep-research` in either of two cases:

1. **User-Prompted**: The user explicitly invokes `/swarm` or asks to parallelize the deep dive with a swarm (for example, `/deep-research with /swarm and prepare a /plan`).
2. **Coordinator-Recommended**: The investigation combines >=3 broad external research axes, deep local codebase analysis, and a codebase-grounded `/plan` synthesis where a shared message board and cheaper explorer models materially improve throughput. If the user did not explicitly request `/swarm`, briefly confirm before spawning workers (respecting `/swarm`'s rule not to start a swarm unprompted).

## 2. Model-Tiering Strategy (Quota & Speed Efficiency)

Allocate model intelligence to the phases where frontier reasoning actually moves accuracy, while offloading high-volume read-only search to cheaper, faster models:

| Role | Recommended Model Tier | Rationale |
| :--- | :--- | :--- |
| **Coordinator** (You) | User's chosen high-intelligence model | Owns local framing, 4-Axis Context Expansion Map, deduplication, ACH synthesis, `docs/research/<slug>-YYYY-MM-DD.md`, and `/plan` handoff. |
| **Explorer Workers** (`@track-*`, `@adversarial`, `@codebase-mapper`) | Cheaper / lower-quota fast model (e.g., Flash / Hydrogen) when user-approved or user-prompted | Explorers execute bounded read-only web searches and file reads (8-10 tool calls each) and return structured digests. Always inspect `swarm{action:"models"}` first and honor the user's explicit model preference. |
| **Clean-Context Verifier** (`@verifier`) | High-intelligence model (`pro` / coordinator model) | Claim verification, full-text source auditing, 5-axis force calibration, and spotting subtle contradictions depend heavily on frontier reasoning. |

**Model selection check**: Call `swarm{action:"models"}` before adding workers to read exact available model names. Do not guess model IDs.

## 3. Roster Design & Non-Overlapping Track Briefs

Keep the swarm lean and stay within the **3-5 concurrent explorers per wave** cap:

- **`@codebase-mapper`** (optional, for large repos): Maps local architecture, modules, config seams, conventions, and pinned versions (`workspace: "inherit"`, read-only).
- **`@track-standards`** / **`@track-ecosystem`** / **`@track-paradigms`**: 2-3 non-overlapping external tracks mapped directly from `.research_tmp/<slug>/research_plan.md` (`workspace: "inherit"`, read-only).
- **`@adversarial`**: Mandatory dedicated disconfirmation explorer hunting failure modes, postmortems, deprecations, CVEs, and "why teams migrated away" evidence (`workspace: "inherit"`, read-only).
- **`@verifier`**: Spawned **only at Phase 5** (fresh, never `fork`ed from coordinator) so it has zero planning trace (`workspace: "inherit"`, read-only).

### Required Elements in Every Explorer Brief
Because new workers start cold, every `swarm{action:"add"}` brief must state:
1. Exact track scope and pre-committed queries from `.research_tmp/<slug>/research_plan.md`.
2. Strict read-only rule: **do not edit or create workspace files**; return findings on the board only.
3. Requirement to apply the Tier 0-5 credibility rubric, anti-fluff/GEO filtering, and adversarial de-biasing rules specified by the coordinator.
4. Hard cap of **8-10 tool calls** and **1,000-2,000 token** structured digest return format (Key Findings with Tier + URL/path, Disconfirming Evidence, Unused Adjacent Signals, Remaining Gaps).
5. Instruction to report back to `@coordinator` with `[done]` once finished and then idle via `swarm_wait`.

## 4. Board Hygiene & Single-Threaded Writes

- **Single-threaded writes**: Only the coordinator writes `.research_tmp/<slug>/track_<id>.md`, `.research_tmp/<slug>/todo.md`, `docs/research/<slug>-YYYY-MM-DD.md`, and any `/plan` handoff. Explorers never write files.
- **Short board messages**: Explorers post concise structured digests (1,000-2,000 tokens max), never raw pasted web pages. Reference earlier posts by `#seq` instead of re-quoting.
- **No `@all` for status**: Use `@coordinator` when reporting finished digests. Avoid noisy greetings or acknowledgments.
- **Persist immediately**: As each explorer posts `[done]`, the coordinator saves its digest to `.research_tmp/<slug>/track_<id>.md` and updates `.research_tmp/<slug>/todo.md`.

## 5. Wave Execution & Clean-Context Verifier Handoff

1. **Wave 1**: Spawn 3-5 explorers in parallel. Park with `swarm_wait` until digests arrive.
2. **Saturation & Wave 2**: Deduplicate primary origins and check >=90% saturation across all 4 axes. If gaps remain, either reuse waiting explorers via `@<name>` targeted snowballing prompts or spawn 1-2 focused follow-ups (respecting the 3-5 concurrency cap).
3. **Kill Explorers Before Synthesis**: Once discovery stops (`STOP_SATURATED` or `STOP_BUDGET_CAPPED`), kill explorer workers (`swarm{action:"kill"}`) so they do not consume context during synthesis.
4. **Phase 4 Synthesis**: Coordinator alone drafts `docs/research/<slug>-YYYY-MM-DD.md`.
5. **Phase 5 Clean-Context Verification**:
   - Spawn a fresh `@verifier` worker on a high-intelligence model (**do NOT pass `fork`**).
   - Brief `@verifier` with ONLY: (a) the path to `docs/research/<slug>-YYYY-MM-DD.md`, (b) the clean-context verification gate spec path from `SKILL.md`, and (c) pinned local version constraints.
   - Instruct `@verifier` to ignore prior board messages (or read only the draft report and verification spec) and post its structured `VERDICT / LBC_CHECKED / VIOLATIONS / MISSING_COUNTEREVIDENCE` back to `@coordinator`.
   - Run `python3 scripts/verify_claims_gate.py --report "docs/research/<slug>-YYYY-MM-DD.md" --format json` in parallel or immediately after.
   - Repair up to 2 rounds if `FAIL`.

## 6. Clean Shutdown

Before returning the <=500-token Executive Pointer to the user:
1. Confirm `docs/research/<slug>-YYYY-MM-DD.md` is persisted and verified.
2. Kill `@verifier` and any remaining workers via `swarm{action:"kill"}`.
3. Present the concise Executive Pointer and next-step command (`/plan`, `/boost`, or `/teamwork`) to the user.
