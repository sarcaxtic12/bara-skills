# Architecture Overview

<!-- Keep this file ~60-80 lines. Revisit quarterly. Reference symbol/module names rather than line numbers to avoid doc rot. -->

## Problem & Complexity Tier

- **Purpose**: <2-3 sentences stating what the system does and who it serves.>
- **Complexity Tier**: <Tier 0 Utility | Tier 1 Local App | Tier 2 Cohesive Monolith | Tier 3 Modular Monolith | Tier 4 Distributed Platform>
- **Primary Datastore & Runtime**: <e.g., PostgreSQL 16 + Go 1.24 single binary; optional cache>

## Bird's-Eye Codemap

Use editor symbol search to locate named modules and types (no direct file line links).

- `cmd/` or `src/app/`: Composition root, CLI/HTTP server startup, graceful shutdown, dependency wiring.
- `src/domain/<name>/`: Pure business logic, domain types, state machines (`OrderState`, `LedgerTransfer`). Zero framework or I/O imports.
- `src/adapters/http/`: Boundary schema parsing, auth middleware, DTO mapping, error-to-status translation.
- `src/adapters/storage/`: SQL queries, ACID transactions, transactional outbox writer, schema migrations.
- `src/shared/`: Strictly pure cross-cutting primitives (clock interface, typed operational errors).

## Architectural Invariants (Absences & Hard Boundaries)

1. `src/domain/` MUST NOT import HTTP frameworks, SQL/ORM drivers, filesystem clients, or ambient system clocks.
2. Every database table has exactly one owning module; cross-module interaction uses public entrypoints, read projections, or outbox events only.
3. All untrusted external inputs are parsed into validated domain types at `src/adapters/` before entering domain functions.
4. `src/adapters/storage/` MUST NOT import `src/adapters/http/`.
5. Every outbound network, RPC, lock, and DB call carries an explicit timeout/deadline. (Enforced mechanically via `<import-linter | dependency-cruiser | ArchUnit | ArchUnitNET | go-arch-lint | Packwerk>`.)

## Cross-Cutting Concerns

- **Auth & Tenant Isolation**: Resolved once at transport middleware; passed as typed `ActorScope`. Fail closed on error.
- **Error Handling**: Operational errors returned as typed values; programmer invariant violations fail fast. Never expose internal stack traces to callers.
- **Observability**: One canonical structured log line per request (`CanonicalLogMiddleware`). Zero secrets or unnecessary PII in logs.
- **Decision History**: Immutable 1-page ADRs live in `docs/adr/NNN-*.md`.
