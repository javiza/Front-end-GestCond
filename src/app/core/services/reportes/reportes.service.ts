import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({ providedIn: 'root' })
export class ReportesService {
  private apiUrl = `${environment.apiUrl}/reportes`;

  constructor(private http: HttpClient) {}

  /** Excel solo con casas y dueños (mismas columnas que la plantilla de carga). `q` = solo las que coinciden con la búsqueda. */
  descargarCasasExcel(q?: string): Observable<Blob> {
    return this.excel('casas-excel', { q });
  }

  /** Excel con casas, dueños, vehículos y registros de ingreso. Fechas en formato AAAA-MM-DD (opcionales). */
  descargarExcel(desde?: string, hasta?: string): Observable<Blob> {
    return this.excel('excel', { desde, hasta });
  }

  /** Residentes de la búsqueda con los vehículos de su casa y los totales de vehículos. */
  descargarResidentesExcel(q?: string): Observable<Blob> {
    return this.excel('residentes-excel', { q });
  }

  descargarVehiculosExcel(q?: string): Observable<Blob> {
    return this.excel('vehiculos-excel', { q });
  }

  /** Registros de ingreso de los guardias (visitas). Fechas AAAA-MM-DD opcionales. */
  descargarVisitasExcel(q?: string, desde?: string, hasta?: string): Observable<Blob> {
    return this.excel('visitas-excel', { q, desde, hasta });
  }

  descargarTurnosExcel(q?: string, fecha?: string): Observable<Blob> {
    return this.excel('turnos-excel', { q, fecha });
  }

  descargarRondasExcel(q?: string, fecha?: string): Observable<Blob> {
    return this.excel('rondas-excel', { q, fecha });
  }

  private excel(ruta: string, filtros: Record<string, string | undefined>): Observable<Blob> {
    let params = new HttpParams();
    for (const [k, v] of Object.entries(filtros)) {
      if (v && v.trim()) params = params.set(k, v.trim());
    }
    return this.http.get(`${this.apiUrl}/${ruta}`, { params, responseType: 'blob' });
  }
}
