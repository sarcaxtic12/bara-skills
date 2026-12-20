---
name: efficient
description: >-
  Orchestrate multi-step tasks and subagents across Antigravity model tiers to
  minimize quota burn without degrading quality on critical work. Use when
  invoked via /efficient or when delegating work, optimizing quota, or routing
  subagents by complexity. Do not use for trivial single-step questions,
  one-file edits, or direct answers that need no delegation.
license: Proprietary. See LICENSE in the repository root.
metadata:
  author: user
  version: "1.0.0"
---

# Efficient Model-Tiered Orchestration

## Scope and Bailout Conditions

- Apply this skill on multi-step engineering, research, verification, refactoring, or CI/CD workflows where delegating subtasks across model tiers preserves quota while protecting quality on high-impact code.
- **Direct-vs-Delegate Breakeven Bailout**: Do not spawn a subagent for trivial 1-2 tool work (reading 1-2 files, running one quick command, or making a localized edit under ~20 lines). Subagent context bootstrap costs more quota than executing directly.
- **Hard Quota Ceiling**: Cap all subagent selections at `Gemini Neon (High)`. Never select `Gemini Carbon (*)` or any `XHigh` tier (`Gemini Neon (XHigh)`, `Gemini Helium (XHigh)`, `Gemini Hydrogen (XHigh)`).
- **Topology Guard**: Default strictly to `invoke_subagent`. Never invoke `swarm` unless the user explicitly requested `/swarm` or an active swarm already exists in the conversation.

## Gotchas

- **Cheap-model retry spirals cost more quota than routing right once**: Under-routing foundational systems, shared primitives, or cross-module state changes to `Gemini Helium (Low)` triggers rework loops that burn more quota than a single clean pass on `Gemini Neon (Medium)` or `Gemini Neon (High)`.
- **Pass exact `invoke_subagent` `Model` strings**: Use only exact enum values (`Gemini Helium (Low)`, `Gemini Helium (Medium)`, `Gemini Neon (Medium)`, `Gemini Neon (High)`). If an account plan does not include Neon/Helium, fall back to portable aliases (`flash_lite`, `flash`, `pro`, `inherit`).
- **Context starvation hurts lower-tier models most**: Always supply exact file paths, shell commands, tool/SDK paths, and hard invariants in the subagent `Prompt` so `Helium` workers spend zero turns rediscovering environment quirks.
- **Never poll subagents in a loop**: Launch independent read-only or isolated tasks in parallel (cap at 3-4 concurrent subagents) and end your turn so Antigravity Reactive Wakeup delivers results automatically.
- **Avoid redundant verification passes**: When an implementation worker already passed deterministic lint, typecheck, and test gates, do not spawn a second LLM reviewer unless the diff touches security boundaries, auth, or multi-module contracts.
- **Keep parent context lean**: Delegate broad repo scans and long log inspections to `research` or `Helium` workers returning concise digests so raw file dumps do not inflate parent-turn token costs.

## Model-Tier Routing Matrix

Select the **lowest tier** capable of succeeding cleanly on the first pass:

| Tier | `invoke_subagent` `Model` | Portable Fallback | Best-Fit Tasks |
| :--- | :--- | :--- | :--- |
| **T1 — Minimal / Mechanical** | `Gemini Helium (Low)` | `flash_lite` | CI/CD monitoring (`gh run watch`), log fetching, running test commands, status checks, simple file inventories, mechanical formatting. |
| **T2 — Verification, Docs & Bounded Work** | `Gemini Helium (Medium)` | `flash` | Codebase reconnaissance (`research`), docs and governance updates, config/manifest tweaks, straightforward CI/lint/import fixes, read-only audits and verification. |
| **T3 — Standard Feature & Multi-File Work** | `Gemini Neon (Medium)` | `pro` | Multi-file feature builds, UI/screen migrations onto existing primitives, non-trivial bug fixes, medium refactors needing clean low-bloat code. |
| **T4 — Critical Core Systems (Hard Ceiling)** | `Gemini Neon (High)` | `pro` | Foundational shared modules, design systems, cross-cutting state/sync/concurrency logic, high-blast-radius architecture where mistakes ripple everywhere. |

*Keep the parent orchestrator focused on decomposition, tight subagent prompts, commit/merge gates, and synthesis—avoid doing bulk exploration or repetitive execution on the parent's heavier model when a `Helium` worker can handle it.*

## Core Workflow

1. **Triage and apply the Breakeven Bailout**:
   - Inspect only the minimum local context needed to plan (use a `Gemini Helium (Medium)` `research` subagent for broad codebase mapping).
   - Execute trivial 1-2 step actions directly inline; partition larger work into independent or phased subtasks with explicit file ownership and runnable verification commands.
2. **Route each subtask and emit a 1-line routing tag**:
   - Match each subtask to T1-T4 from the Routing Matrix (strictly honoring the `Gemini Neon (High)` ceiling).
   - Output a concise 1-line routing note before dispatching, for example:
     - `Routing CI monitor -> Gemini Helium (Low)`
     - `Routing core state engine -> Gemini Neon (High)`
3. **Dispatch cleanly without polling**:
   - Pass exact target paths, conventions, non-goals, and the exact verification command in each subagent `Prompt`.
   - Reuse an existing subagent via `send_message` when continuing its exact task instead of paying bootstrap cost for a new worker.
4. **Escalate dynamically on failure, de-escalate once unblocked**:
   - **Monitor -> Fix escalation**: When a `Gemini Helium (Low)` monitor or test runner reports a failure, inspect the error trace first:
     - Mechanical/localized break (lint violation, missing import, typo, single assertion) -> escalate to `Gemini Helium (Medium)`.
     - Complex, cross-module, race-condition, or build-graph failure (or a second failed attempt at `Helium Medium`) -> escalate to `Gemini Neon (Medium)`, and at most once to `Gemini Neon (High)` if still blocked.
   - Emit a concise 1-line escalation note stating the reason (for example, `Escalating CI fix -> Gemini Neon (Medium): cross-module type conflict`).
   - **Retry cap**: Stop after 2 failed escalations on the same blocker and report the root cause to the user rather than burning quota in a loop.
   - **De-escalate immediately**: After a `Neon` worker completes a core fix, return to `Gemini Helium (Low)` for follow-up CI monitoring or routine test reruns.
5. **Verify proportionally**:
   - Run targeted checks matching blast radius; reserve full-suite runs for phase gates and pre-push verification.

## Output Contract

- **During execution**: Emit a concise 1-line routing tag for each delegated subagent and a 1-line escalation note whenever upgrading a tier.
- **Final summary**: Report deliverables, exact verification results, and (whenever 2+ subagents were used) a brief 1-3 line tier summary showing which models handled which phases.
