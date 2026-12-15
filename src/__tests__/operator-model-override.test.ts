import { describe, it, expect } from 'vitest';
import { TempestCommand } from '../index.js';
import { LLMBackbone } from '../llm/index.js';

describe('per-operator LLM routing', () => {
  it('binds both the operator and its agent loop to the selected backbone at spawn', () => {
    const command = new TempestCommand({ name: 'model routing', llm: { provider: 'mock', model: 'global-model' } });
    const alternate = new LLMBackbone({ provider: 'mock', model: 'operator-model' });
    const op = command.spawnOperator('Recon-Custom', 'recon', alternate) as unknown as {
      llm: LLMBackbone;
      agentLoop: { llm: LLMBackbone };
    };
    expect(op.llm.getModel()).toBe('operator-model');
    expect(op.agentLoop.llm.getModel()).toBe('operator-model');
  });
});
