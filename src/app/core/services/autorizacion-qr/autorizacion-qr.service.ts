import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface Acompanante {
  id?: number;
  nombre: string;
  rut?: string | null;
}

export interface AutorizacionQR {
  id?: number;
  codigo_qr?: string; // lo asigna el servidor al crear
  nombre_visita: string;
  motivo?: string;
  tipo_visita?: 'visita' | 'delivery' | 'trabajador';
  rut?: string;
  patente?: string;
  tipo_vehiculo?: string;
  lugar_destino?: string | null;
  id_usuario?: number;
  fecha_hora?: string;
  usuario?: { id: number; nombre: string; email: string };
  usado?: boolean;
  /** ingreso: el guardia la usó · no_ingreso: pasó el día de la visita sin ingresar · pendiente */
  estado?: 'ingreso' | 'pendiente' | 'no_ingreso';
  /** Horario en que se espera la llegada (ISO). */
  llegada_desde?: string | null;
  llegada_hasta?: string | null;
  /** Otras personas que llegan juntas (mismo vehículo, mismo QR). */
  acompanantes?: Acompanante[];
}

@Injectable({
  providedIn: 'root'
})
export class AutorizacionQrService {
  private apiUrl = `${environment.apiUrl}/autorizacion-qr`; // base URL

  constructor(private http: HttpClient) {}

  crearAutorizacion(data: AutorizacionQR): Observable<any> {
    return this.http.post(this.apiUrl, data);
  }

  // Obtener autorizaciones QR de un usuario específico
  getByUsuario(id_usuario: number): Observable<AutorizacionQR[]> {
    return this.http.get<AutorizacionQR[]>(`${this.apiUrl}/usuario/${id_usuario}`);
  }
  getMine(): Observable<AutorizacionQR[]> {
  return this.http.get<AutorizacionQR[]>(`${this.apiUrl}/mis-autorizaciones`);
}

  /** Edita una autorización que aún no se ha usado. null o '' borra el dato. */
  actualizar(id: number, cambios: Partial<Record<keyof AutorizacionQR, unknown>>): Observable<AutorizacionQR> {
    return this.http.put<AutorizacionQR>(`${this.apiUrl}/${id}`, cambios);
  }

  /** Elimina una visita programada que no ha ingresado. */
  eliminar(id: number): Observable<{ ok: true }> {
    return this.http.delete<{ ok: true }>(`${this.apiUrl}/${id}`);
  }

  // ── Visitas que llegan juntas con el mismo código QR ──
  agregarAcompanante(idAutorizacion: number, a: Acompanante): Observable<Acompanante> {
    return this.http.post<Acompanante>(`${this.apiUrl}/${idAutorizacion}/acompanantes`, a);
  }

  actualizarAcompanante(idAutorizacion: number, idAcompanante: number, a: Acompanante): Observable<Acompanante> {
    return this.http.put<Acompanante>(`${this.apiUrl}/${idAutorizacion}/acompanantes/${idAcompanante}`, a);
  }

  quitarAcompanante(idAutorizacion: number, idAcompanante: number): Observable<{ ok: true }> {
    return this.http.delete<{ ok: true }>(`${this.apiUrl}/${idAutorizacion}/acompanantes/${idAcompanante}`);
  }
}
