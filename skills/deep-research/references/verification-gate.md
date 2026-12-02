# Clean-Context Load-Bearing Fact Verification Gate

## Contents

1. [Clean-Context Mandate](#1-clean-context-mandate)
2. [Six-Stage Verification Pipeline](#2-six-stage-verification-pipeline)
3. [Evidential Status Tags](#3-evidential-status-tags)
4. [ICD 203 Likelihood and Confidence Scales](#4-icd-203-likelihood-and-confidence-scales)
5. [Structured Verifier Output Schema](#5-structured-verifier-output-schema)

---

## 1. Clean-Context Mandate

The verifier (`research-verifier` subagent or clean `@verifier` swarm worker) must run in a **fresh context** receiving ONLY:

1. Path to the draft report (`docs/research/<slug>-YYYY-MM-DD.md`).
2. This verification specification document.
3. Pinned local version and runtime constraints from Phase 0.

It must NOT receive the coordinator's planning trace, search logs, or explorer chat history. Evaluating claims cold exposes unsupported leaps, stale citations, and confirmation bias that the author cannot see.

## 2. Six-Stage Verification Pipeline

Execute all six stages in order against the draft report:

### Stage 1: Load-Bearing Claim (LBC) Extraction & Tagging
- Identify every claim that drives a recommendation, architectural decision, `/plan` step, security boundary, version constraint, benchmark comparison, or cost/risk estimate.
- Confirm each such claim is registered in Section 5 (**Load-Bearing Verification Ledger**) with a unique ID (`LBC-01`, `LBC-02`, ...).
- Flag any un-ledgered load-bearing claim in the body as a `VIOLATION`.

### Stage 2: Existence & Provenance Check
- Verify that every cited URL or local file path actually exists and resolves to the claimed entity (no hallucinated URLs, fabricated RFC numbers, or non-existent local files).
- Verify that each cited source matches its claimed Tier (0-5) and is not a Tier 5 SEO/GEO fluff page or circular secondary summary when a Tier 0-2 primary source exists.

### Stage 3: Direct Full-Text Read
- For every load-bearing external or local claim, inspect the actual cited primary source or local file—do not trust the report's paraphrase or a search snippet alone.
- Confirm the source actually states the claimed behavior, default, flag, version range, or limitation without quote-mining or out-of-context distortion.

### Stage 4: 5-Axis Force Calibration
Audit every load-bearing claim across five precision axes:
1. **Scope**: Does the claim over-generalize a narrow case (e.g., one OS, runtime, or config mode) to all environments?
2. **Version / Temporal Anchor**: Does the cited behavior match the workspace's pinned versions and today's date, or is it from an outdated major release?
3. **Quantification**: Are numbers, limits, latencies, and percentages exact and properly conditioned (unit, workload, sample size)?
4. **Causation vs Correlation**: Does the report assert causation where the source only observed correlation or anecdote?
5. **Local Codebase Fit**: Do local file paths, symbols, and architectural claims match the real repository inspected in Phase 0?

### Stage 5: Independent Triangulation & Conflict Audit
- Check that high-impact recommendations do not rest on a single vendor marketing claim or a single uncorroborated blog post.
- Verify that duplicate syndicated sources were collapsed to unique primary origins.
- Verify that Section 4 (**Adversarial Counter-Evidence, Failure Modes & Limitations**) contains concrete, sourced counter-evidence rather than generic caveats. If obvious counter-evidence or known failure modes were omitted, list them under `MISSING_COUNTEREVIDENCE`.

### Stage 6: Final Gate Decision
- **`PASS`**: Zero unresolved `VIOLATION`s; all LBCs are backed by verified Tier 0-2 (or explicitly corroborated Tier 3) sources; genuine conflicts are marked `CONTESTED`; stopping status is honest; counter-evidence is substantive.
- **`FAIL`**: One or more `VIOLATION`s remain (fabricated/broken citation, unsupported LBC, version mismatch, overclaimed force, missing ledger entries, unresolved `TODO`/`TBD`/`UNCHECKED` markers, or superficial counter-evidence). Return exact repair instructions to the coordinator (max 2 repair rounds).
- **`PARTIAL_VERIFIED`**: Used ONLY by the coordinator after exhausting the 2-round repair budget when specific claims remain paywalled or unverifiable—those claims must be quarantined under Unverified / Open Gaps and tagged `UNVERIFIED / PAYWALLED`.

## 3. Evidential Status Tags

Every row in the Load-Bearing Verification Ledger must carry exactly one of these tags:

- **`VERIFIED`**: Directly confirmed by reading the cited Tier 0-2 primary source (or corroborated Tier 3 primary trace) matching version and scope.
- **`CONTESTED`**: Credible independent sources actively disagree; both positions and their conditions are documented in the report.
- **`INFERENCE`**: Logical synthesis derived from verified facts (must explicitly cite the underlying `LBC-*` IDs and never masquerade as a direct quote).
- **`UNVERIFIED / PAYWALLED`**: Source could not be accessed or independently confirmed; quarantined from driving mandatory recommendations.

## 4. ICD 203 Likelihood and Confidence Scales

Never collapse probability and evidence quality into a single vague adjective. State them separately when making forward-looking judgments or architectural risk assessments:

- **Likelihood (Probability of Outcome)**:
  - *Almost Certain* (95-99%) | *Very Likely* (80-95%) | *Likely* (55-80%) | *Roughly Even Chance* (45-55%) | *Unlikely* (20-45%) | *Very Unlikely* (5-20%) | *Remote* (1-5%).
- **Confidence (Quality & Corroboration of Evidence)**:
  - **High Confidence**: Corroborated by multiple independent Tier 0-2 primary sources with minimal gaps or contradictions.
  - **Moderate Confidence**: Credible primary evidence exists, but relies on limited independent corroboration, partial version coverage, or manageable assumptions.
  - **Low Confidence**: Sparse, indirect, rapidly changing, or conflicting evidence; decision should include a spike or prototype before committing.

## 5. Structured Verifier Output Schema

The verifier must return its audit in this exact structure:

```markdown
VERDICT: PASS | FAIL
LBC_CHECKED: <count>
VIOLATIONS:
- [LBC-XX | Section Y] <exact defect: broken URL / version mismatch / overclaim / missing citation / un-ledgered claim> -> <required fix>
MISSING_COUNTEREVIDENCE:
- <concrete failure mode, trade-off, or disconfirming angle omitted from Section 4>
NOTES:
- <optional brief calibration note on ICD 203 confidence or stopping honesty>
```
