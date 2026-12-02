# Calibrated Before/After Prompt Examples (Tiers 0–3)

## Contents

- [Tier 0: Pass-Through (No Rewrite Needed)](#tier-0-pass-through-no-rewrite-needed)
- [Tier 1: Crisp Upgrade](#tier-1-crisp-upgrade)
- [Tier 2: Coding & Debugging Spec](#tier-2-coding--debugging-spec)
- [Tier 2: Sycophancy-Neutralized Analysis](#tier-2-sycophancy-neutralized-analysis)
- [Tier 3: Multi-Stage Blueprint](#tier-3-multi-stage-blueprint)

## Tier 0: Pass-Through (No Rewrite Needed)

**Before:**
> Convert `src/utils/dates.ts` from CommonJS `require` to ESM `import` syntax without changing any exported function signatures, then run `npm test -- dates.spec.ts`.

**Action:** Skip `/grill-me`. Goal, file target, scope boundary, and runnable verification are already explicit. Return unchanged.

---

## Tier 1: Crisp Upgrade

**Before:**
> Write a slack message to the team saying our deploy is delayed because of a database migration issue and we'll update them later.

**Alignment (`/grill-me`):** Audience = engineering + product in `#releases`; ETA = next update at 3:00 PM ET; tone = calm and direct.

**After (~68 words):**
```text
Draft a Slack update for `#releases` (audience: engineering and product) announcing that today's production deploy is paused due to a database migration issue.

Requirements:
- Tone: calm, direct, and factual so stakeholders can plan around the delay.
- State that no customer-facing downtime has occurred (or leave a `[STATUS]` placeholder if unconfirmed).
- Commit to the next update at 3:00 PM ET.
- Length: 3–4 short sentences max; no filler apologies.
```

---

## Tier 2: Coding & Debugging Spec

**Before:**
> Act as a world-renowned 10x TypeScript engineer! CRITICAL: YOU MUST fix the race condition in @src/auth/refresh.ts. Think step by step and double-check your work. Make it super clean and production ready.

**Alignment (`/grill-me`):** Concurrent 401s trigger duplicate refresh calls; keep single-flight in-memory promise; no new deps; verify via `npm test -- refresh.spec.ts`.

**After (~165 words):**
```text
Fix the concurrent token-refresh race condition in `@src/auth/refresh.ts` so parallel 401 responses share a single in-flight refresh request.

<scope_boundaries>
- Modify only `@src/auth/refresh.ts` and its unit test file (`src/auth/refresh.spec.ts`).
- Do not add new npm dependencies or change the exported `refreshAccessToken()` return type.
</scope_boundaries>

<constraints>
- Deduplicate concurrent calls using an in-flight promise reference; clear the reference in a `finally` block so subsequent refreshes after settlement execute cleanly.
- If the refresh request fails, reject all waiting callers with the same error so no caller hangs.
- Add a unit test simulating 5 simultaneous calls and asserting the underlying token endpoint is invoked exactly once.
</constraints>

<verification>
Run `npm test -- refresh.spec.ts` and report the exact pass/fail output. Summarize the root cause and fix in 3 bullets max.
</verification>
```

---

## Tier 2: Sycophancy-Neutralized Analysis

**Before:**
> Here is our Q3 churn report [pasted text]. I'm pretty sure the new onboarding flow caused the spike in churn—can you confirm why and classify each ticket as True/False for onboarding-related (or Unknown if not sure)?

**Alignment (`/grill-me`):** Objective evaluation of all churn drivers; strict binary True/False label per ticket; CSV output.

**After (~175 words):**
```text
<document>
{{Q3_CHURN_REPORT}}
</document>

Analyze the Q3 churn report in `<document>` objectively to identify the primary drivers of the churn spike, including—but not assuming—the new onboarding flow.

<constraints>
- Ground every claimed driver in verbatim quotes or ticket IDs from `<document>` before summarizing.
- Evaluate competing explanations (pricing, reliability, onboarding, missing features) with equal rigor; note where evidence is thin.
- For each ticket, classify `onboarding_related` strictly as `True` or `False` based on the strongest textual signal.
</constraints>

<output_format>
1. **Driver Summary**: 3–5 bullets ranked by ticket volume, each citing supporting ticket IDs.
2. **Classification Table**: CSV with columns `ticket_id,onboarding_related,evidence_quote`.
</output_format>
```

---

## Tier 3: Multi-Stage Blueprint

**Before:**
> Help me migrate our Python service from Flask to FastAPI. Don't break anything.

**Alignment (`/grill-me`):** `services/billing/` only; keep REST paths/JSON schemas identical; strangler-fig staged plan; verify with `pytest services/billing/tests`.

**After (~315 words):**
```text
Plan and execute a staged migration of `services/billing/` from Flask to FastAPI while preserving 100% REST route and JSON response parity.

<scope_boundaries>
- Touch only files under `services/billing/`.
- Do not alter database schemas, public URL paths, HTTP status codes, or JSON response keys.
- Add `fastapi` and `uvicorn` only; do not introduce additional third-party frameworks.
</scope_boundaries>

<stages>
1. **Stage 1 — Route & Contract Inventory**: Read all Flask blueprints in `services/billing/` and list every route, HTTP method, request/response model, auth middleware, and error handler in a compact Markdown table. Stop and wait for confirmation before editing code.
2. **Stage 2 — Baseline Test Lock**: Run `pytest services/billing/tests` and record the baseline pass count. If any route lacks a contract test, add minimal characterization tests first so regressions are caught automatically.
3. **Stage 3 — Incremental FastAPI Port**: Port routes one blueprint at a time using Pydantic v2 models matching the Stage 1 inventory. Preserve existing error payload shapes and status codes.
4. **Stage 4 — Parity Verification**: Run `pytest services/billing/tests` and `ruff check services/billing/`. Fix any failures (max 2 repair rounds); if a parity mismatch requires changing a public contract, stop and report the exact conflict instead of guessing.
</stages>

<output_format>
- After Stage 1: Route inventory table + open risks (max 5 bullets).
- After Stage 4: Concise changelog grouped by blueprint, exact `pytest` and `ruff` command outputs, and rollback instructions (3 bullets max).
</output_format>
```
