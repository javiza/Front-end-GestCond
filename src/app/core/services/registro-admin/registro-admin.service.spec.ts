import { describeServicio } from 'src/app/testing/peticiones';
import { RegistroAdminService } from './registro-admin.service';

describeServicio('RegistroAdminService', RegistroAdminService, [
  ['todas las visitas', (s) => s.obtenerTodasLasVisitas(), 'GET', '/registro-ingresos-admin/todas'],
]);
