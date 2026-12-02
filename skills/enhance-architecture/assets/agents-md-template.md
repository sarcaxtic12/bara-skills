# Repository Agent Operating Rules

<!-- Keep this file strictly under 100 lines. Promote zero-exception policies into deterministic hooks, linters, and CI gates rather than lengthening prose. -->

## Precedence Rule (Mandatory)

When this file or repository documentation disagrees with existing live code, follow the conventions used in the existing code, and in your final reply list every inconsistency found between the documentation and the code.

## Verified Commands (Run Before Finishing)

- **Install (frozen)**: `<e.g., pnpm install --frozen-lockfile | uv sync --frozen>`
- **Single test**: `<e.g., pytest tests/path/test_file.py -k test_name>`
- **Full verification gate**: `<e.g., make check # types + lint + boundary-check + full test suite>`

## Map to Deeper Sources of Truth (Load Just-in-Time)

- System codemap & invariants: `ARCHITECTURE.md`
- Architecture decisions: `docs/adr/`
- Active feature specs: `docs/specs/`
- Security & migration runbooks: `docs/runbooks/`

## Non-Negotiable Engineering Guardrails

1. **Proportional Complexity**: Match the repo's current complexity tier. Do not add new architectural layers, DI containers, message brokers, or single-caller interfaces unless explicitly specified.
2. **Search Before Writing**: Search existing modules for helpers, error classes, validation schemas, and DB utilities before creating new ones. Reuse or extend rather than copy-pasting.
3. **No Silent Error Masking**: Do not add empty catch blocks, blanket exception swallowing, or fail-open auth/validation fallbacks.
4. **No Guardrail Gaming**: Do not add `@ts-ignore`, `# noqa`, `eslint-disable`, skip annotations, or raise lint thresholds to force green checks. If tests contradict the spec, stop and report the conflict instead of editing tests.
5. **Zero-Trust Dependencies**: Do not add third-party packages without explicit approval and verified registry/lockfile existence.
6. **Chesterton's Fence**: Before removing unfamiliar guards, retries, or workarounds, inspect `git log` and `git blame` to verify their purpose.
7. **Zero Regressions**: Run the full verification gate and include exact command outputs as evidence before finishing.

## Non-Obvious Repo Quirks & Traps

- `<Record only traps an agent cannot infer from code: e.g., legacy folders not to imitate, generated directories never to hand-edit, mandatory lock_timeout on SQL migrations.>`
