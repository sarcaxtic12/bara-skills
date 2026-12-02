# Non-Breaking Codebase Evolution, Zero-Downtime Migrations, and Fitness Functions

## Table of Contents
- [1. Eight-Step Non-Breaking Evolution Protocol](#1-eight-step-non-breaking-evolution-protocol)
- [2. Incremental Migration Pattern Selection Matrix](#2-incremental-migration-pattern-selection-matrix)
- [3. Shadow Traffic and Parallel Runs](#3-shadow-traffic-and-parallel-runs)
- [4. Zero-Downtime Schema, API, and Wire Evolution](#4-zero-downtime-schema-api-and-wire-evolution)
- [5. Mechanical Architecture Enforcement (Fitness Functions)](#5-mechanical-architecture-enforcement-fitness-functions)

---

## 1. Eight-Step Non-Breaking Evolution Protocol

Legacy code encodes undocumented edge-case fixes and production survival lessons. Ground-up rewrites forfeit accumulated resilience and block rollback when data or wire contracts diverge. Execute these eight steps incrementally so the main branch stays green and continuously deployable:

1. **Reconnaissance and Clean Baseline**: Inspect manifests, lockfiles, `ARCHITECTURE.md`, recent ADRs (`docs/adr/`), CI pipelines, and entrypoints. Run the full existing test suite to confirm a green baseline before changing a single line.
2. **Git Archaeology on Hotspots**: Before editing critical modules, run `git log -n 10 --oneline <file>` and `git blame` on non-obvious branches to uncover historical bug fixes (Chesterton's Fence) and co-changed files revealing implicit invariants.
3. **Characterization Tests (Michael Feathers)**: Where target code lacks tests, write coarse-grained black-box integration tests or minimal seam tests documenting what the code *currently does* (quirks included). Never mix structural refactoring with intentional behavior changes in the same commit.
4. **Mikado Method Sequencing**: When an attempted refactor triggers cascading compile or test failures, record the missing prerequisites as a dependency graph, revert immediately back to a green tree, and complete the leaf prerequisites one small verifiable slice at a time.
5. **Ratchet Structural Checks Before Mechanical Moves**: Baseline existing boundary violations into a freeze file and enable CI enforcement ("no new violations") *before* moving files mechanically in zero-logic-change slices, then burn down legacy violations incrementally.
6. **Incremental Replacement**: Select one migration pattern from Section 2 based on the target boundary. Avoid long-lived refactor branches.
7. **Shadow Traffic Validation (Optional for High-Risk Read Logic)**: Validate critical read-only replacements in parallel on live traffic before cutover (Section 3).
8. **Durable ADRs and Scaffolding Deletion**: Record costly-to-reverse decisions in immutable 1-page ADRs (`docs/adr/NNN-short-title.md`). Treat deleting expired feature flags, shadow harnesses, dual-write shims, and dead legacy implementations as the mandatory final acceptance criterion of every migration.

---

## 2. Incremental Migration Pattern Selection Matrix

Choose one pattern matching the boundary being evolved:

| Pattern | Target Boundary | Execution Sequence | Key Safeguard |
| :--- | :--- | :--- | :--- |
| **Strangler Fig** (default for external/service boundaries) | System, service, or HTTP route boundaries | Place proxy/router in front of legacy system -> migrate one vertical user slice at a time -> route traffic incrementally -> retire legacy once traffic hits zero | Move complete user-facing vertical slices, not horizontal layers; verify shared auth and session state across both sides |
| **Branch by Abstraction** (default for internal subsystems) | Shared internal subsystems (data layer, auth, ORM, HTTP client, domain seam) | Introduce narrow interface seam in main -> migrate callers to seam -> build new implementation behind flag -> cut over gradually -> delete old code and flag | Assign every migration flag an explicit expiry date; keep main green and shippable at every commit |
| **Expand-Migrate-Contract** (default for persisted state & wire contracts) | Shared persisted state (DB schemas, APIs, cookies, localStorage, events) | Expand to support old + new shapes -> dual-write and backfill in throttled batches -> switch readers behind flag -> stop old writes -> contract old shape last | Separate DDL migrations from code deploys; enforce lock timeouts and verify zero active readers before contraction |

---

## 3. Shadow Traffic and Parallel Runs

Use parallel shadow execution (GitHub Scientist pattern) strictly for high-risk **read-only** logic (pricing engines, permission evaluators, query planners):

- Execute old (control) and new (candidate) paths side by side on live requests.
- Return control's output unconditionally; catch and isolate every candidate exception so candidate faults never degrade user traffic.
- Log result and latency diffs across full business cycles (for example, month-end billing) until unexplained mismatches drop to zero.
- **Hard exclusion**: Never shadow raw mutating writes without completely isolated state and stubbed external integrations.

---

## 4. Zero-Downtime Schema, API, and Wire Evolution

Rolling deployments guarantee that old and new code execute simultaneously against shared datastores and message streams.

### PostgreSQL Migration Rules
1. Wrap every DDL statement in `SET lock_timeout = '2s'` with exponential backoff retries so an `ACCESS EXCLUSIVE` lock waiting behind a slow query never queues all application traffic.
2. Create indexes exclusively with `CREATE INDEX CONCURRENTLY` outside transaction blocks.
3. Enforce `NOT NULL` on PostgreSQL 12+ without a full-table exclusive scan:
   - Add `CHECK (col IS NOT NULL) NOT VALID`.
   - Run `VALIDATE CONSTRAINT` (acquires `SHARE UPDATE EXCLUSIVE`, allowing reads/writes).
   - Run `SET NOT NULL` once validated.
4. For MySQL heavy table rewrites, use online schema tools (`gh-ost` or `pt-online-schema-change`) while preserving Expand-Migrate-Contract application stages.

### SQLite Local & Client Storage Rules
- Configure production SQLite connections with all four pragmas:
  `PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;` paired with continuous WAL backup (such as Litestream).
- Promote to PostgreSQL once hitting hard boundaries: multiple concurrent writer hosts (never SQLite over NFS), burst writes hitting `SQLITE_BUSY` (~200 writes/sec ceiling), datasets approaching ~1 TB, or multi-tenant Row-Level Security / JSONB / logical replication needs.
- On client devices (IndexedDB), use explicit integer schema versioning (`onupgradeneeded` + `onversionchange` lock-release handlers) or schema-definition hashing.

### External APIs & Internal Wire Contracts
- **Public APIs**: Use Stripe-style date-based versioning (pin accounts to initial version date, allow per-request version override headers for testing, isolate diffs inside modular version transforms, and publish retirement policies).
- **Protobuf & Event Streams**: Field tag numbers—never source names—define binary identity. Never reuse or alter deleted field tags (declare them `reserved`), add only optional/defaulted fields, and enforce schema-registry compatibility (`BACKWARD`: upgrade consumers first; `FORWARD`: upgrade producers first; `FULL_TRANSITIVE`: independent rollouts).
- **ProtoJSON Boundary Trap**: Binary Proto3 preserves unknown fields across intermediate hops, whereas converting through JSON or reconstructing messages field-by-field drops them silently; conversely, strip unknown fields explicitly at untrusted external API gateways.
- **Reject Postel's Law at Trust Boundaries (IETF RFC 9413)**: Enforce strict boundary parsing schemas rather than permissive parsing, which ossifies bugs and enables request-smuggling or injection exploits.

---

## 5. Mechanical Architecture Enforcement (Fitness Functions)

Coding agents do not inherit tacit conventions yet self-correct immediately upon deterministic tool failures. Select one default boundary tool for the repository's ecosystem:

| Ecosystem | Default Mechanical Tool | Enforcement Mechanism | Practical Ratcheting Tip |
| :--- | :--- | :--- | :--- |
| **Java / Kotlin** | `ArchUnit` (1.3+) (escape hatch: `Spring Modulith` for Spring apps) | Fluent JUnit tests asserting layer/package access rules | Wrap legacy violations in `FreezingArchRule` to ratchet downward without halting delivery |
| **C# / .NET** | `ArchUnitNET` (escape hatch: `NetArchTest`) | xUnit/NUnit assertions over compiled assemblies | Assert zero web-framework or ORM references inside domain assemblies |
| **TypeScript / JS** | `dependency-cruiser` (escape hatch: Nx module boundaries in Nx monorepos) | Declarative forbidden-import rules | Add an **unmapped-folder rule** rejecting files created outside declared top-level layers so agents cannot invent bypass directories |
| **Python** | `import-linter` (escape hatch: `pytestarch`) | Declarative `.importlinter` layer and forbidden contracts | Enforce unidirectional layering (`api -> service -> domain`, forbidding `domain -> infra`) |
| **Go** | `go-arch-lint` (escape hatch: `arch-go`) | Component dependency matrix in `.go-arch-lint.yml` | Pair component dependency rules with Go's `internal/` package visibility |
| **Ruby / Rails** | `Packwerk` (v3+) (escape hatch: Rails Engines) | Package dependency graph + isolated CI boot suites | Protect the base layer (Platform Essentials) and verify isolation by booting/testing packages standalone in CI |

### Three Rules for Effective Fitness Functions
1. **Run locally inside the normal test/lint command**: Do not wait solely for post-PR CI; agents need fast feedback inside the edit loop.
2. **Embed agent-readable remediation instructions in failure messages**: State both the violation and the exact fix (for example, `"Layer violation: ui/checkout.py imports db/queries.py; route through services/checkout.py instead"`).
3. **Validate custom guardrails two-sidedly**: Confirm each new rule blocks a forbidden pattern *and* permits valid code so over-tightened checks do not force awkward workarounds (such as prop drilling induced by naive line-count caps).
