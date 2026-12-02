# Complexity Tiers, Boundaries, and Flow Architecture

## Table of Contents
- [1. Five-Tier Complexity Scaling Model](#1-five-tier-complexity-scaling-model)
- [2. Mental Models for Fighting Accidental Complexity](#2-mental-models-for-fighting-accidental-complexity)
- [3. Functional Core, Imperative Shell, and Inter-Module Channels](#3-functional-core-imperative-shell-and-inter-module-channels)
- [4. Paradigm-Specific State Ownership and Flow Discipline](#4-paradigm-specific-state-ownership-and-flow-discipline)
- [5. Synchronous vs. Asynchronous Flows and Backpressure](#5-synchronous-vs-asynchronous-flows-and-backpressure)

---

## 1. Five-Tier Complexity Scaling Model

Classify every audited repository into one tier before evaluating gaps. Treat both missing required elements and premature Anti-Slop Exclusions as architectural findings.

| Complexity Tier | Examples & Scale Profile | Required Architectural Elements | Deliberately Omit (Anti-Slop Exclusions) | Promotion Signals to Next Tier |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 0: Single-Purpose Utility** | CLI, converter, cron job, build script; 1 dev; ephemeral process; zero or single-file I/O. | Flat file or 2–4 pure modules; explicit argument parsing; strict exit codes; fast unit tests; explicit input/loop bounds. | DI containers, abstract factories, repository interfaces, ORMs, external logging frameworks, async runtimes when sync suffices. | Structured persisted state, interactive UI lifecycle, or concurrent requests. |
| **Tier 1: Local / Single-Node App** | Desktop/mobile app, internal tool, single-tenant SaaS; 1–3 devs; single writer host; <1 TB local data. | Pure domain core separated from UI/storage; SQLite in WAL mode (4 production pragmas) or atomic `temp+fsync+rename` files; explicit integer schema migrations; error boundaries. | External DB daemons, Redis/Memcached clusters, message brokers, Kubernetes, distributed tracing, CRDT sync engines (unless true offline collaboration is core). | Multiple app hosts writing concurrently, bursty writes hitting `SQLITE_BUSY` (~200 writes/s), or multi-tenant DB row-level security. |
| **Tier 2: Cohesive Monolith** | Standard web app, multi-user SaaS, B2B API; 2–10 devs (1 team); single deployable artifact; shared PostgreSQL. | Functional core + thin transport/repo shell; boundary schema parsing; ACID transactions; canonical structured log lines; bounded DB pool + timeouts; CI test/lint gate. | Microservices, Kafka, service mesh, CQRS/event sourcing, Packwerk/multi-package ceremony, custom API gateways. | Team exceeds ~10 devs blocking deploys, cross-domain edits break unrelated tests, or onboarding takes weeks. |
| **Tier 3: Modular Monolith** | Large SaaS core, commerce platform (Shopify/37signals scale); 10–1,000+ devs; multiple stream-aligned teams. | Explicit domain modules with narrow entrypoints; CI-enforced dependency rules (`ArchUnit`, `dependency-cruiser`, `import-linter`); single owner per DB table; transactional outbox; feature flags; targeted read replicas/caches. | Splitting across network hops without a named scaling/isolation trigger; polyglot sprawl (>2 backend languages). | Divergent hardware profiles (GPU vs CPU), mandatory compliance/fault isolation (PCI/HIPAA), deploy contention despite modular CI, or runtime GC ceilings. |
| **Tier 4: Distributed / Hyperscale** | Global feeds, real-time ledgers, high-throughput streaming; multiple autonomous orgs; strict SLOs; multi-region/cell fleets. | Independent services with private datastores; schema registry + versioned contracts; idempotent APIs; retry budgets + adaptive concurrency limits + load shedding; cell/shuffle-sharding; distributed tracing + multi-window SLO burn alerts; simulation/fault testing for stateful cores. | Shared databases across services ("distributed monolith"), deep sync call chains without deadlines, untested fallback code, distributed 2PC/XA transactions. | Optimize *downward* by consolidating chatty services back into co-located units when network/serialization costs dominate (Prime Video / Service Weaver pattern). |

---

## 2. Mental Models for Fighting Accidental Complexity

- **Deep vs. Shallow Modules (Ousterhout)**: Complexity stems from dependencies and obscurity (causing change amplification and cognitive load). Flag shallow pass-through micro-files and wide export surfaces—especially common in AI-generated code. Prefer deep modules with narrow interfaces encapsulating logic and injecting I/O boundaries rather than fragmenting pure logic.
- **Simple vs. Easy (Hickey)**: Flag constructs chosen for initial convenience that braid together state, time, and control flow (shared mutable state, implicit ORM callbacks/magic, sprawling inheritance hierarchies).
- **Duplication vs. Wrong Abstraction (Metz)**: Flag rigid shared abstractions clogged with boolean flags/conditionals across distinct domain concepts; modest local duplication is safer until domain invariants stabilize.
- **Innovation Tokens (McKinley)**: Teams hold ~3 tokens for operationally novel tech. Flag non-differentiating novel databases, brokers, or frameworks where boring tech (PostgreSQL, SQLite, cron) fits.
- **Conway's Law & Team Topologies**: Network decomposition solves org deploy contention, divergent hardware scaling, or compliance isolation—never tangled code. At Tier 3, organize top-level domains by team ownership, subdivide internally by runtime execution (Shopify Packwerk lesson), protect the base layer, and avoid package proliferation (>400 packages recreates cognitive overload).
- **Surgical Rewrites & TigerStyle Spirit**: Flag wholesale rewrites where isolating one hot path suffices (Discord Read States pattern). Apply TigerStyle's spirit everywhere (explicit upper bounds on loops/queues, assertions, dependency discipline) while reserving literal static allocation / zero external deps for safety-critical stateful cores.

---

## 3. Functional Core, Imperative Shell, and Inter-Module Channels

- **Core Isolation**: Business rules, state machines, calculations, and invariants belong in a pure core importing zero web frameworks, SQL/ORM drivers, HTTP clients, filesystem APIs, or ambient system clocks. External input crosses an explicit boundary parser in the imperative shell before entering the core; the shell performs DB commits, RPCs, and transport error mapping.
- **Push `ifs` Up and `fors` Down**: Centralize branching policy, error orchestration, and mutable state ownership in coordinating parents; push pure computations and batch loops into leaf helpers that return values rather than mutating shared state.
- **Tier 3 Inter-Module Channels** (strict single-table ownership):
  1. **TELL (Async Events)**: Transactional outbox when the caller does not need an immediate answer.
  2. **SHARE (Local Read Projections)**: Replicated read table in the caller's schema when bounded staleness is acceptable.
  3. **Explicit Port / Shared Kernel**: Synchronous interface only when live consistency is unavoidable (shared kernel only when 3+ features need the identical synchronous check).

---

## 4. Paradigm-Specific State Ownership and Flow Discipline

| Paradigm | Primary Flow Model | State Ownership Rules | Critical Failure Mode to Flag | Proportionality Threshold |
| :--- | :--- | :--- | :--- | :--- |
| **Web / API Backend** | Request -> Boundary Parse -> Pure Domain -> Atomic DB Commit -> Response | DB is source of truth; stateless handlers; single owning module per table. | Business rules in controllers or ORM callbacks; unbatched N+1 loops. | Skip formal Hexagonal ports at Tiers 0–1; enforce explicit domain/repo boundaries at Tier 2+. |
| **Client State Architecture** | Unidirectional Data Flow (UDF/MVI): Intent -> Pure Reducer -> Immutable State -> View | Single immutable state model per screen; separate persistent State from one-shot Effects. | Blocking UI main thread (16 ms budget) with disk/DB locks; boolean-flag explosion (`isLoading && isSuccess`). | Lightweight local state/MVVM for simple screens; MVI/state machines for complex async lifecycles. |
| **Local-First / Offline Sync** | Local durable read/write -> background delta sync -> deterministic convergence | Local store (SQLite/IndexedDB) is primary read copy; server sequencer (`lastSyncId`) or CRDT peer. | Silent delta gaps on dropped WebSockets; losing in-flight mutations on close; unmigratable local schemas; unauthorized partial sync. | Stop at v0 REST–v2 durable mutation queue unless offline/instant-edit is core. Exclude for GB-scale per-user data, financial/scarce inventory, shifting row-level auth, or regulated no-device-storage domains. |
| **Batch / Data Pipelines** | Functional Data Engineering: pure deterministic tasks over immutable partitions | Append-only raw landing zone; atomic whole-partition overwrites (1 task -> 1 date/hour partition). | Blind appends double-counting on retries; hidden `now()` clocks or mutable dimension joins breaking backfills; publishing unaudited tables (require Write-Audit-Publish). | Rebuild nightly from immutable raw data early; move to incremental partitions only when compute/time forces it. |

---

## 5. Synchronous vs. Asynchronous Flows and Backpressure

- **Default to Synchronous**: Prefer sync request-response when the user waits for an answer, strong ACID consistency is required (payments, inventory, auth), or simple stack-trace debugging matters.
- **Proportional Async**: Start with PostgreSQL-backed queues or managed SQS/RabbitMQ for slow side effects (email, webhooks, media) or burst smoothing. Flag Apache Kafka unless sustained throughput genuinely needs multi-consumer fan-out, strict per-key ordering, and historical offset replay. Flag Event Sourcing and CQRS unless audit-log-as-source-of-truth or asymmetric high-contention read/write scaling is proven.
- **Orchestration vs. Choreography**: Prefer explicit orchestration for multi-step recovery workflows so the state machine lives in one readable place. Verify Sagas handle compensating transactions and visible intermediate states.
- **Little's Law & Flow Control**: $L = \lambda W$ (in-flight concurrency = arrival rate × latency). Flag any unbounded in-memory queue (delayed OOM crash + wasted CPU on abandoned requests). Require explicitly sized queues (e.g., 10–100 items so worst-case drain < client timeout) plus conscious **backpressure** (pull offsets, bounded channels, Reactive Streams credits) or **load shedding** (adaptive concurrency limits returning `429`/`503` prioritized by criticality). For 100x+ asymmetric fleets (data plane -> control plane), check for **inversion of scale** (smaller plane pulls/pushes at its own bounded pace).
