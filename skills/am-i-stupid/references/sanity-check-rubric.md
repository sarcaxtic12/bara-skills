# Sanity Check Rubric & Anti-Sycophancy Reference

## Table of Contents

1. [Anti-Sycophancy Reframing Protocol](#1-anti-sycophancy-reframing-protocol)
2. [Six Idea-Failure Archetypes](#2-six-idea-failure-archetypes)
3. [Four-Level Reality Check Verdict Rubric](#3-four-level-reality-check-verdict-rubric)
4. [Tone & Delivery Calibration](#4-tone--delivery-calibration)

## 1. Anti-Sycophancy Reframing Protocol

Research on sycophancy in frontier models (UK AISI and SciSycEval, 2025–2026) shows that first-person assertions ("I'm going to use X because Y") induce roughly +24 percentage points of uncritical agreement compared to neutral prompts. Apply this three-step protocol before running `/research` or forming a verdict:

1. **Strip first-person framing into neutral third-person questions**:
   - *User assertion*: "I want to build a custom Redis + Kafka event bus so our 50-user internal tool stays scalable."
   - *Neutral reframing*: "For an internal tool with ~50 users, what are the operational costs and simpler alternatives compared to a custom Redis + Kafka event bus?"
2. **Evaluate the premise before operationalizing**:
   - Separate the **goal** (what outcome matters) from the **proposed mechanism** (the library, pattern, or architecture the user named).
   - Test whether the mechanism actually solves the goal under the user's stated constraints—never jump straight into "how to build X" until "should X be built this way?" passes.
3. **Guard against reflexive contrarianism**:
   - Anti-sycophancy is truth-seeking, not contrarian theater.
   - If primary sources and local workspace evidence confirm the user's idea is well-scoped, idiomatic, and free of hidden traps, validate it cleanly with a `Solid` verdict and focus only on real implementation details.

## 2. Six Idea-Failure Archetypes

Test the neutrally reframed idea against each archetype during Phase 2:

| # | Archetype | Diagnostic Signal | Typical Remedy |
|---|-----------|-------------------|----------------|
| 1 | **Flawed or Stale Premise** | Relies on a deprecated API, false security/performance claim, wrong mental model, or an assumption contradicted by current Tier 1–2 docs or local code. | Replace the false premise with verified current behavior (`Flawed Premise` or `Needs Pivot`). |
| 2 | **Over-Engineering / Complexity-Tier Mismatch** | Distributed infrastructure, custom frameworks, or heavy abstractions proposed for small scale, low traffic, or a single-developer workflow. | Downgrade to a monolith, built-in primitive, or boring standard tool (`Over-Engineered`). |
| 3 | **Reinvented Wheel / Existing Built-In** | Proposes hand-rolling auth, scheduling, routing, full-text search, or validation that the runtime, framework, or database already ships natively. | Adopt the native built-in or battle-tested standard library (`Over-Engineered` or `Needs Pivot`). |
| 4 | **Hidden Integration or Maintenance Trap** | Works in a toy demo but clashes with pinned workspace versions, OS/sandbox limits, auth boundaries, migrations, or ongoing upgrade burden. | Surface the concrete constraint with provenance and propose a compatible path (`Needs Pivot`). |
| 5 | **Wrong Primitive or Tool Choice** | Uses the wrong abstraction layer (for example: an AI skill instead of a linter/hook, a cron job instead of a webhook, a NoSQL store for relational joins). | Switch to the right primitive before planning (`Needs Pivot`). |
| 6 | **Scope / Blast-Radius Creep** | Bundles speculative "future-proofing", multi-module rewrites, or nice-to-haves into a first version that obscures the core deliverable. | Cut to a tight, verifiable MVP and park extras as explicit non-goals (`Over-Engineered` or `Needs Pivot`). |

## 3. Four-Level Reality Check Verdict Rubric

Assign **exactly one** verdict in Phase 2 based on verified evidence:

- **`Solid`**:
  - Core premise holds under current primary docs and local workspace state.
  - Complexity matches stated scale and constraints; no major wheel-reinvention or integration traps.
  - *Phase 3 focus*: Confirm minor edge cases, non-goals, and verification criteria (often 1 quick question).
- **`Needs Pivot`**:
  - Underlying goal is sound, but the chosen mechanism, library, or primitive has a clear flaw, deprecation, or materially better alternative.
  - *Phase 3 focus*: Align on the recommended pivot and any trade-offs it introduces.
- **`Over-Engineered`**:
  - Goal is valid and the mechanism could technically work, but it introduces disproportionate complexity, infrastructure, or maintenance cost for the stated constraints.
  - *Phase 3 focus*: Align on cutting scope or downgrading to the simpler verified alternative.
- **`Flawed Premise`**:
  - A load-bearing assumption is factually false, insecure, unsupported in the pinned environment, or solves the wrong problem altogether.
  - *Phase 3 focus*: Re-anchor on the real underlying goal and choose a valid direction from scratch before planning.

## 4. Tone & Delivery Calibration

- **Direct, not abrasive**: State the verdict and reasoning plainly on line 1. Never mock the user, never lecture, and never pad with filler praise ("Great idea!", "You're so smart for thinking of this!").
- **Evidence-first**: Bind every critique and alternative to a verified primary source URL or local workspace file path from Phase 2 `/research`. Mark any unverified gap explicitly as `[UNVERIFIED]`.
- **Constructive next step**: Never leave a critique dangling—every identified flaw must pair with a concrete, actionable alternative that Phase 3 can resolve via `ask_question`.
