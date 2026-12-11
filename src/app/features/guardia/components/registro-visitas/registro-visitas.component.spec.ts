import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { RegistroVisitasComponent } from './registro-visitas.component';

describe('RegistroVisitasComponent', () => {
  let component: RegistroVisitasComponent;
  let fixture: ComponentFixture<RegistroVisitasComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegistroVisitasComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(RegistroVisitasComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

/**
 * RUT del visitante: error en línea y autocompletado desde visitas anteriores.
 */
describe('RegistroVisitasComponent · RUT del visitante', () => {
  const crear = () => new RegistroVisitasComponent({} as any, {} as any, { getQrData: () => null } as any, {} as any, {} as any);

  const ingreso = (rut: string, nombre = 'alejandro sanhueza') => ({
    nombre,
    rut,
    patente: '',
    tipoVehiculo: 'Peatonal',
    tipoVisita: 'Delivery',
    autorizadoPor: 'luis farias',
    lugarDestino: 'lirios 1',
    fechaHoraIngreso: '2026-12-01T10:00:00.000Z',
    fechaHoraSalida: '2026-12-01T10:30:00.000Z',
  });

  it('no muestra error con un RUT válido, con dígito K o con el campo vacío', () => {
    const c = crear();
    expect(c.errorRutVisitante).toBe('');
    c.rut = '10.528.943-K';
    expect(c.errorRutVisitante).toBe('');
    c.rut = '15.856.137-9';
    expect(c.errorRutVisitante).toBe('');
  });

  it('muestra error en línea cuando el dígito verificador es incorrecto', () => {
    const c = crear();
    c.rut = '15.856.137-3';
    expect(c.errorRutVisitante).toContain('RUT no válido');
  });

  it('con un RUT corto (7 dígitos) solo avisa al salir del campo', () => {
    const c = crear();
    c.rut = '1.234.567-0';
    expect(c.errorRutVisitante).toBe('');
    c.rutTocado = true;
    expect(c.errorRutVisitante).toContain('RUT no válido');
  });

  it('registrarIngreso indica el RUT inválido y no envía nada', () => {
    const c = crear();
    c.nombre = 'alejandro sanhueza';
    c.rut = '15.856.137-3';
    c.registrarIngreso();
    expect(c.mensaje).toContain('15.856.137-3');
    expect(c.mensaje).toContain('no es válido');
    expect(c.cargando).toBeFalse();
  });

  it('no autocompleta un RUT guardado con dígito verificador incorrecto y avisa al guardia', () => {
    const c = crear();
    (c as any).indexar([ingreso('15.856.137-3')]);
    const persona = (c as any).personas[0];
    expect(persona.rut).toBe('');
    expect(persona.rutInvalido).toBeTrue();

    (c as any).aplicarPersona(persona, false);
    expect(c.nombre).toBe('alejandro sanhueza');
    expect(c.rut).toBe('');
    expect(c.aviso).toContain('mal guardado');
  });

  it('autocompleta con formato un RUT guardado válido', () => {
    const c = crear();
    (c as any).indexar([ingreso('15856137-9')]);
    (c as any).aplicarPersona((c as any).personas[0], false);
    expect(c.rut).toBe('15.856.137-9');
    expect(c.aviso).not.toContain('mal guardado');
  });
});

/** Autocompletar "Autorizado por". */
describe('RegistroVisitasComponent · autocompletar "Autorizado por"', () => {
  const crear = () => new RegistroVisitasComponent({} as any, {} as any, { getQrData: () => null } as any, {} as any, {} as any);

  const ingreso = (autorizadoPor: string) => ({
    nombre: 'alejandro sanhueza',
    rut: '15856137-9',
    patente: '',
    tipoVehiculo: 'Peatonal',
    tipoVisita: 'Delivery',
    autorizadoPor,
    lugarDestino: 'lirios 1',
    fechaHoraIngreso: '2026-12-01T10:00:00.000Z',
    fechaHoraSalida: '2026-12-01T10:30:00.000Z',
  });

  it('quita la etiqueta del ingreso con autorización del responsable', () => {
    const c = crear();
    (c as any).indexar([ingreso('Responsable: luis farias (autorizado)')]);
    expect((c as any).autorizadosPrevios).toEqual(['luis farias']);

    (c as any).aplicarPersona((c as any).personas[0], false);
    expect(c.autorizado_por).toBe('luis farias');
  });

  it('un nombre normal se deja tal cual', () => {
    const c = crear();
    (c as any).indexar([ingreso('luis farias')]);
    expect((c as any).autorizadosPrevios).toEqual(['luis farias']);
    (c as any).aplicarPersona((c as any).personas[0], false);
    expect(c.autorizado_por).toBe('luis farias');
  });
});
