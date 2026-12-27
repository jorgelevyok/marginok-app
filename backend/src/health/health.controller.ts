import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  HealthCheck,
  HealthCheckService,
  TypeOrmHealthIndicator,
} from '@nestjs/terminus';
import { healthResponseSchema } from '../swagger/openapi-schemas.js';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly database: TypeOrmHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  @ApiOperation({
    summary: 'Verificar el estado de la API',
    description: 'Comprueba que la aplicación pueda conectarse a PostgreSQL.',
  })
  @ApiOkResponse({
    description: 'La API y la base de datos están disponibles.',
    schema: healthResponseSchema,
  })
  check() {
    return this.health.check([
      () => this.database.pingCheck('database').withTimeout(1000),
    ]);
  }
}
