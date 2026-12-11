import { TestBed } from '@angular/core/testing';
import { Router, ActivatedRouteSnapshot } from '@angular/router';
import { AuthService } from '../services/auth/auth.service';
import { RoleGuard } from './role.guard';

describe('RoleGuard', () => {
  let auth: jasmine.SpyObj<AuthService>;
  let router: jasmine.SpyObj<Router>;
  let guard: RoleGuard;

  beforeEach(() => {
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['isLoggedIn', 'getRol']);
    router = jasmine.createSpyObj<Router>('Router', ['navigate']);
    TestBed.configureTestingModule({
      providers: [
        RoleGuard,
        { provide: AuthService, useValue: auth },
        { provide: Router, useValue: router },
      ],
    });
    guard = TestBed.inject(RoleGuard);
  });

  it('rechaza una sesión inexistente', () => {
    auth.isLoggedIn.and.returnValue(false);
    const route = { data: { roles: ['administrador'] } } as unknown as ActivatedRouteSnapshot;

    expect(guard.canActivate(route)).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith(['/home']);
  });

  it('rechaza la ruta si no se configuraron roles permitidos', () => {
    auth.isLoggedIn.and.returnValue(true);
    auth.getRol.and.returnValue('administrador');
    const route = { data: {} } as unknown as ActivatedRouteSnapshot;

    expect(guard.canActivate(route)).toBeFalse();
    expect(router.navigate).toHaveBeenCalledWith(['/home']);
  });

  it('permite el acceso cuando el rol coincide', () => {
    auth.isLoggedIn.and.returnValue(true);
    auth.getRol.and.returnValue('administrador');
    const route = { data: { roles: ['administrador'] } } as unknown as ActivatedRouteSnapshot;

    expect(guard.canActivate(route)).toBeTrue();
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
