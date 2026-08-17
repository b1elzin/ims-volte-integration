import { randomUUID } from 'node:crypto';
import { DemoVoiceAdapter, type VoiceAdapter } from './adapters.js';
import { journal, steps, type ActivationWorkflow, type StepName } from './domain.js';

export interface ActivationInput { subscriberRef: string; voiceAddress: string; failAt?: StepName; failCompensationAt?: StepName }

export class VolteOrchestrator {
  private readonly workflows = new Map<string, ActivationWorkflow>();
  private readonly idempotency = new Map<string, string>();

  async activate(input: ActivationInput, idempotencyKey: string, adapter?: VoiceAdapter): Promise<{ workflow: ActivationWorkflow; replayed: boolean }> {
    const existingId = this.idempotency.get(idempotencyKey);
    if (existingId) return { workflow: this.workflows.get(existingId)!, replayed: true };
    const now = new Date().toISOString();
    const workflow: ActivationWorkflow = {
      id: randomUUID(), correlationId: randomUUID(), idempotencyKey, subscriberRef: input.subscriberRef,
      voiceAddress: input.voiceAddress, status: 'PROCESSING', journal: [], createdAt: now, updatedAt: now,
    };
    this.workflows.set(workflow.id, workflow);
    this.idempotency.set(idempotencyKey, workflow.id);
    await this.run(workflow, adapter ?? new DemoVoiceAdapter(input.failAt, input.failCompensationAt));
    return { workflow, replayed: false };
  }

  list(): ActivationWorkflow[] { return [...this.workflows.values()]; }
  find(id: string): ActivationWorkflow | undefined { return this.workflows.get(id); }

  private async run(workflow: ActivationWorkflow, adapter: VoiceAdapter): Promise<void> {
    const completed: StepName[] = [];
    for (const step of steps) {
      try {
        await adapter.execute(step);
        completed.push(step);
        workflow.journal.push(journal(step, 'EXECUTE', 'SUCCEEDED'));
      } catch (error) {
        workflow.failedAt = step;
        workflow.journal.push(journal(step, 'EXECUTE', 'FAILED', (error as Error).message));
        const compensationOk = await this.compensate(completed.reverse(), workflow, adapter);
        workflow.status = compensationOk ? 'COMPENSATED' : 'COMPENSATION_FAILED';
        workflow.updatedAt = new Date().toISOString();
        return;
      }
    }
    workflow.status = 'SUCCEEDED';
    workflow.updatedAt = new Date().toISOString();
  }

  private async compensate(completed: StepName[], workflow: ActivationWorkflow, adapter: VoiceAdapter): Promise<boolean> {
    let successful = true;
    for (const step of completed) {
      try {
        await adapter.compensate(step);
        workflow.journal.push(journal(step, 'COMPENSATE', 'SUCCEEDED'));
      } catch (error) {
        successful = false;
        workflow.journal.push(journal(step, 'COMPENSATE', 'FAILED', (error as Error).message));
      }
    }
    return successful;
  }
}
