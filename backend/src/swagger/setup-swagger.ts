import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export const SWAGGER_PATH = 'api/docs';
export const SWAGGER_JSON_PATH = 'api/docs-json';

export function setupSwagger(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle('MargenOK API')
    .setDescription(
      'API de MargenOK para gestionar productos y categorías, calcular indicadores financieros y simular aumentos de costos. Las validaciones de entrada se definen con los esquemas Zod compartidos de @marginok/shared.',
    )
    .setVersion('1.0.0')
    .addTag('Health', 'Estado de la API y de la base de datos')
    .addTag('Categories', 'Listado de categorías públicas')
    .addTag(
      'Products',
      'CRUD de productos, indicadores financieros y simulación de aumentos de costos',
    )
    .addTag('Dashboard', 'Resumen financiero del conjunto completo de productos')
    .build();

  const documentFactory = () => SwaggerModule.createDocument(app, config);

  SwaggerModule.setup(SWAGGER_PATH, app, documentFactory, {
    jsonDocumentUrl: SWAGGER_JSON_PATH,
    customSiteTitle: 'MargenOK API',
  });
}
