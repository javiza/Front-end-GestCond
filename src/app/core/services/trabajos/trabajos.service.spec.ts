import { describeServicio } from 'src/app/testing/peticiones';
import { TrabajosService } from './trabajos.service';

describeServicio('TrabajosService', TrabajosService, [
  ['lista', (s) => s.findAll(), 'GET', '/trabajos'],
  ['busca uno', (s) => s.findOne(7), 'GET', '/trabajos/7'],
  ['crea', (s) => s.create({ nombre: "Ana" } as any), 'POST', '/trabajos', { nombre: "Ana" }],
  ['edita', (s) => s.update(7, { nombre: "Ana" } as any), 'PUT', '/trabajos/7', { nombre: "Ana" }],
  ['elimina', (s) => s.remove(7), 'DELETE', '/trabajos/7'],
  ['reenvía el aviso', (s) => s.reenviar(7), 'POST', '/trabajos/7/reenviar', {}],
]);
