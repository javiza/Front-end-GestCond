import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export type TipoComunidad = 'ENCOMIENDA' | 'INCIDENTE' | 'RESERVA' | 'MANTENCION' | 'EMERGENCIA';
export interface ComunidadItem {
  id: number;
  tipo: TipoComunidad;
  estado: string;
  titulo: string;
  detalle?: string | null;
  unidad?: string | null;
  recurso?: string | null;
  fecha_inicio?: string | null;
  fecha_fin?: string | null;
  creado_en: string;
  datos?: Record<string, unknown>;
}
export interface CrearComunidadItem {
  titulo: string;
  detalle?: string;
  unidad?: string;
  recurso?: string;
  fecha_inicio?: string;
  fecha_fin?: string;
  usuario_destino_id?: number;
  datos?: Record<string, unknown>;
}
export interface NotificacionRegisteria {
  id: number;
  titulo: string;
  mensaje: string;
  tipo: string;
  leida_en?: string | null;
  creado_en: string;
}

@Injectable({ providedIn: 'root' })
export class ComunidadService {
  private readonly api = `${environment.apiUrl}/comunidad`;
  constructor(private readonly http: HttpClient) {}

  crear(tipo: TipoComunidad, datos: CrearComunidadItem): Observable<ComunidadItem> {
    return this.http.post<ComunidadItem>(`${this.api}/${tipo}`, datos);
  }
  listar(tipo: TipoComunidad, limite = 100): Observable<ComunidadItem[]> {
    return this.http.get<ComunidadItem[]>(`${this.api}/${tipo}?limite=${limite}`);
  }
  cambiarEstado(id: number, estado: string): Observable<ComunidadItem> {
    return this.http.patch<ComunidadItem>(`${this.api}/${id}/estado`, { estado });
  }
  misNotificaciones(limite = 50): Observable<NotificacionRegisteria[]> {
    return this.http.get<NotificacionRegisteria[]>(`${this.api}/notificaciones/mias?limite=${limite}`);
  }
  marcarLeida(id: number): Observable<{ id: number; leida_en: string }> {
    return this.http.patch<{ id: number; leida_en: string }>(`${this.api}/notificaciones/${id}/leida`, {});
  }
}
