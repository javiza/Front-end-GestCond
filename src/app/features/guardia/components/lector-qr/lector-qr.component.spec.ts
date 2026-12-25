import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { QrValidacionService } from 'src/app/core/services/qr-validacion/qr-validacion.service';
import { LectorQrComponent } from './lector-qr.component';

describe('LectorQrComponent', () => {
  let qr: jasmine.SpyObj<QrValidacionService>;
  let refrescos: number;
  let c: LectorQrComponent;
  const visita = { codigo_qr: 'QR-1', nombre_visita: 'Ana', total_personas: 2, puede_ingresar: true } as any;

  beforeEach(() => {
    qr = jasmine.createSpyObj<QrValidacionService>('Qr', ['consultar', 'validarQR']);
    qr.consultar.and.returnValue(of(visita));
    refrescos = 0;
    c = TestBed.runInInjectionContext(() => new LectorQrComponent(qr, { refrescar: () => refrescos++ } as any));
  });

  it('leer un código solo lo consulta: no registra el ingreso', () => {
    c.consultar('QR-1');
    expect(c.visita).toEqual(visita);
    expect(qr.validarQR).not.toHaveBeenCalled();
  });

  it('confirmar registra a todos y actualiza las visitas esperadas', () => {
    qr.validarQR.and.returnValue(of({}));
    c.consultar('QR-1');
    c.confirmar();
    expect(c.ingresado).toEqual({ nombre: 'Ana', personas: 2 });
    expect(c.visita).toBeNull();
    expect(refrescos).toBe(1);
  });

  it('sin señal conserva la visita y reintenta con la misma clave', () => {
    qr.validarQR.and.returnValue(throwError(() => ({ status: 0 })));
    c.consultar('QR-1');
    c.confirmar();
    c.confirmar();
    const claves = qr.validarQR.calls.allArgs().map((a) => a[1]);
    expect(claves.length).toBe(2);
    expect(claves[0]).toBe(claves[1]);
    expect(c.visita).toEqual(visita);
  });

  it('no confirma un código que no puede ingresar', () => {
    qr.consultar.and.returnValue(of({ ...visita, puede_ingresar: false }));
    c.consultar('QR-1');
    c.confirmar();
    expect(qr.validarQR).not.toHaveBeenCalled();
  });

  it('cancelar descarta la lectura sin usar el código', () => {
    c.consultar('QR-1');
    c.cancelar();
    expect(c.visita).toBeNull();
    expect(qr.validarQR).not.toHaveBeenCalled();
  });
});
