import Fastify from 'fastify';
import { z } from 'zod';
import { steps } from './domain.js';
import { VolteOrchestrator } from './orchestrator.js';

const inputSchema = z.object({
  subscriberRef: z.string().min(3).max(80).regex(/^[a-zA-Z0-9_-]+$/),
  voiceAddress: z.string().min(8).max(160).endsWith('.example.test'),
  failAt: z.enum(steps).optional(),
  failCompensationAt: z.enum(steps).optional(),
});

export function buildApp() {
  const app = Fastify({ logger: process.env.NODE_ENV !== 'test' });
  const orchestrator = new VolteOrchestrator();
  app.get('/health', async () => ({ status: 'ok' }));
  app.post('/v1/activations', async (request, reply) => {
    const key = request.headers['idempotency-key'];
    if (typeof key !== 'string' || key.length < 8) return reply.code(400).send({ error: 'Valid idempotency-key required' });
    const parsed = inputSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid activation', details: parsed.error.issues });
    const result = await orchestrator.activate(parsed.data, key);
    reply.header('x-idempotent-replay', String(result.replayed));
    return reply.code(result.replayed ? 200 : 202).send(result.workflow);
  });
  app.get('/v1/activations', async () => orchestrator.list());
  app.get('/v1/activations/:id', async (request, reply) => orchestrator.find((request.params as { id: string }).id) ?? reply.code(404).send({ error: 'Not found' }));
  return app;
}
