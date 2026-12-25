import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

/** Comprueba qué petición hace cada método de un servicio: verbo, ruta y cuerpo. */
export function describeServicio<T>(
  nombre: string,
  clase: Type<T>,
  casos: [string, (s: T) => Observable<unknown>, string, string, unknown?][],
  providers: any[] = [],
) {
  describe(nombre, () => {
    let servicio: T;
    let http: HttpTestingController;

    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [provideHttpClient(), provideHttpClientTesting(), ...providers],
      });
      servicio = TestBed.inject(clase);
      http = TestBed.inject(HttpTestingController);
    });
    afterEach(() => http.verify());

    for (const [titulo, llamar, verbo, ruta, cuerpo] of casos) {
      it(`${titulo}: ${verbo} ${ruta}`, () => {
        let respondio = false;
        llamar(servicio).subscribe(() => (respondio = true));
        const r = http.expectOne(`${environment.apiUrl}${ruta}`);
        expect(r.request.method).toBe(verbo);
        if (cuerpo !== undefined) expect(r.request.body).toEqual(cuerpo);
        r.flush(r.request.responseType === 'blob' ? new Blob() : []);
        expect(respondio).toBeTrue();
      });
    }
  });
}
