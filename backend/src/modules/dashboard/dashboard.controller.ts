import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { DashboardSummaryResponse } from '@marginok/shared';
import { DashboardService } from './dashboard.service.js';

@ApiTags('Dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('summary')
  @ApiOperation({
    summary: 'Obtener el resumen financiero',
    description:
      'Calcula los indicadores del comercio sobre el conjunto completo de productos persistidos. Los promedios excluyen márgenes indefinidos y no representan ventas reales.',
  })
  @ApiOkResponse({
    description: 'Resumen de indicadores, distribución y productos a revisar.',
  })
  getSummary(): Promise<DashboardSummaryResponse> {
    return this.dashboardService.getSummary();
  }
}
