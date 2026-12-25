import { describeServicio } from 'src/app/testing/peticiones';
import { ResidentesService } from './residentes.service';

describeServicio('ResidentesService', ResidentesService, [
  ['lista', (s) => s.findAll(), 'GET', '/residentes'],
  ['busca uno', (s) => s.findOne(7), 'GET', '/residentes/7'],
  ['crea', (s) => s.create({ nombre: "Ana" } as any), 'POST', '/residentes', { nombre: "Ana" }],
  ['edita', (s) => s.update(7, { nombre: "Ana" } as any), 'PUT', '/residentes/7', { nombre: "Ana" }],
  ['elimina', (s) => s.remove(7), 'DELETE', '/residentes/7'],
  ['mi casa', (s) => s.miCasa(), 'GET', '/residentes/mi-casa'],
  ['permiso de mi casa', (s) => s.permisoMiCasa(), 'GET', '/residentes/mi-casa/permiso'],
  ['crea en mi casa (residentes)', (s) => s.crearResidenteMiCasa({ nombre: "Ana" } as any), 'POST', '/residentes/mi-casa/residentes', { nombre: "Ana" }],
  ['edita en mi casa (residentes)', (s) => s.actualizarResidenteMiCasa(7, { nombre: "Ana" } as any), 'PUT', '/residentes/mi-casa/residentes/7', { nombre: "Ana" }],
  ['elimina de mi casa (residentes)', (s) => s.eliminarResidenteMiCasa(7), 'DELETE', '/residentes/mi-casa/residentes/7'],
  ['crea en mi casa (familiares)', (s) => s.crearFamiliarMiCasa({ nombre: "Ana" } as any), 'POST', '/residentes/mi-casa/familiares', { nombre: "Ana" }],
  ['edita en mi casa (familiares)', (s) => s.actualizarFamiliarMiCasa(7, { nombre: "Ana" } as any), 'PUT', '/residentes/mi-casa/familiares/7', { nombre: "Ana" }],
  ['elimina de mi casa (familiares)', (s) => s.eliminarFamiliarMiCasa(7), 'DELETE', '/residentes/mi-casa/familiares/7'],
  ['crea en mi casa (vehiculos)', (s) => s.crearVehiculoMiCasa({ nombre: "Ana" } as any), 'POST', '/residentes/mi-casa/vehiculos', { nombre: "Ana" }],
  ['edita en mi casa (vehiculos)', (s) => s.actualizarVehiculoMiCasa(7, { nombre: "Ana" } as any), 'PUT', '/residentes/mi-casa/vehiculos/7', { nombre: "Ana" }],
  ['elimina de mi casa (vehiculos)', (s) => s.eliminarVehiculoMiCasa(7), 'DELETE', '/residentes/mi-casa/vehiculos/7'],
]);
