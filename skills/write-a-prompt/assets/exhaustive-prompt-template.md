# Implementation Prompt: <Feature Title>

- **Feature Slug**: `<feature-slug>`
- **Target Workspace / Mode**: `<repo-name or Greenfield>`
- **Codebase Complexity Tier**: `<Tier 0-4 or Greenfield>`
- **Grounding Sources**: Phase 1 Alignment, Phase 2 `/audit-architecture` & `/deep-research`, Phase 3 Alignment

---

## 1. Objective & Success Criteria

### Goal
State the exact user-facing problem this feature solves and the primary end-to-end flow in 2–4 concise sentences.

### Falsifiable Success Criteria
- [ ] Criterion 1: Observable behavior, input/output contract, or measurable threshold.
- [ ] Criterion 2: Observable behavior, error path, or integration outcome.
- [ ] Criterion 3: All verification commands in Section 7 pass with exit code `0`.

---

## 2. Codebase Context & Architectural Invariants

### Stack & Runtime Baseline
- **Language / Framework**: `<exact language, runtime version, framework version>`
- **Key Dependencies (Pinned)**: `<package@version from manifest or verified research>`
- **Dependency Policy**: `<No new dependencies | Approved additions: pkg@version>`

### Relevant Module Map
| Path | Responsibility | Change Type (`Read-Only` / `Modify` / `Create`) |
| --- | --- | --- |
| `<path/to/existing/file>` | `<Current role and key symbols>` | `<Read-Only or Modify>` |
| `<path/to/new/file>` | `<Planned responsibility>` | `Create` |

### Chesterton's Fence Invariants & Known Risks (`ARCH-NN`)
- **Invariant 1**: `<What exists today and why it must not be broken>`
- **Risk (`ARCH-NN`)**: `<Existing architectural constraint this feature must respect>`

---

## 3. Verified Technical Specifications & Constraints

### Data Models & Interfaces
Define exact TypeScript interfaces, Pydantic/JSON schemas, DB migrations, or API request/response payloads.

```text
<Exact contract, schema, or endpoint signature>
```

### API, Protocol & Integration Details
- **External APIs / SDKs**: `<Verified package, exact version, required endpoints/methods>`
- **State Ownership**: `<Where state lives, persistence mechanism, lifecycle/TTL>`
- **Auth, Security & Privacy**: `<Authz checks, secret env var names, input sanitization, rate limits>`

---

## 4. Phased Implementation Plan

Execute phases in order. Do not skip ahead before the current phase's checks pass.

### Phase 1: `<Foundations — Schemas, Types, Contracts>`
- Target files: `<exact file paths>`
- Work: `<Concrete deliverables and symbol boundaries>`

### Phase 2: `<Core Logic & Integrations>`
- Target files: `<exact file paths>`
- Work: `<Concrete deliverables and integration points>`

### Phase 3: `<Surface Wiring — API / UI / CLI>`
- Target files: `<exact file paths>`
- Work: `<Concrete wiring into existing entrypoints>`

### Phase 4: `<Tests & Hardening>`
- Target files: `<exact test file paths>`
- Work: `<Unit, integration, and edge-case test coverage>`

---

## 5. Scope Boundaries & Non-Goals

Explicitly out of scope for this task—do not build, refactor, or expand into these areas:
- `<Non-goal 1 — e.g., multi-tenant billing or RBAC redesign>`
- `<Non-goal 2 — e.g., unrelated refactors outside the module map>`
- `<Non-goal 3 — e.g., unrequested UI redesigns or extra dependencies>`

---

## 6. Edge Cases & Failure Handling

| Scenario | Expected Behavior | User / Caller Signal |
| --- | --- | --- |
| `<Upstream timeout or 429>` | `<Retry/backoff or graceful fallback>` | `<Exact error code / UI state>` |
| `<Malformed or empty input>` | `<Validation rejection before side effects>` | `<Exact 4xx / message>` |
| `<Partial failure / cancellation>` | `<Cleanup or idempotent rollback>` | `<Logged diagnostic + clean state>` |

---

## 7. Verification & Acceptance Gates

Run these exact commands from the repository root after implementation:

```bash
# 1. Typecheck / Lint
<exact lint or typecheck command>

# 2. Unit & Integration Tests
<exact test command>

# 3. Build Check
<exact build command>
```

### Final Acceptance Checklist
- [ ] Every command above exits `0` with no skipped or weakened assertions.
- [ ] All Chesterton's Fence invariants in Section 2 remain intact.
- [ ] No files outside the Section 2 Module Map were modified unnecessarily.
- [ ] All Success Criteria in Section 1 are demonstrably satisfied.
