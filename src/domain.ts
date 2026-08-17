import { randomUUID } from 'node:crypto';

export const steps = ['SUBSCRIBER_PROFILE', 'IMS_REGISTRATION', 'ROUTING_DIRECTORY'] as const;
export type StepName = (typeof steps)[number];
export type WorkflowStatus = 'PROCESSING' | 'SUCCEEDED' | 'COMPENSATED' | 'COMPENSATION_FAILED';

export interface JournalEntry {
  id: string;
  step: StepName;
  action: 'EXECUTE' | 'COMPENSATE';
  status: 'SUCCEEDED' | 'FAILED';
  occurredAt: string;
  detail?: string;
}

export interface ActivationWorkflow {
  id: string;
  correlationId: string;
  idempotencyKey: string;
  subscriberRef: string;
  voiceAddress: string;
  status: WorkflowStatus;
  failedAt?: StepName;
  journal: JournalEntry[];
  createdAt: string;
  updatedAt: string;
}

export function journal(step: StepName, action: JournalEntry['action'], status: JournalEntry['status'], detail?: string): JournalEntry {
  return { id: randomUUID(), step, action, status, occurredAt: new Date().toISOString(), ...(detail ? { detail } : {}) };
}
