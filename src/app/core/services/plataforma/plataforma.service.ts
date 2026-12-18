import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface CondominioPlataforma {
  id: number;
  nombre: string;
  slug: string;
  estado: 'ACTIVO' | 'SUSPENDIDO' | 'INACTIVO';
  fecha_creacion: string;
  contacto_email: string | null;
  suscripcion_id: number | null;
  suscripcion_estado: 'TRIAL' | 'ACTIVE' | 'PAST_DUE' | 'SUSPENDED' | 'CANCELLED' | 'EXPIRED' | null;
  plan_id: number | null;
  plan_codigo: string | null;
  plan_nombre: string | null;
  precio_mensual: number | null;
  usuarios: number;
}

export interface PlanPlataforma {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  precio_mensual: number | null;
  moneda: string;
  activo: boolean;
  limites: Record<string, unknown>;
}

export interface DashboardPlataforma {
  resumen: {
    condominios_total: number;
    condominios_activos: number;
    condominios_suspendidos: number;
    condominios_inactivos: number;
  };
  suscripciones: {
    pruebas: number;
    activas: number;
    morosas: number;
    suspendidas: number;
  };
  condominios: CondominioPlataforma[];
  planes: PlanPlataforma[];
}

@Injectable({ providedIn: 'root' })
export class PlataformaService {
  private readonly base = `${environment.apiUrl}/plataforma`;

  constructor(private readonly http: HttpClient) {}

  dashboard(): Observable<DashboardPlataforma> {
    return this.http.get<DashboardPlataforma>(`${this.base}/dashboard`);
  }

  cambiarEstadoCondominio(id: number, estado: CondominioPlataforma['estado']) {
    return this.http.patch(`${this.base}/condominios/${id}/estado`, { estado });
  }

  actualizarSuscripcion(id: number, cambios: { estado?: string; plan_id?: number }) {
    return this.http.patch(`${this.base}/condominios/${id}/suscripcion`, cambios);
  }

  actualizarPlan(id: number, cambios: { nombre?: string; precio_mensual?: number; activo?: boolean }) {
    return this.http.patch(`${this.base}/planes/${id}`, cambios);
  }
}
