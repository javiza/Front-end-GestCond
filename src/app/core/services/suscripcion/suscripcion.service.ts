import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export type EstadoSuscripcion =
  | 'TRIAL'
  | 'ACTIVE'
  | 'PAST_DUE'
  | 'SUSPENDED'
  | 'CANCELLED'
  | 'EXPIRED';

/** Aviso de plan por terminar (llega 2 días y 1 día antes). */
export interface AvisoTerminoPlan {
  clave: string;
  dias_restantes: number;
  tipo: 'PRUEBA' | 'PLAN';
  fecha_termino: string;
  renovacion: 'AUTOMATICA' | 'NO_RENUEVA' | 'PENDIENTE';
}

export interface SuscripcionEstado {
  pasarela_configurada: boolean;
  estado: EstadoSuscripcion;
  modalidad: 'TRIAL' | 'PAGAR_AHORA';
  plan: { codigo: string; nombre: string; precio_mensual: number | null; moneda: string };
  dias_trial: number;
  fin_trial: string | null;
  dias_restantes_trial: number | null;
  periodo_actual_fin: string | null;
  proximo_cobro: string | null;
  cancelar_al_fin_periodo: boolean;
  tarjeta: { marca: string | null; ultimos4: string | null } | null;
  requiere_tarjeta: boolean;
  acceso_bloqueado: boolean;
  codigo_bloqueo: string | null;
  mensaje: string | null;
  aviso_termino?: AvisoTerminoPlan | null;
}

export interface PagoSuscripcion {
  id: number;
  monto: string;
  moneda: string;
  estado: 'PENDIENTE' | 'PAGADO' | 'FALLIDO' | 'REEMBOLSADO' | 'ANULADO';
  fecha_pago: string | null;
  fecha_creacion: string;
}

export interface ResultadoCobro {
  estado: 'PAGADO' | 'RECHAZADO' | 'PENDIENTE';
  mensaje?: string;
}

@Injectable({ providedIn: 'root' })
export class SuscripcionService {
  private base = `${environment.apiUrl}/suscripcion`;

  constructor(private http: HttpClient) {}

  estado(): Observable<SuscripcionEstado> {
    return this.http.get<SuscripcionEstado>(`${this.base}/estado`);
  }

  pagos(): Observable<PagoSuscripcion[]> {
    return this.http.get<PagoSuscripcion[]>(`${this.base}/pagos`);
  }

  /** Devuelve la URL de Flow donde el administrador ingresa su tarjeta. */
  inscribirTarjeta(pagarAhora: boolean): Observable<{ url: string }> {
    return this.http.post<{ url: string }>(`${this.base}/tarjeta/inscribir`, {
      pagar_ahora: pagarAhora,
    });
  }

  pagarAhora(): Observable<ResultadoCobro> {
    return this.http.post<ResultadoCobro>(`${this.base}/pagar-ahora`, {});
  }

  cancelar(): Observable<SuscripcionEstado> {
    return this.http.post<SuscripcionEstado>(`${this.base}/cancelar`, {});
  }

  reactivar(): Observable<SuscripcionEstado> {
    return this.http.post<SuscripcionEstado>(`${this.base}/reactivar`, {});
  }
}
