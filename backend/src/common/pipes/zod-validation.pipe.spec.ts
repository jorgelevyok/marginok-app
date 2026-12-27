import { BadRequestException } from '@nestjs/common';
import { createProductSchema } from '@marginok/shared';
import { ZodValidationPipe } from './zod-validation.pipe.js';

describe('ZodValidationPipe', () => {
  const pipe = new ZodValidationPipe(createProductSchema);
  const metadata = { type: 'body' as const };

  it('returns the parsed value when the payload is valid', () => {
    expect(
      pipe.transform(
        {
          name: '  Leche entera La Serenísima 1 L  ',
          sku: 'LAC-LEC-SER-1L',
          category_uuid: '11111111-1111-4111-8111-111111111102',
          cost: '1120.00',
          sale_price: '1490.00',
        },
        metadata,
      ),
    ).toEqual({
      name: 'Leche entera La Serenísima 1 L',
      sku: 'LAC-LEC-SER-1L',
      category_uuid: '11111111-1111-4111-8111-111111111102',
      cost: '1120.00',
      sale_price: '1490.00',
      target_margin: '0.00',
    });
  });

  it('preserves the original Spanish validation messages', () => {
    try {
      pipe.transform(
        {
          name: '',
          sku: 'LAC-LEC-SER-1L',
          category_uuid: 'no-es-uuid',
          cost: '-10',
          sale_price: '1490.00',
          target_margin: 100,
        },
        metadata,
      );
      throw new Error('Expected ZodValidationPipe to reject the payload');
    } catch (error) {
      expect(error).toBeInstanceOf(BadRequestException);
      if (error instanceof BadRequestException) {
        const response = error.getResponse();
        expect(response).toMatchObject({
          statusCode: 400,
          error: 'Bad Request',
        });
        expect(response).toEqual(
          expect.objectContaining({
            message: expect.arrayContaining([
              'El nombre es obligatorio',
              'El identificador debe ser un UUID válido',
              'El valor monetario no puede ser negativo',
              'El margen deseado debe ser mayor o igual a 0 y menor a 100, con hasta 2 decimales',
            ]),
          }),
        );
      }
    }
  });
});
