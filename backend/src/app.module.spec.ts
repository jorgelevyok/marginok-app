import { envSchema } from './config/env.validation.js';

describe('envSchema', () => {
  it('accepts the documented database settings', () => {
    const result = envSchema.parse({
      PORT: '3000',
      DATABASE_HOST: 'localhost',
      DATABASE_PORT: '5434',
      DATABASE_USER: 'marginok',
      DATABASE_PASSWORD: 'marginok_dev',
      DATABASE_NAME: 'marginok',
    });

    expect(result.PORT).toBe(3000);
    expect(result.DATABASE_PORT).toBe(5434);
  });
});
