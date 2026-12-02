# Deep Research Report: <Topic Title>

## Metadata & Audit Control

| Field | Value |
| :--- | :--- |
| **Report ID / Slug** | `<slug>-YYYY-MM-DD` |
| **Date Anchored** | `YYYY-MM-DD` |
| **Workspace / Target** | `<repo name or general domain>` |
| **Pinned Local Versions** | `<key runtimes, frameworks, dependencies>` |
| **Execution Topology** | `Subagent Fan-Out` \| `Swarm Mode (/swarm)` |
| **Stopping Status** | `STOP_SATURATED` \| `STOP_BUDGET_CAPPED` |
| **Verification Gate Verdict** | `PASS` \| `PARTIAL_VERIFIED` |
| **Audit Rounds Completed** | `1` \| `2` |

---

## 1. Executive Decision Summary

- **Bottom-Line Recommendation**: <1-2 sentence concrete recommendation anchored to this workspace's constraints.>
- **Key Verified Findings**:
  1. <Finding 1> — *ICD 203*: **<High|Moderate|Low> Confidence** (`LBC-01`).
  2. <Finding 2> — *ICD 203*: **<High|Moderate|Low> Confidence** (`LBC-02`).
  3. <Finding 3> — *ICD 203*: **<High|Moderate|Low> Confidence** (`LBC-03`).
- **Highest-Impact Unknown Unknown Surfaced**: <Single most consequential adjacent standard, coupling, or risk uncovered in Phase 2-3.>
- **Explicit Open Gaps / Remaining Uncertainty**: <What remains `STOP_BUDGET_CAPPED`, `CONTESTED`, or `UNVERIFIED / PAYWALLED`, if anything.>

---

## 2. Problem Framing & Surrounding Ecosystem Map

### 2.1 Decoded Goal & Premise Audit

- **Underlying Goal**: <What the user fundamentally needs to achieve.>
- **Assumed Mechanism Audited**: <Any tool, pattern, or assumption embedded in the initial prompt and whether evidence confirms or challenges it.>
- **Working Assumptions & Local Invariants**:
  - <Local architectural constraint or pinned version from Phase 0.>
  - <Scope boundary or `OPEN_ENDED` lock from Phase 1.>

### 2.2 Four-Axis Context Expansion Map

| Expansion Axis | Key Findings & Signals | Relevance to Local Codebase |
| :--- | :--- | :--- |
| **1. Foundational Standards & Specs** | <RFCs, specs, canonical schemas> | <How it binds to local modules/contracts> |
| **2. Adjacent Ecosystem Couplings** | <Tooling, storage, auth, config discovery, CLI/IDE hooks> | <Existing local seams and integration points> |
| **3. Competing Paradigms** | <Rival architectural patterns> | <Trade-offs against current repo conventions> |
| **4. Second-Order Trade-offs & Failure Modes** | <Upgrade drag, lock-in, CVEs, operational risks> | <Mitigations needed in this project> |

---

## 3. Verified Findings & Competing Approaches

### 3.1 Comparative / ACH Matrix

Score each verified criterion against candidate approaches (`++` strongly consistent, `+` consistent, `0` neutral, `-` inconsistent, `--` strongly disconfirming). Rank by **fewest `--` disconfirming items**.

| Criterion / Evidence (`LBC-*`) | Option A: `<Name>` | Option B: `<Name>` | Option C: `<Name>` |
| :--- | :---: | :---: | :---: |
| <Requirement 1 (`LBC-01`)> | `++` | `+` | `-` |
| <Local Codebase Fit (`LBC-02`)> | `+` | `++` | `--` |
| <Failure Mode / Migration Risk (`LBC-03`)> | `-` | `0` | `--` |
| **Disconfirming (`--`) Count** | **0** | **0** | **2** |

### 3.2 Deep Dive by Research Track

#### Track 1: <Standards / Conventions>
- <Verified synthesis with inline `LBC-*` references and local file mappings.>

#### Track 2: <Ecosystem Couplings & Local Codebase Mapping>
- <Concrete mapping of external conventions onto local files, modules, and dependencies.>

#### Track 3: <Competing Paradigms & Benchmarks>
- <Steelman comparison, noting any `CONTESTED` disagreements explicitly with both sides and conditions.>

---

## 4. Adversarial Counter-Evidence, Failure Modes & Limitations

- **Disconfirming Evidence & Migrations Away**: <Concrete, sourced cases where the recommended approach failed or teams migrated off it, with `LBC-*` IDs.>
- **Contested Claims (`CONTESTED`)**: <Where credible Tier 1-3 sources disagree and why.>
- **Failure Modes & Operational Hazards**:
  - <Hazard 1> — *Likelihood*: <Likely|Unlikely|...>, *Confidence*: <High|Moderate|Low>. Mitigation: <concrete control>.
- **Unverified / Open Gaps**: <Any claims quarantined after 2 verification repair rounds or left open under `STOP_BUDGET_CAPPED`.>

---

## 5. Load-Bearing Verification Ledger

Every load-bearing claim driving a decision, constraint, or `/plan` step must appear here.

| ID | Load-Bearing Claim | Source Tier | Primary Source (URL or Local Path) | Evidential Tag |
| :--- | :--- | :---: | :--- | :--- |
| `LBC-01` | <Exact scoped, version-anchored claim> | Tier 1 | `https://example.org/spec` | `VERIFIED` |
| `LBC-02` | <Exact local codebase fact> | Tier 0 | `src/config/loader.ts` | `VERIFIED` |
| `LBC-03` | <Contested benchmark or trade-off> | Tier 2 | `https://example.org/postmortem` | `CONTESTED` |

---

## 6. Recommended Next Actions & Implementation /plan Handoff

### 6.1 Concrete Implementation Blueprint (Codebase-Grounded)

1. **Step 1 — <Module / Seam>**: <Exact files to create/modify, schema or interface contract, and local convention to follow.>
2. **Step 2 — <Core Implementation>**: <Key integration logic, dependency choices, and backwards-compatibility guardrails.>
3. **Step 3 — <Verification & Rollout>**: <Tests, validation commands, and migration/rollback checks.>

### 6.2 Ready-to-Run Next Command

- Recommended next workflow: `<e.g., /plan using this report as architectural ground truth, or /swarm / /teamwork for parallel implementation>`.

---

## 7. Deduplicated Source Registry

All secondary/syndicated citations collapsed to unique primary origins.

| Ref | Tier | Date / Version | Title & Primary Origin |
| :---: | :---: | :--- | :--- |
| `[S1]` | Tier 0 | Local repo | `<file path or manifest>` |
| `[S2]` | Tier 1 | `YYYY-MM-DD` / `vX.Y` | `<Title> — https://...` |
| `[S3]` | Tier 2 | `YYYY-MM-DD` / `vX.Y` | `<Title> — https://...` |
