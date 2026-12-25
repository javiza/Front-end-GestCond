import { describeServicio } from 'src/app/testing/peticiones';
import { RondasService } from './rondas.service';

describeServicio('RondasService', RondasService, [
  ['crea', (s) => s.crearRonda({ observacion_ronda: "ok" }), 'POST', '/rondas', { observacion_ronda: "ok" }],
  ['edita', (s) => s.actualizarRonda(7, { observacion_ronda: "ok" }), 'PUT', '/rondas/7', { observacion_ronda: "ok" }],
  ['lista todas', (s) => s.getRondas(), 'GET', '/rondas'],
  ['lista las de un turno', (s) => s.getRondas(4), 'GET', '/rondas?id_turno=4'],
  ['elimina', (s) => s.eliminarRonda(7), 'DELETE', '/rondas/7'],
]);
