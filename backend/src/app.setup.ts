import type { INestApplication } from '@nestjs/common';
import { isDemoFailuresEnabled } from './common/demo/demo-failure.js';
import { setupSwagger } from './swagger/setup-swagger.js';

export function configureApp(app: INestApplication): void {
  const origins = (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  const allowedHeaders = isDemoFailuresEnabled()
    ? ['Content-Type', 'X-Demo-Failure']
    : ['Content-Type'];

  app.enableCors({
    origin: origins,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders,
  });
  setupSwagger(app);
}
