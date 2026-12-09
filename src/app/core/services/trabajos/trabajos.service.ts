import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export type EstadoTrabajo = 'ASIGNADO' | 'TERMINADO' | 'PENDIENTE' | 'NO_TERMINADO' | 'NO_REALIZADO';
export type EstadoAviso = 'SIN_ENVIAR' | 'PENDIENTE' | 'ENVIADO' | 'FALLIDO' | 'SIN_TELEFONO';

export interface Trabajo {
  id: number;
  trabajo_realizado: string;
  fecha_inicio: string;
  fecha_termino?: string | null;
  /** Lo que informó el trabajador por WhatsApp (ASIGNADO = aún no responde). */
  estado: EstadoTrabajo;
  observacion_trabajador?: string | null;
  fecha_respuesta?: string | null;
  aviso_estado: EstadoAviso;
  aviso_error?: string | null;
  personal_interno?: {
    id: number;
    nombre: string;
    rut: string;
    cargo: string;
    telefono?: string | null;
  };
}

export interface CreateTrabajoDto {
  trabajo_realizado: string;
  fecha_inicio?: string;
  fecha_termino?: string;
  id_personal_interno: number;
  /** Avisar al trabajador por WhatsApp (el backend asume que sí si no se indica). */
  notificar?: boolean;
}

export interface UpdateTrabajoDto {
  trabajo_realizado?: string;
  fecha_inicio?: string;
  fecha_termino?: string;
  id_personal_interno?: number;
  estado?: EstadoTrabajo;
  notificar?: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class TrabajosService {
  private apiUrl = `${environment.apiUrl}/trabajos`;

  constructor(private http: HttpClient) {}


  findAll(): Observable<Trabajo[]> {
    return this.http.get<Trabajo[]>(this.apiUrl);
  }

  findOne(id: number): Observable<Trabajo> {
    return this.http.get<Trabajo>(`${this.apiUrl}/${id}`);
  }

  create(dto: CreateTrabajoDto): Observable<Trabajo> {
    return this.http.post<Trabajo>(this.apiUrl, dto);
  }

  update(id: number, dto: UpdateTrabajoDto): Observable<Trabajo> {
    return this.http.put<Trabajo>(`${this.apiUrl}/${id}`, dto);
  }

  reenviar(id: number): Observable<Trabajo> {
    return this.http.post<Trabajo>(`${this.apiUrl}/${id}/reenviar`, {});
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
