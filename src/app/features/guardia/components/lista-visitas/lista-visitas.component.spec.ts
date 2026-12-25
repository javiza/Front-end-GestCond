import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { ListaVisitasComponent } from './lista-visitas.component';
import { RegistroVisitasService } from 'src/app/core/services/registro-visitas/registro-visitas.service';
import { SocketService } from 'src/app/core/services/socket.service';
import { ReportesService } from 'src/app/core/services/reportes/reportes.service';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { ToastController } from '@ionic/angular';
import { TerminologiaService } from 'src/app/core/services/terminologia/terminologia.service';

const terminos = { t: (x: string) => x, tipo: () => 'condominio' };

describe('ListaVisitasComponent', () => {
  let component: ListaVisitasComponent;
  let fixture: ComponentFixture<ListaVisitasComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListaVisitasComponent],
      providers: [
        { provide: TerminologiaService, useValue: terminos },
        {
          provide: RegistroVisitasService,
          useValue: {
            obtenerRegistros: () => of([]),
            agregarAcompanante: () => of({})
          }
        },
        {
          provide: SocketService,
          useValue: {
            onRegistroActualizado: () => {},
            offRegistroActualizado: () => {},
            reconectado$: of()
          }
        },
        { provide: ReportesService, useValue: {} },
        { provide: AlertasService, useValue: {} },
        {
          provide: AuthService,
          useValue: { getUser: () => null }
        },
        {
          provide: ToastController,
          useValue: { create: () => Promise.resolve({ present: () => Promise.resolve() }) }
        }
      ]
    })
    .overrideComponent(ListaVisitasComponent, {
      set: { template: '' }
    })
    .compileComponents();

    fixture = TestBed.createComponent(ListaVisitasComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture?.destroy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

/** Filtro por día: el día elegido es local, no UTC. */
describe('ListaVisitasComponent · filtro por día', () => {
  // el componente usa inject(): hay que crearlo dentro de un contexto de inyección
  const crear = () => {
    TestBed.configureTestingModule({
      providers: [{ provide: TerminologiaService, useValue: terminos }],
    });
    return TestBed.runInInjectionContext(() => new ListaVisitasComponent(
      {} as any, {} as any, {} as any, {} as any, {} as any, {} as any,
    ));
  };

  it('una visita de las 22:30 locales aparece en su propio día y no en el siguiente', () => {
    const c = crear();

    c.visitas = [
      { nombre: 'noche', fechaHoraIngreso: new Date(2026, 11, 10, 22, 30).toISOString() },
      { nombre: 'madrugada', fechaHoraIngreso: new Date(2026, 11, 11, 0, 15).toISOString() },
      { nombre: 'mediodia', fechaHoraIngreso: new Date(2026, 11, 10, 12, 0).toISOString() },
    ];

    c.filtroFecha = '2026-12-10';
    c.filtrarVisitas();
    expect(c.visitasFiltradas.map((v) => v.nombre).sort()).toEqual(['mediodia', 'noche']);

    c.filtroFecha = '2026-12-11';
    c.filtrarVisitas();
    expect(c.visitasFiltradas.map((v) => v.nombre)).toEqual(['madrugada']);
  });

  it('sin día elegido muestra todas', () => {
    const c = crear();

    c.visitas = [
      { nombre: 'a', fechaHoraIngreso: new Date(2026, 11, 10, 22, 30).toISOString() },
      { nombre: 'b', fechaHoraIngreso: null },
    ];

    c.filtroFecha = '';
    c.filtrarVisitas();
    expect(c.visitasFiltradas.length).toBe(2);
  });
});