# Reliability, Security, Performance, Data Integrity, and Verification Audit Reference

## Table of Contents
- [1. Error Taxonomy, OWASP A10:2025, and Resilience Physics](#1-error-taxonomy-owasp-a102025-and-resilience-physics)
- [2. Universal Production Edge-Case Hazards](#2-universal-production-edge-case-hazards)
- [3. Performance Pathologies, Slowdown Diagnosis, and Observability](#3-performance-pathologies-slowdown-diagnosis-and-observability)
- [4. Trustworthy State, Storage Fit, and Zero-Downtime Evolution](#4-trustworthy-state-storage-fit-and-zero-downtime-evolution)
- [5. OWASP Top 10:2025 & ASVS 5.0 Baseline Controls](#5-owasp-top-102025--asvs-50-baseline-controls)
- [6. Mechanical Fitness Functions and Verification Rigor](#6-mechanical-fitness-functions-and-verification-rigor)

---

## 1. Error Taxonomy, OWASP A10:2025, and Resilience Physics

- **Operational vs. Programmer Errors**: Operational errors (timeouts, DNS, 503, invalid external input, `ENOENT`, DB constraints) must be modeled as explicit typed values/results (never bare thrown strings) and mapped cleanly at transport boundaries. Programmer errors (null derefs, out-of-bounds, impossible enum states, corrupted invariants) must fail fast with diagnostics rather than being caught and swallowed inside shared-memory runtimes (Node.js, Python, JVM, Go, Rust). On actor VMs (BEAM), verify bounded supervision trees (`{MaxRestarts, PeriodSeconds}`).
- **OWASP A10:2025 (Mishandling of Exceptional Conditions)**:
  1. **Fail closed (CWE-636)**: Auth, authorization, or policy exceptions/timeouts/missing params must deny access.
  2. **Zero internal leaks (CWE-209)**: Return generic structured errors + correlation ID to callers; scrub secrets, tokens, and excessive PII from server logs.
  3. **Cleanup & rollback**: Release handles/locks and roll back partial mutations on every failure path.
  4. **Validate internal config as untrusted**: Enforce schema/bounds checks on feature flags and internal config updates (CrowdStrike lesson).
- **Resilience Backfire Audit**:
  - **Timeouts**: Flag any outbound HTTP, RPC, lock, or DB call lacking an explicit deadline propagated down the call tree (`context` / `AbortSignal`).
  - **Retries**: Flag retries on non-idempotent mutations (require persisted `Idempotency-Key` in ACID store), missing exponential backoff + random jitter (including initial cron/startup bursts), stacked retries across tiers ($4^3 = 64\times$ amplification), or missing per-client retry budgets (Google SRE 10% cap / adaptive token bucket).
  - **Autoscaling & Isolation**: Flag autoscaling blind to actual bottlenecks (e.g., mesh sidecar concurrency ceilings) or shared auth paths sharing fate with noisy workloads.
  - **Fallbacks**: Flag unexercised fallback logic (e.g., cache failure falling back to direct DB queries and locking up the DB). Prefer hardened primary paths, static stability (multi-AZ headroom, pre-pushed local credentials), or active failover.
  - **Health Checks & Circuit Breakers**: Separate shallow liveness probes (local responsiveness) from readiness probes. Flag unguarded shared-DB queries inside health checks that auto-evict fleets. Require cached dependency readiness checks, removal caps, hysteresis (`consecutive_up > consecutive_down`, e.g., 3/2), and non-thrashing circuit breakers (`minimumNumberOfCalls >= 5`, `halfOpen >= 2`).

---

## 2. Universal Production Edge-Case Hazards

| Hazard Class | Failure Pattern to Flag | Expected Engineering Habit |
| :--- | :--- | :--- |
| **Clocks & Timezones** | Wall-clock (`time.Now()`, `Date.now()`) used for durations/timeouts; future human events stored only as UTC; inclusive `[start, end]` overlap bugs. | Monotonic clocks for durations (guard `<= 0`); UTC for past instants; `(local_datetime, IANA_zone_id, derived_utc, tzdb_version)` for future scheduled events; half-open `[start, end)` queries. |
| **Unicode & Locale Case** | `.length`/`.slice()` on UTF-16 user strings (splits emoji/surrogates); unnormalized comparisons; locale-sensitive `.toLowerCase()` on identifiers (Turkish `I` bug). | Grapheme cluster segmentation (`Intl.Segmenter` / UAX #29); NFC normalization at boundaries and after concat (never NFKC passwords); Unicode case folding or ordinal comparison for machine IDs. |
| **Money & Floats** | Binary IEEE 754 floats for currency; bare JSON numbers for money; hardcoded 2 decimal places (breaks JPY/KWD). | Integer minor units keyed to ISO 4217 or fixed-point `Decimal`; string money in JSON (`"1.50"`); explicit rounding mode (`HALF_EVEN` / tax-mandated `HALF_UP`); handle `NaN`/`Infinity` in scientific floats. |
| **Regex (ReDoS)** | Overlapping greedy wildcards (`.*(?:.*=.*)`) in backtracking engines on untrusted input without length/CPU bounds. | Guaranteed linear-time regex engines (RE2, Rust `regex`), input length caps, CI adversarial profiling, staged rollouts. |
| **Event Loop, Locks & TOCTOU** | Sync file/network I/O or CPU loops on single-threaded event loops; OS locks held across `await`; inconsistent lock order; check-then-act outside atomic scope (CWE-367). | Offload CPU/sync work to worker pools; structured concurrency (`TaskGroup`, `errgroup`, `JoinSet`); global lock order; never call unknown callbacks under lock; atomic DB constraints/`UPSERT`. |
| **Local File Durability** | In-place file overwrites or `write()+close()` assuming disk durability without `fsync`. | Write temp file in same directory -> `fsync(tmp_fd)` (`F_FULLFSYNC` on macOS) -> `renameat` -> `fsync(dir_fd)`; never retry failed `fsync`; use SQLite WAL for multi-file/multi-writer state. |

---

## 3. Performance Pathologies, Slowdown Diagnosis, and Observability

- **Five Primary Slowdown Pathologies**:
  1. **N+1 Queries & Request Waterfalls**: Per-row DB/RPC calls inside loops; require eager loading (`selectinload`, `prefetch_related`), batched `IN`, or DataLoader, plus query-count assertions across small vs. large pages.
  2. **Tail Latency Amplification**: High parallel fan-out magnifies leaf p99 ($1 - 0.99^{100} \approx 63.4\%$ slow responses); check fan-out caps, headroom below queueing knee, and idempotent hedged/tied reads.
  3. **Off-CPU Blocking & Lock Contention**: Pool starvation, futex waits, sync I/O on event loops; diagnose via off-CPU flame graphs + USE saturation.
  4. **GC & Memory Retention**: Giant long-lived object graphs in GC heaps causing stop-the-world/scan spikes.
  5. **Naive Caching**: Overwriting cache keys on DB write instead of deleting (stale-set races); missing single-flight/lease stampede protection + TTL jitter; rehashing dead cache nodes onto survivors instead of gutter pools; unprotected celebrity hot keys.
- **Measurement Traps**: Never average percentiles across hosts/windows; never trust closed-loop load generators (`ab`, default `wrk`/`hey`/`Locust`) due to Coordinated Omission—require open-loop constant-arrival-rate tools (`wrk2`, `vegeta`, `k6`). Apply USE (infra) -> RED / Four Golden Signals (separating success vs. error latency) -> on-CPU & off-CPU flame graphs.
- **Data-Oriented Design**: Keep AoS default for CRUD/APIs; consider SoA/AoSoA and false-sharing padding only on compute/memory-bandwidth hot paths confirmed by hardware counters (`perf stat -e cache-misses`).
- **Proportional Observability**: Tier 0–1: structured stderr + exit codes. Tier 2–3: Stripe-style Canonical Log Lines (one wide structured event per request with verb/path/status, actor/tenant, quota, duration, DB count/time, error code). Tier 3–4: async correlation IDs + Google SRE Multi-Window, Multi-Burn-Rate SLO alerts (e.g., 14.4x over 1h/5m or 6x over 6h/30m for 99.9% 30-day SLO).

---

## 4. Trustworthy State, Storage Fit, and Zero-Downtime Evolution

- **In-Memory Invariants**: Verify **Parse, Don't Validate** (boundary schema parsers like Zod, `serde`, `kotlinx.serialization` producing typed domain values), **Make Illegal States Unrepresentable** (discriminated unions instead of mutually exclusive booleans), and **reserve-first** mutation before infallible commit.
- **SQLite vs. PostgreSQL**: SQLite WAL excels for single-node/local apps (<1 TB, <~200 burst writes/s) ONLY when all 4 pragmas are set per connection (`journal_mode=WAL`, `synchronous=NORMAL`, `foreign_keys=ON`, `busy_timeout=5000`) plus continuous WAL backup (e.g., Litestream) and never over NFS. Flag SQLite when multiple app hosts write concurrently, burst writes hit `SQLITE_BUSY`, dataset nears 1 TB, or RLS/JSONB/replication is needed. Client devices (IndexedDB) need explicit integer schema versioning (`onupgradeneeded`, `onversionchange`) or schema-definition hashing.
- **Transaction Isolation & Concurrency Ladder**: Flag code relying blindly on PostgreSQL Read Committed without checking affected row counts (`EvalPlanQual` silent skips) or Repeatable Read assuming Write Skew is blocked. Audit against the 4-rung defense ladder: (1) atomic SQL arithmetic + `CHECK`/`UNIQUE`; (2) optimistic locking (`WHERE id=$1 AND version=$2` checking 1 row affected); (3) `SELECT ... FOR UPDATE` (never held across external HTTP/LLM calls); (4) `SERIALIZABLE` with retry loop for multi-row/predicate invariants.
- **Ledgers & Dual Writes**: Flag mutable balance columns for financial/credit value (require append-only double-entry transfers + reversing entries + external PII mapping for GDPR). Flag DB commit + broker publish inside one handler (dual-write bug; require Transactional Outbox + idempotent consumer `event_id` table + lag alerting).
- **Zero-Downtime Schema & Wire Contracts**: Breaking DB changes require Expand-Migrate-Contract. On PostgreSQL, flag DDL missing `SET lock_timeout = '2s'` + retry, non-concurrent `CREATE INDEX`, or blocking `SET NOT NULL` (require `CHECK (col IS NOT NULL) NOT VALID` -> `VALIDATE CONSTRAINT` -> `SET NOT NULL`). Public APIs: explicit versioning + retirement policy. Protobuf: reserved deleted field tags, optional/defaulted additions, schema-registry compatibility, and guard against the ProtoJSON unknown-field drop trap while stripping unknown fields at untrusted external gateways. Reject Postel's Law at trust boundaries (IETF RFC 9413).

---

## 5. OWASP Top 10:2025 & ASVS 5.0 Baseline Controls

| Security Domain | Mandatory Baseline Controls (All Tiers Handling Untrusted Input) | Expected Automated Sensors |
| :--- | :--- | :--- |
| **Injection & Output Encoding (A05/V1)** | Parameterized SQL/NoSQL/LDAP; argument-array OS exec (never shell interpolation); context-aware HTML/JS encoding; no untrusted dynamic templates; canonicalize once before validation. | Semgrep SAST, type-safe SQL builders. |
| **Access Control & Ownership (A01/V4,V8)** | Deny-by-default server-side authz; verify record ownership + tenant scope on every read/write (anti-IDOR); resolve typed `ActorScope` once at boundary; rate-limit endpoints. | Access-control integration tests, Semgrep. |
| **Auth & Tokens (A07/V2,V6,V9,V10)** | Argon2/bcrypt (>=12 chars, no silent truncation); anti-automation; pin JWT `alg` in code (reject `alg=none`); verify `exp`/`aud`; short-lived JWT + refresh rotation; PKCE; session timeouts. | Semgrep, auth boundary integration tests. |
| **Crypto & Secrets (A04/V6,V12,V14)** | TLS 1.2+ with HSTS (>=1y); AEAD (`AES-256-GCM`, never ECB/MD5/SHA-1/DES) with unique nonces + CSPRNG; zero hardcoded secrets (federated short-lived creds). | GitLeaks / TruffleHog pre-commit, Semgrep. |
| **Hardening, SSRF & Uploads (A02/V1,V3,V14)** | Strict outbound URL protocol/domain/port allowlists (SSRF); upload path/type traversal guards; CSP/security headers; disable debug/stack traces/dir listing in prod. | Trivy / Checkov IaC scans, DAST. |
| **Supply Chain & Exceptions (A03,A10/V7,V14,V15)** | Committed lockfiles (`--frozen-lockfile`), SBOM/vuln scans, registry verification for dependencies, fail-closed security exception paths, branch protection. | Trivy / Grype / Dependency-Track, lockfile CI gates. |

---

## 6. Mechanical Fitness Functions and Verification Rigor

- **Ecosystem Fitness Tools**:
  - Java/Kotlin: `ArchUnit` (1.3+, `FreezingArchRule`) / `Spring Modulith`
  - C#/.NET: `ArchUnitNET` / `NetArchTest`
  - TypeScript/JS: `dependency-cruiser` (include an unmapped-folder rule preventing bypass directories) / Nx module boundaries
  - Python: `import-linter` (`.importlinter` unidirectional layer contracts) / `pytestarch`
  - Go: `go-arch-lint` / `arch-go`
  - Ruby/Rails: `Packwerk` (v3+) + isolated CI package boot suites
  - Best practices: run locally in default lint/test commands (not CI-only), include agent-readable remediation text in violation messages, validate rules two-sidedly, and avoid rigid naive file-length caps that trigger prop-drilling smells.
- **Verification Rigor Ladder**:
  1. **All Tiers**: Behavioral tests at deep module boundaries asserting observable outputs and failure paths (flag brittle mock-heavy internal mirrors).
  2. **Tiers 1–4 (parsers, serializers, math, state machines)**: Property-based testing (`Hypothesis`, `fast-check`, `jqwik`, `QuickCheck`, `FsCheck`) for round-trips, idempotence, and conservation invariants.
  3. **Tiers 2–4 (AI-heavy test authoring)**: Incremental mutation testing (`Stryker`, `PIT`) on touched critical modules to expose assertion-free "100% coverage" test theater.
  4. **Tiers 3–4 (storage engines, consensus, ledgers)**: Formal/exhaustive fuzzing or Deterministic Simulation Testing (DST) only when designed from day one.
