import { describe, expect, it } from 'vitest';
import { simulateProductSchema } from './simulation.schema.js';

describe('simulateProductSchema', () => {
  it('accepts inflation and an optional target margin', () => {
    expect(
      simulateProductSchema.parse({
        inflation_percentage: 10,
        target_margin: '30',
      }),
    ).toEqual({
      inflation_percentage: '10.00',
      target_margin: '30.00',
    });
  });

  it('rejects a negative inflation percentage', () => {
    const result = simulateProductSchema.safeParse({
      inflation_percentage: -1,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.message)).toContain(
        'El porcentaje de inflación no puede ser negativo',
      );
    }
  });

  it('rejects a target margin of 100', () => {
    const result = simulateProductSchema.safeParse({
      inflation_percentage: '10.00',
      target_margin: 100,
    });

    expect(result.success).toBe(false);
  });
});
