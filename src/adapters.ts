import type { StepName } from './domain.js';

export interface VoiceAdapter {
  execute(step: StepName): Promise<void>;
  compensate(step: StepName): Promise<void>;
}

export class DemoVoiceAdapter implements VoiceAdapter {
  constructor(private readonly failAt?: StepName, private readonly failCompensationAt?: StepName) {}
  async execute(step: StepName): Promise<void> {
    if (step === this.failAt) throw new Error(`Synthetic ${step} failure`);
  }
  async compensate(step: StepName): Promise<void> {
    if (step === this.failCompensationAt) throw new Error(`Synthetic ${step} compensation failure`);
  }
}
