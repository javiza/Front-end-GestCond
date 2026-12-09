import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface Porteria {
  id: number;
  nombre: string;
  activa: boolean;
  /** Guardias asignados (opcional). */
  guardias?: { id: number; nombre: string }[];
}

export interface AnalisisPorteria {
  id: number;
  nombre: string;
  activa: boolean;
  guardias_asignados: number;
  en_turno: string | null;
  turnos_30d: number;
  ingresos_hoy: number;
  ingresos_7d: number;
  ingresos_30d: number;
  visitas: number;
  deliveries: number;
  trabajadores: number;
  dentro_ahora: number;
  permanencia_min: number | null;
  hora_punta: number | null;
  por_hora: number[];
  porcentaje: number;
}

export interface AnalisisPorterias {
  periodo_dias: number;
  sin_porteria_30d: number;
  porterias: AnalisisPorteria[];
}

export interface MiPorteria {
  porteria: { id: number; nombre: string } | null;
  origen: 'turno' | 'asignada' | null;
}

export interface Persona {
  id: number;
  nombre: string;
  telefono?: string | null;
}

export interface TurnoEnCurso {
  id_turno: number;
  porteria: string | null;
  encargado: Persona;
  apoyo: Persona[];
}

export interface Ubicacion {
  id: number;
  id_guardia: number;
  nombre: string;
  latitud: number;
  longitud: number;
  precision_m: number | null;
  origen: 'envio' | 'seguimiento';
  fecha_hora: string;
}

export interface Ocupado {
  id_guardia: number;
  nombre: string;
  id_turno: number;
  id_responsable: number;
  responsable: string;
}

export interface Destino {
  para_todos: boolean;
  ids_destinatarios: number[];
}

@Injectable({ providedIn: 'root' })
export class TerrenoService {
  private url = `${environment.apiUrl}/terreno`;

  constructor(private http: HttpClient) {}

  porterias(): Observable<Porteria[]> {
    return this.http.get<Porteria[]>(`${this.url}/porterias`);
  }

  analisisPorterias(): Observable<AnalisisPorterias> {
    return this.http.get<AnalisisPorterias>(`${this.url}/porterias/analisis`);
  }

  miPorteria(): Observable<MiPorteria> {
    return this.http.get<MiPorteria>(`${this.url}/mi-porteria`);
  }

  guardarPorteria(p: { nombre: string; activa: boolean; ids_guardias?: number[] }, id?: number) {
    return id
      ? this.http.put(`${this.url}/porterias/${id}`, p)
      : this.http.post(`${this.url}/porterias`, p);
  }

  ocupados(): Observable<Ocupado[]> {
    return this.http.get<Ocupado[]>(`${this.url}/ocupados`);
  }

  enTurno(): Observable<TurnoEnCurso[]> {
    return this.http.get<TurnoEnCurso[]>(`${this.url}/en-turno`);
  }

  ubicaciones(): Observable<Ubicacion[]> {
    return this.http.get<Ubicacion[]>(`${this.url}/ubicaciones`);
  }

  compartir(body: Destino & { latitud: number; longitud: number; precision_m?: number; origen: 'envio' | 'seguimiento' }) {
    return this.http.post(`${this.url}/ubicaciones`, body);
  }

  detenerSeguimiento() {
    return this.http.delete(`${this.url}/ubicaciones/seguimiento`);
  }
}
