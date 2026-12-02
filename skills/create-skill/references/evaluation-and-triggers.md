# Skill Evaluation, Trigger Optimization, and Release Gates

## Table of Contents
- [1. Decoupled Evaluation Principles](#1-decoupled-evaluation-principles)
- [2. Experiment A: 60/40 Trigger Description Optimization](#2-experiment-a-6040-trigger-description-optimization)
- [3. Experiment B: Paired Execution Benchmarking](#3-experiment-b-paired-execution-benchmarking)
- [4. Keep / Revise / Remove Decision Gate](#4-keep--revise--remove-decision-gate)

---

## 1. Decoupled Evaluation Principles

Always separate **execution quality testing** (Experiment B) from **trigger activation testing** (Experiment A):
- Forcing a skill open proves nothing about natural discoverability.
- Successful triggering proves nothing about output correctness.
- **Run Experiment B first** until `SKILL.md` instructions and scope boundaries stabilize, **then optimize the `description` via Experiment A last**.
- Exclude `evals/` from published runtime distribution archives (keep dev-only or `.gitignore`/packaging-excluded).

---

## 2. Experiment A: 60/40 Trigger Description Optimization

Use this protocol when optimizing a model-invocable skill's `description` (skip for manual-only `disable-model-invocation: true` skills):

1. **Build ~20 realistic trigger queries** (`evals/trigger-queries.json`):
   - **8–10 should-trigger positives**: Vary formality, typos, detail, multi-step chains, and implicit goals that **never name the skill** (e.g., `"hey staging deploy timed out on migrations/0014.sql with a lock timeout, can you check why?"`).
   - **8–10 hard near-miss negatives**: Share domain keywords with the skill but require a *different* workflow (e.g., `"write a Postgres query for 30-day rolling revenue"` as a negative for a migration skill). Never pad with trivial negatives like `"what is the weather?"`.
2. **Freeze a stratified 60/40 split**:
   - **60% Train** (12 queries) and **40% Validation** (8 queries), balanced across positives and negatives. Keep the split fixed across iterations.
3. **Measure statistical hit rates against the real catalog**:
   - Run each query **3 times** in fresh isolated sessions with all normally co-installed skills present (testing in an empty catalog masks routing collisions).
   - Record activation strictly from transcript or tool-call evidence (`yes` / `no` / `unknown`)—never infer activation from output style.
   - Count a query as triggered if its hit rate meets the threshold (typically >=0.5, i.e., >=2/3 runs).
4. **Revise solely from Train failures without keyword overfitting**:
   - Diagnose Train false negatives (broaden conceptual intent/symptom scope) and Train false positives (tighten explicit negative boundaries) **without inspecting Validation failures**.
   - Generalize to the underlying intent category instead of copying verbatim words from failed queries.
   - Keep `description` <=1,024 chars (target 150–450 chars; lead sentence <=200 chars).
5. **Select by Validation peak and run a final holdout**:
   - Stop once Train passes or plateaus (~3–5 iterations).
   - Pick the iteration with the **highest Validation pass rate** (often an earlier iteration before Train overfitting).
   - Confirm generalization on **5–10 brand-new held-out queries** never seen during optimization.

---

## 3. Experiment B: Paired Execution Benchmarking

Measure true lift against an honest baseline (`evals/evals.json`):

1. **Author realistic tasks and assertions before running**:
   - Start with a **2–3 task pilot** to surface obvious defects quickly, then expand to **5–10 tasks** spanning normal paths, malformed inputs, historical bugs, and red herrings.
   - Write assertions *before* running so criteria cannot drift retroactively.
   - **Sanitize prompts against rubric leakage**: Do not accidentally leak expected answers, exact flag names, or grading steps into the prompt text.
2. **Execute paired, clean-context arms (>=3 runs per task per arm)**:
   - Spawn fresh, isolated parallel sessions (never sequential runs in one session) holding model, harness, repo snapshot, tools, and turn limits identical.
   - **Honest baseline (`without_skill`)**: Must retain full access to current searchable product documentation (`llms.txt` or local docs) while excluding sibling skills that could leak overlapping rules.
   - Compare `with_skill` against `without_skill` (or against an `old_skill` snapshot when iterating).
3. **Track three metrics separately**:
   - **Whole-Task Success Rate** vs **Assertion Pass Rate**: Passing 4/5 granular assertions while shipping a broken security check is still a whole-task failure.
   - **Directive Compliance**: Prefer programmatic assertions (valid JSON, passing tests, schema checks, exit codes); require quoted or file-path evidence for every LLM-judged PASS; score rule correctness separately from similarity to historical code.
   - **Operational Efficiency**: Record mean and standard deviation (stddev) of tokens, elapsed seconds, and API turns. High stddev across runs signals ambiguous instructions needing a concrete example.
4. **Filter non-discriminating assertions**:
   - Remove checks that pass 100% in *both* baseline and treatment arms from comparative lift scores (they measure common model knowledge and inflate apparent gain).
   - Keep must-never-break requirements in a separate **`safety_gate_assertions`** array.
5. **Inspect execution transcripts & use Blind A/B Judging for subjective work**:
   - Read full transcripts to diagnose *why* a run failed or burned tokens (loops, skipped checks, wasted reads, ambiguous wording).
   - For subjective outputs (reports, design, prose), pass anonymized outputs from two versions to an independent **Blind Comparator** subagent.
6. **Verify across deployed model tiers**:
   - Test across all model tiers that will run the skill (smaller models often see the steepest relative lift when instructions are crisp, and token economics can invert between model tiers).

---

## 4. Keep / Revise / Remove Decision Gate

Close every evaluation cycle with a concise release record naming skill version, docs version, model, harness, run count, and unresolved caveats:

| Decision | Required Evidence Criteria | Required Action |
| :--- | :--- | :--- |
| **Keep / Ship** | 100% pass on `safety_gate_assertions`, positive Whole-Task Success delta on held-out tasks (or matched accuracy with clear 30–50% token/time savings), and reliable unprompted triggering. | Commit under CODEOWNERS, tag version, and promote core fixtures to CI regression checks. |
| **Revise** | Failures stem from ambiguous phrasing, stale snippets, bloated checklists, script bugs, or description misfires. | Fix underlying causes generally (avoid one-case patches), bundle repeated helpers into `scripts/`, prune wasteful steps, and re-run in a fresh iteration. |
| **Remove / Retire** | Docs-reachable baseline ties or beats the skill, marginal lift fails to cover token/latency/maintenance cost, or a **Capability-Uplift** skill now passes baseline evals unaided on newer models. | Delete cleanly or fold any remaining 2-line invariant into canonical docs or `AGENTS.md`. |
