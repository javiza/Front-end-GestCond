import { describeServicio } from 'src/app/testing/peticiones';
import { SocketService } from '../socket.service';
import { RegistroVisitasService } from './registro-visitas.service';

describeServicio('RegistroVisitasService', RegistroVisitasService, [
  ['registra', (s) => s.crearRegistro({ nombre: 'Ana' }), 'POST', '/registros-ingresos', { nombre: 'Ana' }],
  ['autorización verbal', (s) => s.registrarConAutorizacionVerbal({ nombre: 'Ana' }), 'POST', '/acceso/guardia/solicitudes/autorizacion-verbal', { nombre: 'Ana' }],
  ['lista', (s) => s.obtenerRegistros(), 'GET', '/registros-ingresos'],
  ['lista con límite', (s) => s.obtenerRegistros(20), 'GET', '/registros-ingresos?limite=20'],
  ['todas', (s) => s.obtenerTodasLasVisitas(), 'GET', '/registros-ingresos/todas'],
  ['agrega acompañante', (s) => s.agregarAcompanante(7, { nombre: 'Luis' }), 'POST', '/registros-ingresos/7/acompanantes', { nombre: 'Luis' }],
  ['marca la salida', (s) => s.marcarSalida(7), 'PATCH', '/registros-ingresos/7/salida', {}],
  ['deliveries largos', (s) => s.getDeliveriesLargos(), 'GET', '/registros-ingresos/deliveries-largos'],
  ['alerta leída', (s) => s.marcarLeida(7), 'PATCH', '/registros-ingresos/7/alerta-leida', {}],
], [{ provide: SocketService, useValue: {} }]);
