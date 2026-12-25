import { describeServicio } from 'src/app/testing/peticiones';
import { FamiliaresService } from './familiares.service';

describeServicio('FamiliaresService', FamiliaresService, [
  ['lista', (s) => s.findAll(), 'GET', '/familiares'],
  ['busca uno', (s) => s.findOne(7), 'GET', '/familiares/7'],
  ['crea', (s) => s.create({ nombre: "Ana" } as any), 'POST', '/familiares', { nombre: "Ana" }],
  ['edita', (s) => s.update(7, { nombre: "Ana" } as any), 'PATCH', '/familiares/7', { nombre: "Ana" }],
  ['elimina', (s) => s.remove(7), 'DELETE', '/familiares/7'],
]);
