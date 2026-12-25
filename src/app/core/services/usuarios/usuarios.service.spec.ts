import { describeServicio } from 'src/app/testing/peticiones';
import { AuthService } from '../auth/auth.service';
import { UsuariosService } from './usuarios.service';

describeServicio('UsuariosService', UsuariosService, [
  ['lista', (s) => s.findAll(), 'GET', '/usuarios'],
  ['crea', (s) => s.create({ nombre: "Ana" } as any), 'POST', '/usuarios', { nombre: "Ana" }],
  ['edita', (s) => s.update(7, { nombre: "Ana" } as any), 'PUT', '/usuarios/7', { nombre: "Ana" }],
  ['elimina', (s) => s.remove(7), 'DELETE', '/usuarios/7'],
  ['busca uno', (s) => s.findOne("7"), 'GET', '/usuarios/7'],
], [{ provide: AuthService, useValue: {} }]);
