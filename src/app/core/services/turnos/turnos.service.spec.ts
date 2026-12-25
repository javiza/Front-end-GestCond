import { describeServicio } from 'src/app/testing/peticiones';
import { TurnosService } from './turnos.service';

describeServicio('TurnosService', TurnosService, [
  ['crea', (s) => s.crearTurno({ nombre: "Ana" } as any), 'POST', '/turnos', { nombre: "Ana" }],
  ['releva', (s) => s.relevar(7, 2), 'PUT', '/turnos/7/relevo', { id_guardia: 2 }],
  ['cierra', (s) => s.cerrarTurno(7, { observacion_termino: "ok" }), 'PUT', '/turnos/7/cerrar', { observacion_termino: "ok" }],
  ['lista', (s) => s.getTurnos(), 'GET', '/turnos'],
  ['lista abiertos', (s) => s.getTurnos(true), 'GET', '/turnos?abiertos=true'],
  ['anota observación', (s) => s.crearObservacion(7, "ok"), 'POST', '/turnos/7/observaciones', { observacion: "ok" }],
  ['ve la asistencia', (s) => s.getAsistencia(7), 'GET', '/turnos/7/asistencia'],
  ['registra asistencia', (s) => s.registrarAsistencia(7, { nombre: "Ana" } as any), 'POST', '/turnos/7/asistencia', { nombre: "Ana" }],
  ['lista guardias', (s) => s.getGuardias(), 'GET', '/guardias'],
]);
