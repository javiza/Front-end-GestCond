import { describeServicio } from 'src/app/testing/peticiones';
import { CasasService } from './casas.service';

describeServicio('CasasService', CasasService, [
  ['lista', (s) => s.findAll(), 'GET', '/casas'],
  ['busca uno', (s) => s.findOne(7), 'GET', '/casas/7'],
  ['crea', (s) => s.create({ nombre: "Ana" } as any), 'POST', '/casas', { nombre: "Ana" }],
  ['edita', (s) => s.update(7, { nombre: "Ana" } as any), 'PUT', '/casas/7', { nombre: "Ana" }],
  ['elimina', (s) => s.remove(7), 'DELETE', '/casas/7'],
  ['baja la plantilla', (s) => s.descargarPlantilla(), 'GET', '/casas/importar/plantilla'],
]);
