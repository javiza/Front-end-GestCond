import { fakeAsync, tick } from '@angular/core/testing';
import { NavigationEnd } from '@angular/router';
import { BehaviorSubject, Subject, of } from 'rxjs';
import { AyudaComponent } from './ayuda.component';

describe('AyudaComponent · nada encima de las pantallas legales', () => {
  const crear = (rol: string, inicio: string) => {
    const eventos = new Subject<any>();
    const router = { url: inicio, events: eventos } as any;
    const ayuda = {
      panelAbierto$: of(false),
      tourActivo$: new BehaviorSubject(false),
      rol: () => rol,
      rutaInicio: () => inicio,
      debeLanzarseSolo: () => of(true),
      iniciarTour: jasmine.createSpy('iniciarTour'),
      terminarTour: jasmine.createSpy('terminarTour'),
      cerrarPanel: jasmine.createSpy('cerrarPanel'),
    };
    const c = new AyudaComponent(
      ayuda as any,
      { sesionCambiada$: of(), isLoggedIn: () => true } as any,
      router,
      { run: (f: () => void) => f() } as any,
      {} as any,
      {} as any,
    );
    c.ngOnInit();
    const ir = (url: string) => {
      router.url = url;
      eventos.next(new NavigationEnd(1, url, url));
    };
    return { c, ayuda, ir };
  };

  const casos: [string, string][] = [
    ['guardia', '/registros-guardia'],
    ['administrador', '/gestion-locatarios'],
    ['locatario', '/locatario'],
    ['super_admin', '/plataforma'],
  ];

  for (const [rol, inicio] of casos) {
    it(`${rol}: el tutorial en espera se cancela al salir de su pantalla`, fakeAsync(() => {
      for (const legal of ['/aceptar-politicas', '/privacidad', '/terminos']) {
        const { c, ayuda, ir } = crear(rol, inicio);
        ir(inicio);
        ir(legal);
        tick(5000);
        expect(ayuda.iniciarTour).not.toHaveBeenCalled();
        expect(c.visible).toBeFalse();
        c.ngOnDestroy();
      }
    }));
  }

  it('se muestra al quedarse en la pantalla principal', fakeAsync(() => {
    const { c, ayuda, ir } = crear('guardia', '/registros-guardia');
    ir('/registros-guardia');
    tick(1200);
    expect(ayuda.iniciarTour).toHaveBeenCalled();
    c.ngOnDestroy();
  }));
});
