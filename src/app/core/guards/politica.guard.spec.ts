import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { firstValueFrom, of, throwError } from 'rxjs';
import { AuthService } from '../services/auth/auth.service';
import { PoliticaService } from '../services/politica/politica.service';
import { PoliticaGuard } from './politica.guard';

describe('PoliticaGuard', () => {
  let auth: jasmine.SpyObj<AuthService>;
  let politica: jasmine.SpyObj<PoliticaService>;
  let guard: PoliticaGuard;
  const tree = {} as UrlTree;

  beforeEach(() => {
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['isLoggedIn']);
    politica = jasmine.createSpyObj<PoliticaService>('PoliticaService', ['yaAceptada', 'estado']);
    const router = jasmine.createSpyObj<Router>('Router', ['createUrlTree']);
    router.createUrlTree.and.returnValue(tree);
    auth.isLoggedIn.and.returnValue(true);
    politica.yaAceptada.and.returnValue(false);
    TestBed.configureTestingModule({
      providers: [
        PoliticaGuard,
        { provide: AuthService, useValue: auth },
        { provide: PoliticaService, useValue: politica },
        { provide: Router, useValue: router },
      ],
    });
    guard = TestBed.inject(PoliticaGuard);
  });

  it('deja pasar si ya aceptó en esta sesión sin consultar al servidor', async () => {
    politica.yaAceptada.and.returnValue(true);
    expect(await firstValueFrom(guard.canActivate())).toBeTrue();
    expect(politica.estado).not.toHaveBeenCalled();
  });

  it('redirige a la pantalla de aceptación si no ha aceptado la versión vigente', async () => {
    politica.estado.and.returnValue(of({ version_vigente: 'x', aceptada: false, aceptada_en: null }));
    expect(await firstValueFrom(guard.canActivate())).toBe(tree);
  });

  it('permite el acceso si aceptó', async () => {
    politica.estado.and.returnValue(of({ version_vigente: 'x', aceptada: true, aceptada_en: 'ahora' }));
    expect(await firstValueFrom(guard.canActivate())).toBeTrue();
  });

  it('no bloquea la operación si el servidor no responde', async () => {
    politica.estado.and.returnValue(throwError(() => new Error('sin red')));
    expect(await firstValueFrom(guard.canActivate())).toBeTrue();
  });
});
