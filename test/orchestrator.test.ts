import { describe, expect, it } from 'vitest';
import { VolteOrchestrator } from '../src/orchestrator.js';

describe('VoLTE activation saga', () => {
  it('completes all integration steps', async () => {
    const orchestrator = new VolteOrchestrator();
    const { workflow } = await orchestrator.activate({ subscriberRef: 'subscriber-demo-1001', voiceAddress: 'voice-1001.example.test' }, 'activation-key-001');
    expect(workflow.status).toBe('SUCCEEDED');
    expect(workflow.journal.map((entry) => entry.step)).toEqual(['SUBSCRIBER_PROFILE', 'IMS_REGISTRATION', 'ROUTING_DIRECTORY']);
  });

  it('compensates completed steps in reverse order', async () => {
    const orchestrator = new VolteOrchestrator();
    const { workflow } = await orchestrator.activate({
      subscriberRef: 'subscriber-demo-2002', voiceAddress: 'voice-2002.example.test', failAt: 'ROUTING_DIRECTORY',
    }, 'activation-key-002');
    expect(workflow.status).toBe('COMPENSATED');
    expect(workflow.journal.filter((entry) => entry.action === 'COMPENSATE').map((entry) => entry.step))
      .toEqual(['IMS_REGISTRATION', 'SUBSCRIBER_PROFILE']);
  });

  it('does not execute duplicate activation requests', async () => {
    const orchestrator = new VolteOrchestrator();
    const first = await orchestrator.activate({ subscriberRef: 'subscriber-demo-3003', voiceAddress: 'voice-3003.example.test' }, 'activation-key-003');
    const replay = await orchestrator.activate({ subscriberRef: 'subscriber-demo-3003', voiceAddress: 'voice-3003.example.test' }, 'activation-key-003');
    expect(replay.replayed).toBe(true);
    expect(replay.workflow.id).toBe(first.workflow.id);
  });
});
