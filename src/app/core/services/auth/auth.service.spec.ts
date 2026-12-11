import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { AuthService, LoginResponse } from './auth.service';
import { environment } from 'src/environments/environment';
import { ALMACEN_SEGURO, AlmacenSeguro, ESPERA_ALMACEN_MS } from './token-nativo.service';

describe('AuthService: dónde queda el token', () => {
  let guardado: string | null;
  let almacen: jasmine.SpyObj<AlmacenSeguro>;

  const sesion = (): LoginResponse => ({
    access_token: 'tok-1',
    expira_en: Date.now() + 60_000,
    user: { id: 1, nombre: 'G', email: 'g@x.cl', rol: 'guardia' },
  });

  function crear(nativo: boolean): AuthService {
    spyOn(AuthService.prototype, 'esNativo').and.returnValue(nativo);
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ALMACEN_SEGURO, useValue: almacen },
      ],
    });
    return TestBed.inject(AuthService);
  }

  const dejarUsuario = () => {
    localStorage.setItem('user', JSON.stringify(sesion().user));
    localStorage.setItem('sesion_exp', String(Date.now() + 60_000));
  };
  const esperarCola = () => new Promise((r) => setTimeout(r));

  beforeEach(() => {
    localStorage.clear();
    guardado = null;
    almacen = jasmine.createSpyObj<AlmacenSeguro>('almacen', ['leer', 'guardar', 'borrar']);
    almacen.leer.and.callFake(async () => guardado);
    almacen.guardar.and.callFake(async (t) => void (guardado = t));
    almacen.borrar.and.callFake(async () => void (guardado = null));
  });
  afterEach(() => localStorage.clear());

  it('nativo: guarda en el almacén seguro y no en localStorage', async () => {
    const auth = crear(true);
    auth.saveSession(sesion());
    expect(auth.getToken()).toBe('tok-1'); // disponible al instante
    await esperarCola();
    expect(guardado).toBe('tok-1');
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('nativo: al reabrir la app recupera la sesión', async () => {
    dejarUsuario();
    guardado = 'tok-previo';
    const auth = crear(true);
    const inicio = auth.inicializar();
    await esperarCola();
    TestBed.inject(HttpTestingController).expectOne(`${environment.apiUrl}/auth/me`).flush({});
    await inicio;
    expect(auth.getToken()).toBe('tok-previo');
    expect(auth.isLoggedIn()).toBeTrue();
  });

  it('nativo: traslada el token que estaba en localStorage', async () => {
    dejarUsuario();
    localStorage.setItem('token', 'tok-antiguo');
    const auth = crear(true);
    const inicio = auth.inicializar();
    await esperarCola();
    TestBed.inject(HttpTestingController).expectOne(`${environment.apiUrl}/auth/me`).flush({});
    await inicio;
    expect(guardado).toBe('tok-antiguo');
    expect(localStorage.getItem('token')).toBeNull();
    expect(auth.isLoggedIn()).toBeTrue();
  });

  it('nativo: descarta un token sin usuario (reinstalación en iOS)', async () => {
    guardado = 'tok-huerfano';
    const auth = crear(true);
    await auth.inicializar();
    expect(guardado).toBeNull();
    expect(auth.getToken()).toBeNull();
  });

  it('nativo: cerrar sesión borra el token, en orden', async () => {
    const auth = crear(true);
    auth.saveSession(sesion());
    auth.logout();
    TestBed.inject(HttpTestingController).expectOne(`${environment.apiUrl}/auth/logout`).flush({ message: 'ok' });
    expect(auth.getToken()).toBeNull();
    await esperarCola();
    expect(guardado).toBeNull();
  });

  it('nativo: un dato ilegible deja la app sin sesión, sin romper el arranque', async () => {
    dejarUsuario();
    almacen.leer.and.rejectWith(new Error('ilegible'));
    const auth = crear(true);
    await auth.inicializar();
    expect(auth.isLoggedIn()).toBeFalse();
  });

  it('nativo: si el almacén no responde, la app arranca igual', fakeAsync(() => {
    dejarUsuario();
    almacen.leer.and.returnValue(new Promise(() => {}));
    const auth = crear(true);
    let listo = false;
    auth.inicializar().then(() => (listo = true));
    tick(ESPERA_ALMACEN_MS);
    expect(listo).toBeTrue();
    expect(auth.isLoggedIn()).toBeFalse();
  }));

  it('web: no usa el almacén ni guarda token', async () => {
    const auth = crear(false);
    await auth.inicializar();
    auth.saveSession(sesion());
    expect(auth.getToken()).toBeNull();
    expect(localStorage.getItem('token')).toBeNull();
    expect(almacen.leer).not.toHaveBeenCalled();
    expect(almacen.guardar).not.toHaveBeenCalled();
  });
});
