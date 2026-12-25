import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { TerminologiaService } from 'src/app/core/services/terminologia/terminologia.service';
import { IngresoCasasComponent } from './ingreso-casas.component';

describe('IngresoCasasComponent', () => {
  let casas: any;
  let alertas: any;
  let c: IngresoCasasComponent;

  beforeEach(() => {
    casas = jasmine.createSpyObj('Casas', ['findAll', 'create', 'update', 'remove']);
    casas.findAll.and.returnValue(of([]));
    casas.create.and.returnValue(of({}));
    casas.remove.and.returnValue(of(undefined));
    alertas = jasmine.createSpyObj('Alertas', ['advertencia', 'exito', 'error', 'confirmar']);
    const terminos = { tipo: () => 'casa', protegido: (s: string) => s, t: (s: string) => s } as any;
    TestBed.configureTestingModule({ providers: [{ provide: TerminologiaService, useValue: terminos }] });
    c = TestBed.runInInjectionContext(
      () => new IngresoCasasComponent(casas, {} as any, alertas, { findAll: () => of([]) } as any, terminos),
    );
  });

  it('no registra una dirección vacía ni de más de 150 caracteres', async () => {
    for (const direccion of ['   ', 'x'.repeat(151)]) {
      c.direccion = direccion;
      await c.ingresarCasa();
    }
    expect(casas.create).not.toHaveBeenCalled();
    expect(alertas.advertencia).toHaveBeenCalledTimes(2);
  });

  it('normaliza los espacios antes de guardar', async () => {
    c.direccion = '  Los   Lirios  123 ';
    await c.ingresarCasa();
    expect(casas.create).toHaveBeenCalledWith({ direccion: 'Los Lirios 123' });
  });

  it('pagina de a 10 y busca por dirección', () => {
    c.casas = Array.from({ length: 12 }, (_, i) => ({ id: i, direccion: `Calle ${i}` })) as any;
    c.filtrarCasas();
    expect(c.paginatedCasas.length).toBe(10);
    c.nextPage();
    expect(c.paginatedCasas.length).toBe(2);
    c.alBuscar('calle 11');
    expect(c.paginatedCasas.map((x) => x.id)).toEqual([11]);
  });

  it('avisa lo que se pierde antes de eliminar y respeta la cancelación', async () => {
    alertas.confirmar.and.resolveTo(false);
    await c.eliminarCasa({ id: 1, direccion: 'A', vehiculos: [{}], residentes: [{}, {}] } as any);
    const texto = alertas.confirmar.calls.mostRecent().args[1];
    expect(texto).toContain('1 vehículo');
    expect(texto).toContain('2 residentes');
    expect(casas.remove).not.toHaveBeenCalled();
  });

  it('solo acepta archivos .xlsx', () => {
    const input = { files: [new File([''], 'casas.csv')], value: 'casas.csv' };
    c.onArchivoSeleccionado({ target: input } as any);
    expect(c.archivoExcel).toBeNull();
    expect(c.errorImport).toContain('.xlsx');
  });
});
