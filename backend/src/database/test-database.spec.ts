import { assertSafeTestDatabase } from './test-database.js';

describe('assertSafeTestDatabase', () => {
  it('accepts the dedicated testing database', () => {
    expect(() =>
      assertSafeTestDatabase('marginok_test', 'test'),
    ).not.toThrow();
  });

  it('rejects the development database', () => {
    expect(() => assertSafeTestDatabase('marginok', 'test')).toThrow(
      /marginok_test/,
    );
  });

  it('rejects execution outside NODE_ENV=test', () => {
    expect(() => assertSafeTestDatabase('marginok_test', 'development')).toThrow(
      /NODE_ENV=test/,
    );
  });
});
