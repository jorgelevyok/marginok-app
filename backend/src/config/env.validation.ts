import { z } from 'zod';

export const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_HOST: z.string().min(1),
  DATABASE_PORT: z.coerce.number().int().positive().default(5434),
  DATABASE_USER: z.string().min(1),
  DATABASE_PASSWORD: z.string().min(1),
  DATABASE_NAME: z.string().min(1),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:5173'),
  ENABLE_DEMO_FAILURES: z
    .enum(['true', 'false'])
    .default('false'),
  ENABLE_DEMO_SEARCH_DELAYS: z
    .enum(['true', 'false'])
    .default('false'),
});

export type Env = z.infer<typeof envSchema>;
