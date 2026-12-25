import { describeServicio } from 'src/app/testing/peticiones';
import { AnalyticsService } from './analytics.service';

describeServicio('AnalyticsService', AnalyticsService, [
  ['ingresos por tipo', (s) => s.obtenerIngresosPorTipo({ desde: "2026-01-01" }), 'GET', '/analytics/ingresos-por-tipo?desde=2026-01-01'],
  ['promedio de estadía', (s) => s.obtenerPromedioEstadia({ desde: "2026-01-01" }), 'GET', '/analytics/promedio-estadia?desde=2026-01-01'],
  ['ingresos por hora', (s) => s.obtenerIngresosPorHora({ desde: "2026-01-01" }), 'GET', '/analytics/ingresos-por-hora?desde=2026-01-01'],
  ['ingresos diarios', (s) => s.obtenerIngresosDiarios({ desde: "2026-01-01" }), 'GET', '/analytics/ingresos-diarios?desde=2026-01-01'],
  ['refresca la vista', (s) => s.refrescarVista(), 'POST', '/analytics/refrescar', {}],
]);
