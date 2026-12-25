import { describeServicio } from 'src/app/testing/peticiones';
import { EmpresasContratistasService } from './empresas-contratistas.service';

describeServicio('EmpresasContratistasService', EmpresasContratistasService, [
  ['lista', (s) => s.findAll(), 'GET', '/empresas-contratistas'],
  ['crea', (s) => s.create({ nombre: "Ana" } as any), 'POST', '/empresas-contratistas', { nombre: "Ana" }],
  ['edita', (s) => s.update(7, { nombre: "Ana" } as any), 'PUT', '/empresas-contratistas/7', { nombre: "Ana" }],
  ['elimina', (s) => s.remove(7), 'DELETE', '/empresas-contratistas/7'],
]);
