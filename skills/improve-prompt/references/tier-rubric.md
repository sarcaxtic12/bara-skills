# Tier Rubric, Defect Taxonomy, and Ask-vs-Assume Rules

## Contents

- [Four-Tier Proportionality Ladder](#four-tier-proportionality-ladder)
- [8-Class Prompt Defect Diagnostic Taxonomy](#8-class-prompt-defect-diagnostic-taxonomy)
- [Ask-vs-Assume Alignment Rules](#ask-vs-assume-alignment-rules)

## Four-Tier Proportionality Ladder

| Tier | Label | Target Length | Hard Auditor Cap | Typical Trigger | Rewrite Action |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Tier 0** | Pass-Through | 1–3 sentences | <=1.3x orig or <=60 words | Already crisp, unambiguous, bounded | Skip `/grill-me`; confirm execution-ready and return unchanged. |
| **Tier 1** | Crisp Upgrade | 40–120 words | <=130 words | Short/casual ask missing 1–2 slots (format, audience, or boundary) | 1–2 `/grill-me` questions; tighten into 1–2 crisp paragraphs or short bullets. |
| **Tier 2** | Structured Spec | 150–400 words | <=450 words, <=15 constraints | Feature build, bug fix, multi-source analysis, or structured extraction | 2–4 `/grill-me` questions; Six-Slot Modular Anatomy + runnable verification. |
| **Tier 3** | Multi-Stage Blueprint | 300–700 words | <=800 words | Multi-phase workflow, agentic orchestration, or high-blast-radius refactor | 2–4 `/grill-me` questions; phased blueprint with explicit handoffs, gates, and stop rules. |

**Borderline Triage Rule**: When a prompt sits between Tier 2 and Tier 3, default to **Tier 2** unless the task genuinely requires sequential phase gates or distinct tool/verification stages that would break if flattened into one pass.

## 8-Class Prompt Defect Diagnostic Taxonomy

1. **Missing or Vague Objective**: Verbs like "look at", "improve", or "handle" without a concrete end state. *Fix*: Replace with one testable imperative goal.
2. **Ungrounded Context / Missing Inputs**: References unnamed files, implicit stack versions, or absent audience/runtime constraints. *Fix*: Ground in local manifests or ask via `/grill-me`; place context inside delimiters.
3. **Unbounded Scope / Blast Radius**: No boundary on which files, dependencies, or behaviors may change. *Fix*: Add explicit negative scope bounds ("Do not alter public API signatures or add new dependencies").
4. **Missing Output Contract**: Leaves format, length, schema, or tone up to chance. *Fix*: Specify exact structure and sentence/bullet clamps.
5. **Missing Verification / Grounding Criterion**: No way for the receiving AI to check whether its output is right. *Fix*: Add a runnable command/test check (code) or quote-first / source-linked grounding (analysis).
6. **Folklore & Instruction Bloat**: Theatrical expert personas, blanket "think step by step", tipping/threats, all-caps urgency walls, or >15 stacked rules that dilute attention. *Fix*: Strip folklore; keep only load-bearing constraints with a brief *why*.
7. **Sycophantic or Biased Framing**: Leading assertions ("Prove why X is better than Y"), loaded first-person beliefs, or binary True/False classifiers with an `"Unknown"` escape hatch. *Fix*: Reframe as neutral evaluation; remove `"Unknown"` from binary classifiers.
8. **Inverted Input Ordering**: Short task instruction placed above a long pasted document/code block, weakening instruction adherence. *Fix*: Move long data into delimited blocks at the top and place the query/instructions at the end.

## Ask-vs-Assume Alignment Rules

Use this matrix during Stage 2 (`/grill-me`) to avoid both under-clarifying and over-interrogating:

| Situation | Action | Why |
| :--- | :--- | :--- |
| Answerable from local workspace files (`package.json`, `tsconfig.json`, `@path`) | **Inspect locally, do not ask** | Saves user turns and prevents stale memory guesses. |
| Ambiguous end-state, target audience, or success metric | **Ask** (`ask_question` + `(Recommended)`) | Guessing the goal causes silent scope hijacking. |
| Ambiguous blast radius (refactor vs minimal patch, new deps allowed?) | **Ask** (`ask_question` + `(Recommended)`) | Protects user repo/work from unwanted edits. |
| Ambiguous output format when multiple valid shapes exist (JSON vs Markdown vs diff) | **Ask** (`ask_question` + `(Recommended)`) | Eliminates rework on the downstream AI call. |
| Standard stylistic polish (clarity, active voice, delimiter hygiene) | **Assume silently** | Core job of `/improve-prompt`; asking adds friction. |
| Nice-to-have feature ideas the user did not mention | **Do not ask & do not inject** | Keep out of the prompt; list optionally under `### Assumptions & Optional Next Steps`. |
