# IMS & VoLTE Integration

A provider-neutral orchestration service for activating voice over LTE across multiple downstream systems while keeping partial failures recoverable.

## Activation saga

```mermaid
sequenceDiagram
  participant API
  participant Profile as Subscriber Profile
  participant IMS
  participant Route as Routing Directory
  API->>Profile: enable LTE voice profile
  Profile-->>API: completed
  API->>IMS: register subscriber
  IMS-->>API: completed
  API->>Route: publish voice route
  alt route succeeds
    Route-->>API: activation completed
  else route fails
    API->>IMS: remove registration
    API->>Profile: restore previous profile
  end
```

## Capabilities

- Idempotent activation requests
- Step-level execution journal
- Saga compensation in reverse order
- Synthetic failure injection for each downstream boundary
- Correlation IDs and actionable terminal state
- Deactivation using the reverse dependency order
- No provider-specific payload leaks into the public API

## Run

```bash
npm install
npm run dev
```

```bash
curl -X POST http://localhost:3004/v1/activations \
  -H "content-type: application/json" \
  -H "idempotency-key: activation-demo-001" \
  -d '{"subscriberRef":"subscriber-demo-1001","voiceAddress":"voice-demo-1001.example.test"}'
```

To observe compensation, add `"failAt":"ROUTING_DIRECTORY"` to the body.

## Why it matters

VoLTE is not a single downstream call. Subscriber profile, IMS registration and voice routing can succeed independently. The orchestration model makes those boundaries visible and restores previous state when the workflow cannot complete.

See [ADR 001](docs/adr/001-saga-compensation.md).
