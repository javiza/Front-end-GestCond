import { fakeAsync, tick, discardPeriodicTasks } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ColaIngresosService } from './cola-ingresos.service';

describe('ColaIngresosService', () => {
  let respuesta: () => any;
  let enviados: any[];
  let usuario: { id: number; condominio_id: number };
  const crear = () =>
    new ColaIngresosService(
      { crearRegistro: (b: any) => (enviados.push(b), respuesta()) } as any,
      { isLoggedIn: () => true, getUser: () => usuario } as any,
    );

  beforeEach(() => {
    localStorage.removeItem('sentri_cola_ingresos');
    enviados = [];
    usuario = { id: 1, condominio_id: 5 };
  });
  afterAll(() => localStorage.removeItem('sentri_cola_ingresos'));

  it('conserva el ingreso sin señal y lo envía después', fakeAsync(() => {
    respuesta = () => throwError(() => ({ status: 0 }));
    const cola = crear();
    cola.encolar({ clave_envio: 'a' });
    cola.enviar();
    expect(localStorage.getItem('sentri_cola_ingresos')).toContain('"a"');

    respuesta = () => of({});
    cola.enviar();
    expect(localStorage.getItem('sentri_cola_ingresos')).toBe('[]');
    tick(0);
    discardPeriodicTasks();
  }));

  it('marca un rechazo y no envía lo de otro guardia', fakeAsync(() => {
    respuesta = () => throwError(() => ({ status: 403, error: { message: 'Exige autorización' } }));
    const cola = crear();
    cola.encolar({ clave_envio: 'a' });
    cola.enviar();
    cola.enviar();
    expect(enviados.length).toBe(1);

    usuario = { id: 2, condominio_id: 5 };
    cola.reintentar('b');
    expect(enviados.length).toBe(1);
    tick(0);
    discardPeriodicTasks();
  }));
});
