import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface PersonaQr {
  id?: number;
  nombre: string;
  rut: string | null;
}

/** Lo que el guardia ve al escanear, antes de confirmar el ingreso. */
export interface ConsultaQr {
  autorizacion_id: number;
  codigo_qr: string;
  nombre_visita: string;
  motivo: string | null;
  tipo_visita: string;
  rut: string | null;
  patente: string | null;
  tipo_vehiculo: string | null;
  lugar_destino: string | null;
  autorizado_por: string | null;
  llegada_desde: string | null;
  llegada_hasta: string | null;
  estado_horario: 'sin_horario' | 'antes' | 'dentro' | 'despues';
  usado: boolean;
  puede_ingresar: boolean;
  aviso: string | null;
  total_personas: number;
  acompanantes: PersonaQr[];
}

/** Visita con QR que se espera hoy. */
export interface VisitaEsperada {
  id: number;
  nombre_visita: string;
  tipo_visita: string;
  lugar_destino: string | null;
  patente: string | null;
  tipo_vehiculo: string | null;
  autorizado_por: string | null;
  llegada_desde: string;
  llegada_hasta: string | null;
  total_personas: number;
  estado_horario: 'sin_horario' | 'antes' | 'dentro' | 'despues';
}

@Injectable({ providedIn: 'root' })
export class QrValidacionService {
  private apiUrl = `${environment.apiUrl}/autorizacion-qr`;

  constructor(private http: HttpClient) {}

  /** Paso 1: muestra la visita y sus acompañantes sin registrar nada. */
  consultar(codigo: string): Observable<ConsultaQr> {
    return this.http.post<ConsultaQr>(`${this.apiUrl}/consultar`, { codigo_qr: codigo });
  }

  /** Paso 2: el guardia confirma; recién aquí el código se usa y se registra el ingreso. */
  validarQR(codigo: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/validar`, { codigo_qr: codigo });
  }

  programadasHoy(): Observable<VisitaEsperada[]> {
    return this.http.get<VisitaEsperada[]>(`${this.apiUrl}/programadas-hoy`);
  }
}
