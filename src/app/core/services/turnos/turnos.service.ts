import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface Guardia {
  id: number;
  nombre: string;
  /** Portería a la que el administrador asignó al guardia (es responsable allí). */
  id_porteria?: number | null;
}

/** Novedad anotada por el guardia a cargo durante el turno, con su hora. */
export interface TurnoObservacion {
  id: number;
  id_turno: number;
  observacion: string;
  fecha_hora: string;
  /** Solo existe si se editó después de escribirla. */
  fecha_edicion?: string | null;
  guardia?: Guardia | null;
}

export type TipoCambioAsistencia = 'llegada' | 'salida' | 'ausencia';

/** Estado de un guardia dentro del turno. */
export interface AsistenciaGuardia {
  id_guardia: number;
  nombre: string;
  es_encargado: boolean;
  estado: 'presente' | 'se_retiro' | 'ausente' | 'finalizado';
  hora_llegada: string | null;
  hora_salida: string | null;
  llego_tarde: boolean;
  minutos_tarde: number;
  salida_anticipada: boolean;
  responsables: string[];
}

/** Una línea del historial de asistencia: no se puede editar ni borrar. */
export interface EventoAsistencia {
  id: number;
  tipo: TipoCambioAsistencia;
  id_guardia: number;
  guardia: string | null;
  fecha_hora_evento: string;
  fecha_hora_registro: string;
  hora_corregida: boolean;
  responsable: string | null;
  motivo: string;
  origen: 'inicio_turno' | 'manual' | 'cierre_turno' | 'migracion';
  registrado_por_rol: 'guardia' | 'administrador' | 'sistema';
  registrado_por_nombre: string | null;
}

export interface AsistenciaTurno {
  id_turno: number;
  abierto: boolean;
  id_encargado: number | null;
  guardias: AsistenciaGuardia[];
  /** IDs de los guardias presentes ahora (pueden responder por otro). */
  presentes: number[];
  eventos: EventoAsistencia[];
}

export interface CambioAsistenciaDto {
  tipo: TipoCambioAsistencia;
  id_guardia: number;
  id_responsable?: number;
  id_nuevo_encargado?: number;
  motivo: string;
  /** Solo administrador. */
  fecha_hora_evento?: string;
}

export interface Turno {
  id?: number;
  observacion_inicio?: string;
  observacion_termino?: string;
  fecha_hora_inicio?: string;
  fecha_hora_termino?: string;
  /** Guardia a cargo: el único que hace los registros del turno. */
  guardia?: {
    id: number;
    nombre: string;
  };
  porteria?: { id: number; nombre: string } | null;
  /** Guardias que acompañan el turno: todos hacen ronda mientras estén presentes. */
  guardias_apoyo?: Guardia[];
  /** Ids de los guardias presentes ahora (solo en la lista de turnos en curso). */
  ids_presentes?: number[];
  /** Observaciones del turno, en orden de hora. */
  observaciones?: TurnoObservacion[];
  /** Cambios de asistencia anotados a mano (tardanzas, salidas anticipadas, ausencias). */
  novedades_asistencia?: number;
  /** Rondas hechas durante el turno. */
  total_rondas?: number;
}

@Injectable({
  providedIn: 'root',
})
export class TurnosService {
  private apiUrl = `${environment.apiUrl}/turnos`;
  private guardiasUrl = `${environment.apiUrl}/guardias`; 

  constructor(private http: HttpClient) {}

  /** Registrar inicio de turno */
  crearTurno(data: {
    observacion_inicio: string;
    id_guardia?: number;
    ids_guardias_apoyo?: number[];
    id_porteria?: number;
    /** El guardia acepta dejar el turno ajeno donde figura de apoyo para iniciar el suyo. */
    confirmar_salida_apoyo?: boolean;
  }): Observable<Turno> { 
    return this.http.post<Turno>(this.apiUrl, data);
  }

  /** Pasar el cargo de responsable a otro guardia presente */
  relevar(id: number, idGuardia: number): Observable<Turno> {
    return this.http.put<Turno>(`${this.apiUrl}/${id}/relevo`, { id_guardia: idGuardia });
  }

  /** Cerrar turno activo */
  cerrarTurno(id: number, data: { observacion_termino: string }): Observable<Turno> {
    return this.http.put<Turno>(`${this.apiUrl}/${id}/cerrar`, data);
  }

  /** Obtener los turnos (con `soloAbiertos`, únicamente los que están en curso) */
  getTurnos(soloAbiertos = false): Observable<Turno[]> {
    return this.http.get<Turno[]>(soloAbiertos ? `${this.apiUrl}?abiertos=true` : this.apiUrl);
  }

  /** Anotar una observación en el turno en curso (la hora la pone el servidor). */
  crearObservacion(idTurno: number, observacion: string): Observable<TurnoObservacion> {
    return this.http.post<TurnoObservacion>(`${this.apiUrl}/${idTurno}/observaciones`, { observacion });
  }

  /** Asistencia del turno: quién llegó, cuándo, quién se retiró y su responsable. */
  getAsistencia(idTurno: number): Observable<AsistenciaTurno> {
    return this.http.get<AsistenciaTurno>(`${this.apiUrl}/${idTurno}/asistencia`);
  }

  /** Registra una llegada tardía, salida anticipada o ausencia (queda en un historial inalterable). */
  registrarAsistencia(idTurno: number, dto: CambioAsistenciaDto): Observable<AsistenciaTurno> {
    return this.http.post<AsistenciaTurno>(`${this.apiUrl}/${idTurno}/asistencia`, dto);
  }

  /** Obtener lista de guardias */
  getGuardias(): Observable<Guardia[]> {
    return this.http.get<Guardia[]>(this.guardiasUrl);
  }
}
