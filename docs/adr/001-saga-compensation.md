# ADR 001: Orchestrated saga with compensating actions

- Status: accepted
- Date: 2026-08-17

## Decision

Activation is modeled as an ordered saga: subscriber profile, IMS registration and routing directory. Each successful step is journaled. If a later step fails, completed steps are compensated in reverse order.

The API returns the terminal workflow and its journal rather than hiding partial work behind a generic error.

## Consequences

- Partial failure is observable and testable.
- Compensation is explicit, but cannot provide database-style atomicity across providers.
- Idempotency is required at both workflow and adapter boundaries.
