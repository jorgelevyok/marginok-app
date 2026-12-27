import type { INestApplication } from '@nestjs/common';
import { setupSwagger } from './swagger/setup-swagger.js';

export function configureApp(app: INestApplication): void {
  setupSwagger(app);
}
