import { resolveEnvFileName } from './load-env.js';

describe('resolveEnvFileName', () => {
  it('uses the testing env file when NODE_ENV is test', () => {
    expect(resolveEnvFileName('test')).toBe('.env.test');
  });

  it('uses the development env file otherwise', () => {
    expect(resolveEnvFileName('development')).toBe('.env');
    expect(resolveEnvFileName('production')).toBe('.env');
  });
});
