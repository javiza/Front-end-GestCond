import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { InicioSesionComponent } from './inicio-sesion.component';

describe('InicioSesionComponent', () => {
  let auth: jasmine.SpyObj<AuthService>;
  let router: jasmine.SpyObj<Router>;
  let c: InicioSesionComponent;

  beforeEach(() => {
    sessionStorage.removeItem('aviso_login');
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['login', 'saveSession']);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    const alertas = { mensajeDeError: () => 'Sin conexión' } as any;
    c = TestBed.runInInjectionContext(() => new InicioSesionComponent(auth, router, alertas));
  });

  const destinos: [string, string][] = [
    ['administrador', '/gestion-locatarios'],
    ['guardia', '/registros-guardia'],
    ['locatario', '/locatario'],
    ['super_admin', '/super-admin'],
    ['otro', '/home'],
  ];
  for (const [rol, ruta] of destinos) {
    it(`lleva a ${ruta} con el rol ${rol}`, () => {
      auth.login.and.returnValue(of({ user: { rol } } as any));
      c.email = '  a@b.cl ';
      c.password = 'x';
      c.login();
      expect(auth.login).toHaveBeenCalledWith('a@b.cl', 'x');
      expect(auth.saveSession).toHaveBeenCalled();
      expect(router.navigate).toHaveBeenCalledWith([ruta], { replaceUrl: true });
      expect(c.password).toBe('');
    });
  }

  it('distingue credenciales malas de otros errores', () => {
    spyOn(console, 'error');
    auth.login.and.returnValue(throwError(() => ({ status: 401 })));
    c.login();
    expect(c.errorMessage).toBe('Usuario o contraseña incorrectos');
    auth.login.and.returnValue(throwError(() => ({ status: 0 })));
    c.login();
    expect(c.errorMessage).toBe('Sin conexión');
    expect(c.loading).toBeFalse();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('muestra una sola vez el aviso que dejó el interceptor', () => {
    sessionStorage.setItem('aviso_login', 'Servicio pausado');
    c.ngOnInit();
    expect(c.errorMessage).toBe('Servicio pausado');
    expect(sessionStorage.getItem('aviso_login')).toBeNull();
  });
});
