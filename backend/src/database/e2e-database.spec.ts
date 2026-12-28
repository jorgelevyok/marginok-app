import { assertSafeE2eDatabase } from './e2e-database.js';

describe('assertSafeE2eDatabase', () => {
  it('accepts the dedicated E2E database', () => {
    expect(() => assertSafeE2eDatabase('marginok_e2e', 'development')).not.toThrow();
  });

  it('rejects the development database', () => {
    expect(() => assertSafeE2eDatabase('marginok', 'development')).toThrow(
      /marginok_e2e/,
    );
  });

  it('rejects the integration database', () => {
    expect(() => assertSafeE2eDatabase('marginok_test', 'development')).toThrow(
      /marginok_e2e/,
    );
  });

  it('rejects production execution', () => {
    expect(() => assertSafeE2eDatabase('marginok_e2e', 'production')).toThrow(
      /production/,
    );
  });
});
