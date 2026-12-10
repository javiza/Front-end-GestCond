import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface MiIngreso {
  id: number;
  nombre: string | null;
  rut: string | null;
  tipo_visita: string;
  patente: string | null;
  tipo_vehiculo: string | null;
  lugar_destino: string;
  autorizado_por: string;
  guardia: string | null;
  /** Portería donde se registró el ingreso (solo si el condominio tiene más de una). */
  porteria: string | null;
  /** Si iba en el mismo vehículo de otro ingreso, el número de ese ingreso. */
  acompana_a: number | null;
  fecha_hora_ingreso: string;
  fecha_hora_salida: string | null;
  con_qr: boolean;
  motivo: string | null;
}

export interface MisIngresos {
  /** 'casa': el dueño ve todo lo de su casa; 'propios': solo las visitas que autorizó. */
  alcance: 'casa' | 'propios';
  /** Cuántos coinciden en todo el historial (se muestran como máximo 10). */
  total: number;
  ingresos: MiIngreso[];
}

export interface FiltrosIngresos {
  limite: 5 | 10;
  texto: string;
  /** AAAA-MM-DD */
  fecha: string;
  /** HH:MM */
  desde: string;
  hasta: string;
  tipo_visita: string;
}

/** Sesión de locatario (sin conexión en tiempo real: eso es solo del personal). */
@Injectable({ providedIn: 'root' })
export class MisIngresosService {
  private apiUrl = `${environment.apiUrl}/registros-ingresos/mis-ingresos`;

  constructor(private http: HttpClient) {}

  listar(filtros: FiltrosIngresos): Observable<MisIngresos> {
    // Los filtros vacíos no se envían
    const params = Object.fromEntries(
      Object.entries(filtros).filter(([, valor]) => valor !== ''),
    );
    return this.http.get<MisIngresos>(this.apiUrl, { params });
  }
}
