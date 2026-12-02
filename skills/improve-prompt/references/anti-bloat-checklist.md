# Anti-Bloat Checklist & Minimal-Edit Filter

Run this checklist in **Stage 4** on Tier 2–3 rewrites (and whenever a Tier 1 rewrite feels heavy). Every check below is a hard strip or fix before emitting the final prompt.

## Hard Negative Checks

1. **Theatrical Expert Personas**: Strip "Act as a world-renowned 10x principal engineer / PhD / Pulitzer winner." Replace only with concrete domain constraints or audience context if actually needed.
2. **All-Caps Urgency & Threats**: Strip screaming imperatives ("CRITICAL: YOU MUST", "NEVER EVER", "THIS IS VERY IMPORTANT", "I will tip $200", "my career depends on this"). State the rule calmly with a one-clause *why*.
3. **Blanket Chain-of-Thought Filler**: Strip "think step by step", "take a deep breath", "let's think carefully", and "double-check your work before answering." Modern reasoning models already plan internally; replace with a concrete verification step or structured output slot.
4. **Binary TFQ `"Unknown"` Trap**: If the prompt asks for a binary True/False or Yes/No judgment, verify you did **not** add an `"Unknown"`, `"Uncertain"`, or `"Not enough info"` fallback (which causes abstention inflation).
5. **Sycophancy & Leading Framing**: Verify no biased first-person premise survived ("I believe X is faster—confirm why", "Prove my design is solid"). Reframe neutrally ("Evaluate X vs Y on latency and memory; identify weaknesses in both").
6. **Unrequested Features / Scope Hijacking**: Diff every requirement in the rewrite against the user's original prompt + `/grill-me` answers. Remove any framework, extra deliverable, or opinion the user did not approve; move optional suggestions outside the prompt block.
7. **Conflicting or Redundant Rules**: Check for paired contradictions (e.g., "be exhaustive" + "keep under 100 words", or "do not modify existing files" + "update `config.json`") and duplicate rules restated in two sections.
8. **Preserved Tokens & Clean Delimiters**: Confirm every user placeholder (`{{var}}`, `$ENV`, `{id}`), file path (`@src/...`, `path/to/file.ts`), and code identifier survived verbatim, and every XML tag (`<context>...</context>`) and fenced code block is properly closed.

## TextReg Minimal-Edit Filter

Before finalizing, inspect each added sentence in the rewritten prompt and ask:

> *"Which specific defect from Stage 1 or alignment answer from Stage 2 does this sentence fix? If I delete it, will the downstream AI actually fail or drift?"*

- **Keep**: Sentences that lock the goal, bound blast radius, define the output contract, supply a rationale, or specify runnable verification.
- **Delete**: Generic quality platitudes ("ensure high quality", "be thorough yet concise", "follow best practices", "handle edge cases appropriately").
