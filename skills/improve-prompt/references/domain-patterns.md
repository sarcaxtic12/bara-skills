# Domain Playbooks and Cross-Provider Frontier Matrix

## Contents

- [Coding & Debugging](#coding--debugging)
- [Architecture & Spec-Driven Design (SDD)](#architecture--spec-driven-design-sdd)
- [Deep Research & Synthesis](#deep-research--synthesis)
- [Analysis & Structured Extraction](#analysis--structured-extraction)
- [Writing & Communication](#writing--communication)
- [Agentic & Multi-Tool Workflows](#agentic--multi-tool-workflows)
- [Cross-Provider Frontier Matrix (2025-2026)](#cross-provider-frontier-matrix-2025-2026)

## Coding & Debugging

- **Anchor to evidence**: Require reproducing the failure or reading exact target files/symbols before proposing edits.
- **Blast-radius bounds**: Explicitly state allowed files/directories, dependency policy ("no new packages"), and backward-compatibility invariants.
- **Runnable verification**: End with the exact test, typecheck, or lint command that defines "done" (for example, `npm test -- auth.spec.ts`).
- **Avoid**: Asking for "clean, production-ready, best-practice code" without naming the concrete invariant (error handling, latency, typing).

## Architecture & Spec-Driven Design (SDD)

- **Decision framing**: State the concrete trade-off axes (latency, consistency, operational complexity, team size) and hard constraints (budget, compliance, existing infra).
- **Neutral comparison**: Require evaluating at least 2 viable options plus explicit non-goals and failure modes, avoiding leading preferences.
- **Contract-first output**: Request interfaces/schemas, state transitions, and migration rollback steps before implementation prose.
- **Escalation note**: If the user needs a full repo-audited `.md` build spec rather than a clean prompt, note `/write-a-prompt` in optional next steps.

## Deep Research & Synthesis

- **Temporal & scope anchors**: Pin the target date window, versions, geographies, or primary source types (official docs, benchmarks, RFCs) to prevent stale synthesis.
- **Claim-level grounding**: Require separating verified facts (with exact citations or quotes) from open uncertainties or conflicting reports.
- **Output shape**: Specify a compact decision table plus a bounded executive summary (e.g., 5 bullets max) rather than an open-ended essay.

## Analysis & Structured Extraction

- **Data-first layout**: Place the source document, log, or transcript at the top inside `<document>` or `<data>` tags, and put the schema/instructions at the bottom.
- **Quote-first grounding**: For high-stakes extraction, instruct the model to extract verbatim evidence spans before deriving labels or summaries.
- **Binary classifier discipline**: For True/False or Yes/No classification, enforce strict binary labels and omit `"Unknown"` / `"Unclear"` options unless the user explicitly requires tri-state abstention (prevents abstention inflation).
- **Schema lock**: Provide one exact JSON/YAML/table skeleton with field types and nullability rules.

## Writing & Communication

- **Audience & action**: Name who reads the piece, what they already know, and the single decision or action it should trigger.
- **Positive style targets + why**: Describe the desired voice affirmatively ("direct, technical, active voice so busy engineers can scan in 30 seconds") instead of vague negatives ("don't sound robotic").
- **Length clamps**: Set hard ceilings (word count, paragraph count, or bullets per section) to prevent filler intros and throat-clearing conclusions.

## Agentic & Multi-Tool Workflows

- **Phased checkpoints**: Break Tier 3 tasks into numbered stages with explicit inputs, outputs, and stop/bailout conditions.
- **Read-before-act & least privilege**: Require inspecting state before mutating; flag destructive or external-side-effect actions for explicit confirmation.
- **Failure recovery**: Specify a bounded retry ceiling (for example, max 2 repair loops) and what diagnostic state to report if blocked.

## Cross-Provider Frontier Matrix (2025-2026)

Apply these subtle adjustments **only** when the user specifies a target model family; otherwise write clean, provider-neutral Markdown/XML prompts:

| Model Family | Structural Preference | Reasoning & Control Notes | Watch-Outs |
| :--- | :--- | :--- | :--- |
| **Claude (4.5–5.x)** | Clear XML tags (`<context>`, `<constraints>`, `<output_format>`) excel for multi-part inputs. | Responds strongly to brief *why* rationales; extended thinking replaces manual CoT. | Avoid aggressive all-caps imperatives ("CRITICAL", "MUST"), which trigger over-eager tool calls and literal rigidity. |
| **OpenAI (GPT-5 / 6.2 Astra)** | Clean Markdown headers or XML; concise, direct specifications. | Built-in reasoning effort handles multi-step deduction; skip "think step by step". | Over-specifying micro-steps can fight internal planning; focus on end-state invariants and verification. |
| **Gemini (2.5–4)** | Consistent Markdown or XML; place long context/files first, final query at the bottom. | Strong long-context synthesis; benefits from explicit output length clamps and quote-first grounding. | Keep constraints non-contradictory and <=15 rules to maintain high instruction adherence across long inputs. |
