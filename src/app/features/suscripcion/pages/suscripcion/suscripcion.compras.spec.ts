import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { PUEDE_COMPRAR } from 'src/app/core/compras';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { SuscripcionService } from 'src/app/core/services/suscripcion/suscripcion.service';
import { TerminologiaService } from 'src/app/core/services/terminologia/terminologia.service';
import { SuscripcionPage } from './suscripcion.page';

describe('SuscripcionPage según la plataforma', () => {
  const estado = {
    estado: 'TRIAL', requiere_tarjeta: true, pasarela_configurada: true, acceso_bloqueado: true,
    dias_trial: 14, tarjeta: null, plan: { nombre: 'Base', precio_mensual: 39990 },
  };

  const abrir = (puede: boolean) => {
    const servicio = jasmine.createSpyObj('Suscripcion', ['estado', 'pagos']);
    servicio.estado.and.returnValue(of(estado));
    servicio.pagos.and.returnValue(of([]));
    TestBed.configureTestingModule({
      imports: [SuscripcionPage],
      providers: [
        { provide: PUEDE_COMPRAR, useValue: puede },
        { provide: TerminologiaService, useValue: { tipo: () => 'condominio', t: (x: string) => x } },
        { provide: SuscripcionService, useValue: servicio },
        { provide: AuthService, useValue: {} },
        { provide: AlertasService, useValue: {} },
        { provide: Router, useValue: {} },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: { get: () => null } } } },
      ],
    });
    const f = TestBed.createComponent(SuscripcionPage);
    f.detectChanges();
    return { texto: (f.nativeElement as HTMLElement).textContent ?? '', servicio };
  };

  it('en la web muestra el precio y permite registrar la tarjeta', () => {
    const { texto } = abrir(true);
    expect(texto).toContain('$39.990');
    expect(texto).toContain('Activar pago automático');
  });

  it('en el teléfono no muestra precios, tarjeta ni pagos', () => {
    const { texto, servicio } = abrir(false);
    expect(texto).toContain('Acceso pausado');
    expect(texto).not.toMatch(/\$|tarjeta|pagar|pago|Mercado Pago|gratis/i);
    expect(servicio.pagos).not.toHaveBeenCalled();
  });
});
