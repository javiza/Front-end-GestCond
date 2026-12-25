import { Routes } from '@angular/router';
import { RoleGuard } from './core/guards/role.guard';
import { PoliticaGuard } from './core/guards/politica.guard';
import { soloWebGuard } from './core/compras';

export const routes: Routes = [


 
  {
    path: 'home',
    loadComponent: () => import('./features/home/pages/home/home.page').then((m) => m.HomePage),
  },

  {
    path: 'registro',
    loadComponent: () => import('./features/auth/pages/registro/registro.page').then((m) => m.RegistroPage),
    canActivate: [soloWebGuard],
  },

  // Política de privacidad (pública)
  {
    path: 'privacidad',
    loadComponent: () => import('./features/legal/pages/privacidad/privacidad.page').then((m) => m.PrivacidadPage),
  },

  // Solicitud externa de eliminación de cuenta (pública, sin sesión).
  {
    path: 'eliminar-cuenta',
    loadComponent: () => import('./features/legal/pages/eliminar-cuenta/eliminar-cuenta.page').then((m) => m.EliminarCuentaPage),
  },

  // Términos de uso (público)
  {
    path: 'terminos',
    loadComponent: () => import('./features/legal/pages/terminos/terminos.page').then((m) => m.TerminosPage),
  },

  // Aceptación obligatoria de términos y política (todos los roles, tras iniciar sesión)
  {
    path: 'aceptar-politicas',
    loadComponent: () =>
      import('./features/legal/pages/aceptar-politicas/aceptar-politicas.page').then((m) => m.AceptarPoliticasPage),
    canActivate: [RoleGuard],
    data: { roles: ['administrador', 'guardia', 'locatario', 'super_admin'] },
  },

  // Recuperación de contraseña (sin sesión)
  {
    path: 'recuperar',
    loadComponent: () => import('./features/auth/pages/recuperar/recuperar.page').then((m) => m.RecuperarPage),
  },

  // Datos y contraseña de la propia cuenta (todos los roles)
  {
    path: 'mi-cuenta',
    loadComponent: () => import('./features/cuenta/pages/mi-cuenta/mi-cuenta.page').then((m) => m.MiCuentaPage),
    canActivate: [RoleGuard, PoliticaGuard],
    data: { roles: ['administrador', 'guardia', 'locatario', 'super_admin'] },
  },

  // Redirección por defecto
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full',
  },

 
 
  {
    path: 'gestion-locatarios',
    loadComponent: () => import('./features/admin/pages/gestion-locatarios/gestion-locatarios.page').then( m => m.GestionLocatariosPage),
    canActivate: [RoleGuard, PoliticaGuard],
    data: { roles: ['administrador'] },
  },
  {
    path: 'derechos-datos',
    loadComponent: () => import('./features/admin/pages/derechos-datos/derechos-datos.page').then((m) => m.DerechosDatosPage),
    canActivate: [RoleGuard, PoliticaGuard],
    data: { roles: ['administrador'] },
  },
  {
    path: 'registros-guardia',
    loadComponent: () => import('./features/guardia/pages/registros-guardia/registros-guardia.page').then( m => m.RegistrosGuardiaPage),
    canActivate: [RoleGuard, PoliticaGuard],
    data: { roles: ['guardia'] },
  },

  {
    path: 'ronda-guardia',
    loadComponent: () => import('./features/guardia/pages/ronda-guardia/ronda-guardia.page').then( m => m.RondaGuardiaPage),
    canActivate: [RoleGuard, PoliticaGuard],
    data: { roles: ['guardia'] },
  },

  {
    path: 'locatario',
    loadComponent: () => import('./features/locatario/pages/locatario/locatario.page').then( m => m.LocatarioPage),
    canActivate: [RoleGuard, PoliticaGuard],
    data: { roles: ['locatario'] },
  },

  {
    path: 'comunidad',
    loadComponent: () => import('./features/comunidad/pages/comunidad/comunidad.page').then((m) => m.ComunidadPage),
    canActivate: [RoleGuard, PoliticaGuard],
    data: { roles: ['administrador', 'guardia', 'locatario'] },
  },

  {
    path: 'suscripcion',
    loadComponent: () => import('./features/suscripcion/pages/suscripcion/suscripcion.page').then((m) => m.SuscripcionPage),
    canActivate: [RoleGuard, PoliticaGuard],
    data: { roles: ['administrador'] },
  },

  {
    path: 'super-admin',
    loadComponent: () => import('./features/super-admin/pages/super-admin/super-admin.page').then((m) => m.SuperAdminPage),
    canActivate: [RoleGuard, PoliticaGuard],
    data: { roles: ['super_admin'] },
  },

  // Ruta comodín: cualquier URL desconocida vuelve al inicio (debe ir al final).
  {
    path: '**',
    redirectTo: 'home',
  },
];
