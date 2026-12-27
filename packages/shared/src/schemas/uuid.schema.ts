import { z } from 'zod';

export const uuidSchema = z.uuid('El identificador debe ser un UUID válido');

export type Uuid = z.infer<typeof uuidSchema>;
