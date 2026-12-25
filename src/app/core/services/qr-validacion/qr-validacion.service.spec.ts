import { describeServicio } from 'src/app/testing/peticiones';
import { QrValidacionService } from './qr-validacion.service';

describeServicio('QrValidacionService', QrValidacionService, [
  ['consulta', (s) => s.consultar("QR-1"), 'POST', '/autorizacion-qr/consultar', { codigo_qr: "QR-1" }],
  ['valida con clave de envío', (s) => s.validarQR("QR-1", "k1"), 'POST', '/autorizacion-qr/validar', { codigo_qr: "QR-1", clave_envio: "k1" }],
  ['anota visita telefónica', (s) => s.anotarTelefonica({ nombre: "Ana" } as any), 'POST', '/autorizacion-qr/telefonica', { nombre: "Ana" }],
  ['confirma llegada', (s) => s.confirmarLlegada(7, "k1"), 'POST', '/autorizacion-qr/7/llegada', { clave_envio: "k1" }],
  ['quita visita telefónica', (s) => s.quitarTelefonica(7), 'DELETE', '/autorizacion-qr/telefonica/7'],
  ['programadas de hoy', (s) => s.programadasHoy(), 'GET', '/autorizacion-qr/programadas-hoy'],
]);
