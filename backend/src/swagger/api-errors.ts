import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
} from '@nestjs/swagger';
import {
  errorResponseSchema,
  validationErrorSchema,
} from './openapi-schemas.js';

export const ApiValidationErrorResponse = () =>
  applyDecorators(
    ApiBadRequestResponse({
      description:
        'Datos inválidos. El campo message contiene los mensajes exactos de los esquemas Zod compartidos.',
      schema: validationErrorSchema,
    }),
  );

export const ApiProductNotFoundResponse = () =>
  applyDecorators(
    ApiNotFoundResponse({
      description: 'No existe un producto con el UUID indicado.',
      schema: errorResponseSchema,
      example: {
        statusCode: 404,
        message: 'El producto no existe',
        error: 'Not Found',
      },
    }),
  );

export const ApiCategoryNotFoundResponse = () =>
  applyDecorators(
    ApiNotFoundResponse({
      description: 'No existe una categoría con el UUID indicado.',
      schema: errorResponseSchema,
      example: {
        statusCode: 404,
        message: 'La categoría no existe',
        error: 'Not Found',
      },
    }),
  );

export const ApiSkuConflictResponse = () =>
  applyDecorators(
    ApiConflictResponse({
      description: 'Ya existe otro producto con el mismo SKU.',
      schema: errorResponseSchema,
      example: {
        statusCode: 409,
        message: 'Ya existe un producto con ese SKU',
        error: 'Conflict',
      },
    }),
  );
