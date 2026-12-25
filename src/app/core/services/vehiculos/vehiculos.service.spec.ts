import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describeServicio } from 'src/app/testing/peticiones';
import { environment } from 'src/environments/environment';
import { VehiculosService } from './vehiculos.service';

describeServicio('VehiculosService', VehiculosService, [
  ['mis vehículos', (s) => s.misVehiculos(), 'GET', '/vehiculos/mis-vehiculos'],
  ['mis familiares', (s) => s.misFamiliares(), 'GET', '/vehiculos/mis-familiares'],
  ['crea el propio', (s) => s.crearMiVehiculo({ patente: 'AB' } as any), 'POST', '/vehiculos/mis-vehiculos', { patente: 'AB' }],
  ['crea', (s) => s.create({ patente: 'AB' } as any), 'POST', '/vehiculos', { patente: 'AB' }],
  ['edita', (s) => s.update(7, { patente: 'AB' } as any), 'PUT', '/vehiculos/7', { patente: 'AB' }],
  ['elimina', (s) => s.remove(7), 'DELETE', '/vehiculos/7'],
]);

describe('VehiculosService: nombre del dueño', () => {
  it('toma el del residente, si no el del familiar, si no queda vacío', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    let nombres: unknown[] = [];
    TestBed.inject(VehiculosService)
      .findAll()
      .subscribe((v: any[]) => (nombres = v.map((x) => x.nombre_dueno)));
    TestBed.inject(HttpTestingController)
      .expectOne(`${environment.apiUrl}/vehiculos`)
      .flush([{ residente: { nombre: 'Ana' } }, { familiar: { nombre: 'Luis' } }, {}]);
    expect(nombres).toEqual(['Ana', 'Luis', '']);
  });
});
