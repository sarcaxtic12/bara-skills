# ADR NNN: <Short Imperative Title>

- **Date**: YYYY-MM-DD
- **Status**: Proposed | Accepted | Superseded by ADR MMM
- **Related Audit Findings**: `ARCH-NN` (omit if not from an audit)

## Context

<Describe the concrete operational, scaling, reliability, security, or team-coordination pressure forcing this decision. Cite measured evidence rather than speculation.>

## Decision

<State the architectural choice clearly in active voice, including the exact boundary, invariant, or pattern adopted and how it is enforced mechanically (e.g., fitness function, schema constraint, CI gate).>

## Alternatives Considered

1. **<Alternative A>**: <Why rejected—concrete cost, complexity tier mismatch, or operational risk.>
2. **<Alternative B>**: <Why rejected.>
3. **Do Nothing**: <Why the status quo is unacceptable.>

## Negative Consequences

<Be honest about trade-offs: coarser scaling, migration effort, operational constraints, or maintenance costs accepted by this decision.>

## Revisit Triggers

<Name concrete, measurable signals that should trigger reconsidering this decision (for example, team exceeds 10 developers, SQLite write bursts hit SQLITE_BUSY above 200 writes/s, or compliance mandates process isolation).>
