import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { environment } from 'src/environments/environment';
import { AuthService } from '../services/auth/auth.service';
import { TerminologiaService } from '../services/terminologia/terminologia.service';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let ctrl: HttpTestingController;
  let auth: jasmine.SpyObj<AuthService>;
  let router: jasmine.SpyObj<Router> & { url: string };
  const api = `${environment.apiUrl}/usuarios`;

  beforeEach(() => {
    auth = jasmine.createSpyObj<AuthService>('AuthService', ['getToken', 'isLoggedIn', 'esNativo', 'getUser', 'logout']);
    auth.getToken.and.returnValue('tok');
    auth.isLoggedIn.and.returnValue(true);
    auth.esNativo.and.returnValue(false);
    router = Object.assign(jasmine.createSpyObj('Router', ['navigate']), { url: '/inicio' });

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth },
        { provide: Router, useValue: router },
        { provide: TerminologiaService, useValue: { t: (s: string) => s } },
      ],
    });
    http = TestBed.inject(HttpClient);
    ctrl = TestBed.inject(HttpTestingController);
  });
  afterEach(() => ctrl.verify());

  const pedir = (url: string) => {
    http.get(url).subscribe({ error: () => undefined });
    return ctrl.expectOne(url);
  };
  const responder = (url: string, status: number) =>
    pedir(url).flush({}, { status, statusText: 'error' });

  it('en web envía la cookie a la API y ningún Bearer', () => {
    const r = pedir(api);
    expect(r.request.withCredentials).toBeTrue();
    expect(r.request.headers.has('Authorization')).toBeFalse();
    r.flush({});
  });

  it('en la app nativa envía el Bearer a la API', () => {
    auth.esNativo.and.returnValue(true);
    const r = pedir(api);
    expect(r.request.headers.get('Authorization')).toBe('Bearer tok');
    r.flush({});
  });

  it('no envía credenciales a un dominio que solo comparte el prefijo', () => {
    auth.esNativo.and.returnValue(true);
    for (const url of [`${environment.apiUrl}.otro.example/x`, `${environment.apiUrl}@otro.example/x`, 'https://otro.example/x']) {
      const r = pedir(url);
      expect(r.request.headers.has('Authorization')).withContext(url).toBeFalse();
      r.flush({});
    }
  });

  it('con 401 cierra la sesión', () => {
    responder(api, 401);
    expect(auth.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/home']);
  });

  it('un 401 del propio logout no vuelve a cerrar sesión', () => {
    responder(`${environment.apiUrl}/auth/logout`, 401);
    expect(auth.logout).not.toHaveBeenCalled();
  });

  it('con 402 lleva al administrador a la suscripción sin cerrar su sesión', () => {
    auth.getUser.and.returnValue({ rol: 'administrador' } as any);
    responder(api, 402);
    expect(router.navigate).toHaveBeenCalledWith(['/suscripcion'], { replaceUrl: true });
    expect(auth.logout).not.toHaveBeenCalled();
  });

  it('con 402 saca a los demás roles', () => {
    auth.getUser.and.returnValue({ rol: 'guardia' } as any);
    responder(api, 402);
    expect(auth.logout).toHaveBeenCalled();
    sessionStorage.removeItem('aviso_login');
  });
});
