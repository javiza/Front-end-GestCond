import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface Guardia {
  id: number;
  nombre: string;
}

export interface Turno {
  id: number;
  fecha_hora_inicio: string;
  fecha_hora_termino?: string;
  guardia?: Guardia;
}

export interface Ronda {
  id?: number;
  observacion_ronda: string;
  fecha_hora_inicio?: string;
  fecha_hora_termino?: string;
  turno?: Turno;
  /** Guardia que hizo la ronda (a cargo del turno o de apoyo). */
  guardia?: Guardia | null;
}

@Injectable({
  providedIn: 'root',
})
export class RondasService {
  private apiUrl = `${environment.apiUrl}/rondas`;

  constructor(private http: HttpClient) {}

  crearRonda(data: { observacion_ronda: string; id_guardia?: number }): Observable<Ronda> {
    return this.http.post<Ronda>(this.apiUrl, data);
  }

  actualizarRonda(id: number, data: { observacion_ronda: string }): Observable<Ronda> {
    return this.http.put<Ronda>(`${this.apiUrl}/${id}`, data);
  }

  getRondas(idTurno?: number): Observable<Ronda[]> {
    return this.http.get<Ronda[]>(idTurno ? `${this.apiUrl}?id_turno=${idTurno}` : this.apiUrl);
  }

  eliminarRonda(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
