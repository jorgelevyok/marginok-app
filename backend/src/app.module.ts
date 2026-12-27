import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { envSchema } from './config/env.validation.js';
import { resolveEnvFileName } from './config/load-env.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './health/health.module.js';
import { CategoriesModule } from './modules/categories/categories.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { ProductsModule } from './modules/products/products.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: resolveEnvFileName(),
      validationSchema: envSchema,
    }),
    DatabaseModule,
    HealthModule,
    CategoriesModule,
    ProductsModule,
    DashboardModule,
  ],
})
export class AppModule {}
