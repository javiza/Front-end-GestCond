import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export type TipoSesion = 'locatario' | 'guardia';

export interface SesionFila {
  id: number;
  nombre: string;
  rut: string;
  email: string | null;
  ficha_activa: boolean;
  tiene_sesion: boolean;
  sesion_activa: boolean | null;
}

export const PASSWORD_REGEX = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[\W_]).{8,128}$/;
export const PASSWORD_MSG =
  'La contraseña debe tener 8+ caracteres con mayúscula, minúscula, número y símbolo.';

@Injectable({ providedIn: 'root' })
export class SesionesService {
  private apiUrl = `${environment.apiUrl}/sesiones`;

  constructor(private http: HttpClient) {} // el token lo agrega el interceptor

  crear(body: {
    tipo: TipoSesion;
    id_residente?: number;
    id_guardia?: number;
    password: string;
    email?: string;
  }) {
    return this.http.post<{ message: string }>(this.apiUrl, body);
  }

  /** Antes de guardar la ficha: falla con 409 si el RUT o correo ya pertenecen a otro usuario. */
  verificar(body: {
    tipo: TipoSesion;
    rut: string;
    email?: string;
    id_residente?: number;
    id_guardia?: number;
  }) {
    return this.http.post<{ disponible: boolean }>(`${this.apiUrl}/verificar`, body);
  }

  listar(tipo: TipoSesion): Observable<SesionFila[]> {
    return this.http.get<SesionFila[]>(this.apiUrl, { params: { tipo } });
  }

  cambiarPassword(tipo: TipoSesion, id: number, password: string) {
    return this.http.patch<{ message: string }>(`${this.apiUrl}/${tipo}/${id}/password`, { password });
  }

  cambiarEstado(tipo: TipoSesion, id: number, activo: boolean) {
    return this.http.patch<{ message: string }>(`${this.apiUrl}/${tipo}/${id}/estado`, { activo });
  }

  mensajeError(err: any, porDefecto: string): string {
    const m = err?.error?.message;
    return Array.isArray(m) ? m.join(' ') : m || porDefecto;
  }
}
