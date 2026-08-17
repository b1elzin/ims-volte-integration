import { afterEach, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app.js';
const apps: ReturnType<typeof buildApp>[] = [];
afterEach(async () => Promise.all(apps.splice(0).map((app) => app.close())));
describe('activation API', () => {
  it('exposes a compensated terminal workflow', async () => {
    const app = buildApp(); apps.push(app);
    const response = await app.inject({ method: 'POST', url: '/v1/activations', headers: { 'idempotency-key': 'api-activation-001' }, payload: {
      subscriberRef: 'subscriber-demo-4004', voiceAddress: 'voice-4004.example.test', failAt: 'IMS_REGISTRATION',
    }});
    expect(response.statusCode).toBe(202);
    expect(response.json()).toEqual(expect.objectContaining({ status: 'COMPENSATED', failedAt: 'IMS_REGISTRATION' }));
  });
});
