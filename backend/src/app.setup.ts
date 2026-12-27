import type { INestApplication } from '@nestjs/common';
import { setupSwagger } from './swagger/setup-swagger.js';

export function configureApp(app: INestApplication): void {
  const origins = (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  app.enableCors({
    origin: origins,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
  });
  setupSwagger(app);
}
