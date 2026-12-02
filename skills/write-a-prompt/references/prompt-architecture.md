# Prompt Architecture Reference

## Table of Contents

- [1. Six-Slot Modular Anatomy (Feature Specs)](#1-six-slot-modular-anatomy-feature-specs)
- [2. Separating What from How](#2-separating-what-from-how)
- [3. Preventing Requirement Conflicts](#3-preventing-requirement-conflicts)
- [4. Preventing Slopsquatting and Parametric Drift](#4-preventing-slopsquatting-and-parametric-drift)
- [5. Preventing Context Rot](#5-preventing-context-rot)
- [6. Cross-Provider Portability and Anti-Folklore Rules](#6-cross-provider-portability-and-anti-folklore-rules)

## 1. Six-Slot Modular Anatomy (Feature Specs)

Structure every generated `.md` implementation prompt around six non-overlapping slots (mapped onto the 7 sections in `assets/exhaustive-prompt-template.md`):

| Slot | Purpose | Concrete Contents |
| --- | --- | --- |
| 1. Objective & Success Criteria | Define the `What` | User-visible outcome, core flow, falsifiable acceptance criteria. |
| 2. Codebase Context & Invariants | Anchor the `Where` | Complexity Tier, stack, exact file paths, module ownership, Chesterton's Fence guards, `ARCH-NN` risks. |
| 3. Technical Contracts | Lock the `Contracts` | Pinned dependency versions, API/schema shapes, types, auth/security boundaries, config/env vars. |
| 4. Phased Implementation Plan | Sequence the `How` | Ordered build phases with target files per phase and explicit module boundaries. |
| 5. Scope Fences & Failure Policies | Bound the `Edges` | Explicit Out of Scope / Non-Goals, error handling, retry/timeout/fallback rules. |
| 6. Verification & Acceptance Gates | Prove `Done` | Runnable build, lint, typecheck, and test commands plus manual/e2e verification steps. |

Keep each slot single-purpose. If a rule belongs to Contracts, state it once in Slot 3 and refer to it rather than repeating variations across Slots 1, 4, and 5.

## 2. Separating What from How

Conflating functional requirements (`What`) with implementation steps (`How`) causes two failure modes: agents either treat steps as rigid theater and miss the actual behavior, or redesign unrelated modules to satisfy an underspecified goal.

- **Put `What` in Sections 1 and 3**: Describe observable behavior, input/output contracts, latency/safety targets, and data invariants.
- **Put `How` in Section 4**: Sequence the work into small, verifiable phases (for example: Phase A schema/types, Phase B core service logic, Phase C API/UI wiring, Phase D tests), naming the exact files to create or modify in each phase.
- **Preserve architectural autonomy inside boundaries**: Specify module interfaces and invariants tightly, while avoiding line-by-line pseudocode for boilerplate the model already writes cleanly.

## 3. Preventing Requirement Conflicts

Empirical studies of long instruction sets (including CMU rule-interaction benchmarks) show that roughly **11.4% of rule pairs in complex prompts silently contradict each other**. Contradictions cause models to pick arbitrary winners or stall.

Before finalizing the `.md` prompt, run a conflict pass:
1. **Single source of truth**: Every constraint (library choice, timeout, error format, file path) appears in exactly one section.
2. **No hidden trade-off collisions**: Never demand mutually hostile goals without precedence (for example, "zero new dependencies" alongside "use library X", or "never modify existing files" alongside "wire route into `src/app.ts`").
3. **Explicit precedence**: When a real trade-off exists (such as latency vs citation completeness), state the user's Phase 3 decision explicitly so the executing agent does not guess.
4. **Match scope fences to phases**: Verify that no item listed in `Out of Scope / Non-Goals` is accidentally required by a step in the `Phased Implementation Plan`.

## 4. Preventing Slopsquatting and Parametric Drift

AI agents hallucinate plausible package names, deprecated flags, and outdated SDK signatures when prompts leave versions or APIs vague.

- **Pin to manifests first**: For existing repositories, copy exact package names and version ranges from `package.json`, `pyproject.toml`, `Cargo.toml`, or lockfiles observed in Phase 2.
- **Pin new additions to Phase 2 research**: Any newly introduced package or API must cite the exact verified package name, major/minor version, and key entrypoints confirmed during `/deep-research`.
- **State dependency policy explicitly**: Declare whether the implementing agent is allowed to install specific approved packages or must stay strictly within existing dependencies.
- **Use real repo commands**: Copy exact test, lint, and typecheck scripts from the repository rather than guessing `npm test` or `pytest`.

## 5. Preventing Context Rot

Long, noisy prompts degrade recall in the middle of the context window. Exhaustive clarity comes from high-density distillation, not copy-pasted bulk.

- **Distill, never dump**: Never paste raw `/deep-research` search results, full web pages, or entire source files into the `.md` prompt.
- **Use atomic references**: Point to `path/to/file.ts` and named symbols (`createSession`, `RouterConfig`) with a 1-line summary of what must be preserved or extended.
- **Preserve Chesterton's Fence concisely**: For each non-obvious invariant from `/audit-architecture`, write 1–2 lines explaining *what* exists and *why* it must not be broken.
- **Target clean density**: Every paragraph should eliminate a concrete ambiguity. If deleting a sentence leaves the implementing agent with the exact same behavior, delete it.

## 6. Cross-Provider Portability and Anti-Folklore Rules

Generated `.md` prompts may be executed by Claude, Gemini, or GPT/Codex agents. Keep the format clean and model-agnostic:

- **Structure**: Prefer standard Markdown headings (`#`, `##`, `###`), tables, and fenced code blocks. If using XML wrappers for delimited data, stay at most 2 levels deep and close every tag cleanly.
- **Zero theatrical personas**: Omit "You are a world-class 10x principal engineer" preambles—they add tokens without improving code accuracy.
- **Zero all-caps urgency chains**: Replace "CRITICAL: NEVER EVER DO X" with calm, direct constraints that explain *why* the boundary exists.
- **Zero blanket chain-of-thought mandates**: Omit "Think step by step" or "Take a deep breath"—modern reasoning models manage internal reasoning natively.
- **Positive, falsifiable gates**: End every prompt with concrete commands and observable pass criteria so the executing agent can verify completion objectively.
