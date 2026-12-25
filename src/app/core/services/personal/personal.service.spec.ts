import { describeServicio } from 'src/app/testing/peticiones';
import { PersonalService } from './personal.service';

describeServicio('PersonalService', PersonalService, [
  ['lista', (s) => s.findAll(), 'GET', '/personal-interno'],
  ['busca uno', (s) => s.findOne(7), 'GET', '/personal-interno/7'],
  ['crea', (s) => s.create({ nombre: "Ana" } as any), 'POST', '/personal-interno', { nombre: "Ana" }],
  ['edita', (s) => s.update(7, { nombre: "Ana" } as any), 'PUT', '/personal-interno/7', { nombre: "Ana" }],
  ['elimina', (s) => s.remove(7), 'DELETE', '/personal-interno/7'],
]);
