import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { ListaVisitasComponent } from './lista-visitas.component';

describe('ListaVisitasComponent', () => {
  let component: ListaVisitasComponent;
  let fixture: ComponentFixture<ListaVisitasComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [ListaVisitasComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ListaVisitasComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

/** Filtro por día: el día elegido es local, no UTC (en Chile, de noche el día UTC ya es el siguiente). */
describe('ListaVisitasComponent · filtro por día', () => {
  const crear = () => new ListaVisitasComponent({} as any, {} as any, {} as any, {} as any, {} as any, {} as any);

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
