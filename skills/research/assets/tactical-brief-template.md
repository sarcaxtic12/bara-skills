# Tactical Research Brief: <Short Topic Title>

- **Status**: `VERIFIED` | `PARTIAL_VERIFIED` | `ESCALATION_RECOMMENDED`
- **As-Of Date**: `<YYYY-MM-DD>`
- **Workspace Grounding**: `<Detected stack + exact file paths, or "None">`
- **Stopping Reason**: `STOP_SATURATED` | `STOP_BUDGET_CAPPED`
- **Working Assumptions**: `<Explicit assumptions made; tag unstated optional attributes OPEN_ENDED>`

## 1. Verified Modern Defaults & Exact Specs

- `[VERIFIED]` <Calibrated spec/default with exact version, scope, and numeric values> (`<https://primary-url-or-local-path>`)
- `[VERIFIED]` <Calibrated spec/default> (`<https://primary-url-or-local-path>`)
- `[VERIFIED]` <Calibrated spec/default> (`<https://primary-url-or-local-path>`)

## 2. Implementation-Ready Configuration / Snippets

```<lang>
# Keep strictly <= 25 lines; ready to paste into the target workspace
```

## 3. Top Pitfalls, Deprecations & Gotchas

- `[VERIFIED]` <Breaking change, deprecated flag, or common failure mode + concrete workaround> (`<https://primary-url-or-local-path>`)
- `[VERIFIED]` <Version/runtime constraint or gotcha> (`<https://primary-url-or-local-path>`)

## 4. Conflicts, Caveats & Unverified Flags

- <List any `[CONTESTED]` primary-source disagreements, `[UNVERIFIED]` items, or `None` if fully saturated.>
- <If `Status: ESCALATION_RECOMMENDED`, include the triggered gate(s) and a ready-to-run `/deep-research <pre-filled prompt>` block here.>

## 5. Swarm / Implementation Handoff Directives

- **Do**: <1-3 concrete, execution-ready actions grounded in the verified specs above.>
- **Do Not**: <1-3 anti-patterns, deprecated APIs, or unrequested upgrades to avoid.>
- **Verification Check**: <Exact command, contrast/lint check, or runtime test to confirm implementation correctness.>
