import { describeServicio } from 'src/app/testing/peticiones';
import { AutorizacionQrService } from './autorizacion-qr.service';

describeServicio('AutorizacionQrService', AutorizacionQrService, [
  ['crea', (s) => s.crearAutorizacion({ nombre: "Ana" } as any), 'POST', '/autorizacion-qr', { nombre: "Ana" }],
  ['las de un usuario', (s) => s.getByUsuario(3), 'GET', '/autorizacion-qr/usuario/3'],
  ['las mías', (s) => s.getMine(), 'GET', '/autorizacion-qr/mis-autorizaciones'],
  ['edita', (s) => s.actualizar(7, { motivo: "x" }), 'PUT', '/autorizacion-qr/7', { motivo: "x" }],
  ['elimina', (s) => s.eliminar(7), 'DELETE', '/autorizacion-qr/7'],
  ['agrega acompañante', (s) => s.agregarAcompanante(7, { nombre: "Ana" } as any), 'POST', '/autorizacion-qr/7/acompanantes', { nombre: "Ana" }],
  ['edita acompañante', (s) => s.actualizarAcompanante(7, 2, { nombre: "Ana" } as any), 'PUT', '/autorizacion-qr/7/acompanantes/2', { nombre: "Ana" }],
  ['quita acompañante', (s) => s.quitarAcompanante(7, 2), 'DELETE', '/autorizacion-qr/7/acompanantes/2'],
]);
