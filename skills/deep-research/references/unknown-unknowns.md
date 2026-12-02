# Unknown-Unknowns & Ecosystem Expansion Guide

## Contents

1. [Purpose](#1-purpose)
2. [Co-STORM 4-Axis Context Expansion Map](#2-co-storm-4-axis-context-expansion-map)
3. [Mining Unused Snippet Signals](#3-mining-unused-snippet-signals)
4. [Bottom-Up Pruning Rules](#4-bottom-up-pruning-rules)
5. [Bridging Local Codebase Architecture to External Conventions](#5-bridging-local-codebase-architecture-to-external-conventions)
6. [Pre-Committed Balanced Query Matrix](#6-pre-committed-balanced-query-matrix)

---

## 1. Purpose

Users rarely know every adjacent standard, coupling, or failure mode surrounding an open-ended architectural question. Phase 2 systematically surfaces **unknown unknowns** before dispatching deep explorers so Wave 1 does not suffer from tunnel vision around the user's initial vocabulary.

## 2. Co-STORM 4-Axis Context Expansion Map

After running 2-4 short, neutral scoping queries, map the problem space across four orthogonal axes. Every non-trivial investigation must populate all four axes in `.research_tmp/<slug>/research_plan.md`:

| Axis | Core Question | Typical Artifacts to Hunt |
| :--- | :--- | :--- |
| **1. Foundational Standards & Specs** | What formal specifications, RFCs, schemas, or reference models govern this domain? | W3C/IETF RFCs, OpenAPI/JSON Schema specs, official language/framework RFCs, security baselines (OWASP, NIST). |
| **2. Adjacent Ecosystem Couplings** | What neighboring tools, runtimes, storage layers, or UX conventions silently constrain this feature? | Config discovery paths, CLI/IDE hooks, state persistence, migration/versioning contracts, telemetry, auth boundaries. |
| **3. Competing Paradigms** | How do other mature ecosystems solve the same underlying goal using a fundamentally different architecture? | Declarative vs imperative models, plugin registries vs file-based discovery, compile-time vs runtime extension, centralized vs layered overrides. |
| **4. Second-Order Trade-offs & Failure Modes** | What breaks 6-18 months after adoption at scale, under upgrades, or under adversarial input? | Postmortems, deprecation notices, "why we moved away from X" analyses, CVE classes, performance cliffs, lock-in costs. |

## 3. Mining Unused Snippet Signals

During the Phase 2 breadth-first scan, search snippets frequently mention terms the user never asked about. Capture these **adjacent signals** explicitly instead of discarding them:

1. **Terminology drift**: Note when the industry uses a canonical name different from the user's phrasing (e.g., user says "customization feature" -> industry specs use "layered configuration", "extension points", "JSON Schema settings", "plugin manifests", or "feature flags").
2. **Recurring co-mentions**: When 2+ independent sources mention an unrequested dependency, migration hazard, or standard alongside the main topic, promote it to a candidate sub-question.
3. **Version-boundary clues**: Record release numbers where major APIs changed (e.g., v2 -> v3 config format breaks) so Wave 1 explorers anchor queries to the workspace's exact version.

## 4. Bottom-Up Pruning Rules

Breadth-first expansion can easily explode into an unfocused encyclopedia. Prune aggressively before Wave 1 dispatch:

- **Drop out-of-runtime branches**: Discard ecosystems, runtimes, or deployment models incompatible with Phase 0 local constraints unless they serve strictly as a conceptual reference pattern in Axis 3.
- **Drop unsupported hype**: Prune buzzword frameworks or unmaintained repos that lack primary documentation, active releases, or verifiable production adoption.
- **Merge overlapping sub-questions**: Collapse duplicate angles into 3-5 **mutually exclusive, collectively exhaustive (MECE)** tracks so parallel explorers do not burn quota fetching the same URLs.
- **Reserve 1 mandatory Adversarial Track**: Never prune away the disconfirming track; at least one track must specifically test failure modes, migrations away, and counter-evidence against the leading approach.

## 5. Bridging Local Codebase Architecture to External Conventions

When the task involves adapting external conventions to an existing project (such as designing a new feature or preparing a `/plan`), bind every expansion axis to concrete local anchors collected in Phase 0:

1. **Inventory existing extension seams**: Identify where the codebase already handles configuration, theming, plugins, DI/registries, routing, or persistence.
2. **Check local conventions first**: Match file naming, module boundaries, state management, schema validation libraries, and test harnesses already installed in the repo.
3. **Map External Pattern -> Local Seam**: For each candidate external convention, explicitly record:
   - What existing local module or abstraction it attaches to.
   - Whether it requires a new dependency or fits existing packages.
   - What backwards-compatibility or migration contract it must preserve.
   - Where it conflicts with existing repo rules (`AGENTS.md`, linters, architectural boundaries).

## 6. Pre-Committed Balanced Query Matrix

Write the query matrix into `.research_tmp/<slug>/research_plan.md` **before** Wave 1 starts. Pre-committing queries prevents mid-search confirmation bias:

- **Pro / Canonical queries**: Official docs, reference implementations, specification terms.
- **Comparative queries**: Neutral `"<Approach A> vs <Approach B> trade-offs architecture"` (avoid loaded prompts like `"why A is better"`).
- **Adversarial queries**: `"<Approach A> limitations"`, `"migrated away from <Approach A>"`, `"<Approach A> postmortem OR breaking changes OR CVE"`.
- **Codebase-fit queries**: `"<local framework> <pinned version> <convention> best practices"`.
