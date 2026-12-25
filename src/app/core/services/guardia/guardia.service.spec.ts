import { describeServicio } from 'src/app/testing/peticiones';
import { GuardiasService } from './guardia.service';

describeServicio('GuardiasService', GuardiasService, [
  ['lista', (s) => s.findAll(), 'GET', '/guardias'],
  ['busca uno', (s) => s.findOne(7), 'GET', '/guardias/7'],
  ['crea', (s) => s.create({ nombre: "Ana" } as any), 'POST', '/guardias', { nombre: "Ana" }],
  ['edita', (s) => s.update(7, { nombre: "Ana" } as any), 'PUT', '/guardias/7', { nombre: "Ana" }],
  ['elimina', (s) => s.remove(7), 'DELETE', '/guardias/7'],
]);
