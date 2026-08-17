# ims-volte-integration

Experiment around a three-step VoLTE activation:

1. enable the subscriber voice profile;
2. register the subscriber in IMS;
3. publish the voice route.

Each completed step is journaled. If a later call fails, the orchestrator walks the completed steps in reverse order and calls their compensations.

## Try the saga

```bash
npm install
npm run dev
```

Successful activation:

```bash
curl -X POST http://localhost:3004/v1/activations \
  -H "content-type: application/json" \
  -H "idempotency-key: activation-001" \
  -d '{"subscriberRef":"subscriber-1001","voiceAddress":"voice-1001.example.test"}'
```

Fail the routing step and inspect the compensation journal:

```json
{
  "subscriberRef": "subscriber-1002",
  "voiceAddress": "voice-1002.example.test",
  "failAt": "ROUTING_DIRECTORY"
}
```

Expected order:

```text
SUBSCRIBER_PROFILE  EXECUTE     SUCCEEDED
IMS_REGISTRATION    EXECUTE     SUCCEEDED
ROUTING_DIRECTORY   EXECUTE     FAILED
IMS_REGISTRATION    COMPENSATE  SUCCEEDED
SUBSCRIBER_PROFILE  COMPENSATE  SUCCEEDED
```

## Development

```bash
npm test
npm run typecheck
npm run build
```

## Notes

- Compensation is not a distributed transaction. A compensation can fail and the workflow exposes `COMPENSATION_FAILED` for operator action.
- Adapters are deterministic fakes; they do not implement a vendor protocol.
- Workflow state is in memory and idempotency is local to one process.
- Deactivation and reconciliation workers are not implemented yet.

The reason for choosing an orchestrated saga is in [ADR 001](docs/adr/001-saga-compensation.md).
