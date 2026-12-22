import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from 'src/environments/environment';
import { AuthService } from '../auth/auth.service';

export interface Cuenta {
  id: number;
  nombre: string;
  rut: string;
  email: string;
  rol: string;
  telefono: string | null;
  tiene_telefono: boolean;
}

export interface CambiosCuenta {
  nombre?: string;
  email?: string;
  telefono?: string;
  password_actual?: string;
}

interface SesionRenovada {
  message: string;
  access_token?: string;
  expira_en?: number | null;
  user: { nombre: string; email: string };
}

/** Mensaje de la regla de contraseña (la misma que exige el servidor). */
export const AYUDA_PASSWORD = 'Mínimo 8 caracteres, con mayúscula, minúscula, número y símbolo.';
export const passwordSegura = (p: string): boolean =>
  /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[\W_]).{8,128}$/.test(p);

export type TipoDerecho =
  | 'acceso'
  | 'rectificacion'
  | 'supresion'
  | 'oposicion'
  | 'portabilidad'
  | 'bloqueo';

export interface SolicitudDerecho {
  id: number;
  tipo: TipoDerecho;
  estado: string;
  detalle?: string | null;
  respuesta?: string | null;
  creada_en: string;
  vence_en: string;
}

export const ETIQUETA_DERECHO: Record<TipoDerecho, string> = {
  acceso: 'Acceso a mis datos',
  rectificacion: 'Rectificar datos erróneos',
  supresion: 'Eliminar mis datos',
  oposicion: 'Oponerme a un tratamiento',
  portabilidad: 'Portabilidad',
  bloqueo: 'Bloqueo temporal',
};

@Injectable({ providedIn: 'root' })
export class CuentaService {
  private api = environment.apiUrl;

  constructor(private http: HttpClient, private auth: AuthService) {}

  ver(): Observable<Cuenta> {
    return this.http.get<Cuenta>(`${this.api}/cuenta`);
  }

  actualizar(cambios: CambiosCuenta): Observable<SesionRenovada & { cuenta: Cuenta }> {
    return this.http
      .patch<SesionRenovada & { cuenta: Cuenta }>(`${this.api}/cuenta`, cambios)
      .pipe(tap((r) => this.auth.renovarSesion(r, r.user)));
  }

  cambiarPassword(password_actual: string, password_nueva: string): Observable<SesionRenovada> {
    return this.http
      .put<SesionRenovada>(`${this.api}/cuenta/password`, { password_actual, password_nueva })
      .pipe(tap((r) => this.auth.renovarSesion(r, r.user)));
  }

  solicitarCodigo(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.api}/auth/recuperar`, { email });
  }

  restablecer(email: string, codigo: string, password_nueva: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.api}/auth/restablecer`, {
      email,
      codigo,
      password_nueva,
    });
  }

  /** Solicitud pública externa de eliminación de una cuenta individual; no afecta al condominio. */
  solicitarEliminacionPublica(datos: {
    nombre: string;
    email: string;
    tipo_cuenta: 'residente' | 'guardia' | 'administrador' | 'otro';
    condominio?: string;
    detalle?: string;
  }): Observable<{ ok: boolean; solicitud_id: number; mensaje: string }> {
    return this.http.post<{ ok: boolean; solicitud_id: number; mensaje: string }>(
      `${this.api}/cuenta/solicitud-eliminacion`, datos,
    );
  }

  /** Verifica el código enviado al correo y procesa la eliminación individual de la cuenta. */
  verificarEliminacionPublica(solicitud_id: number, email: string, codigo: string): Observable<{
    ok: boolean; solicitud_id: number; estado: string; mensaje: string; evidencia?: unknown;
  }> {
    return this.http.post<any>(`${this.api}/cuenta/solicitud-eliminacion/verificar`, {
      solicitud_id, email, codigo,
    });
  }

  /** Baja del condominio completo (solo administrador). */
  eliminarCuenta(password: string, confirmacion: string): Observable<{ ok: boolean; borrado_definitivo_en: string; dias_de_gracia: number }> {
    return this.http.post<{ ok: boolean; borrado_definitivo_en: string; dias_de_gracia: number }>(
      `${this.api}/cuenta/eliminar`,
      { password, confirmacion },
    );
  }

  /** Acceso / portabilidad: todos mis datos en JSON. */
  misDatos(): Observable<unknown> {
    return this.http.get<unknown>(`${this.api}/cuenta/mis-datos`);
  }

  solicitudesDerechos(): Observable<SolicitudDerecho[]> {
    return this.http.get<SolicitudDerecho[]>(`${this.api}/cuenta/solicitudes-derechos`);
  }

  solicitarDerecho(tipo: TipoDerecho, detalle?: string): Observable<SolicitudDerecho> {
    return this.http.post<SolicitudDerecho>(`${this.api}/cuenta/solicitudes-derechos`, {
      tipo,
      detalle: detalle || undefined,
    });
  }
}

export interface SolicitudAdmin {
  origen: 'usuario' | 'titular';
  id: number;
  tipo: TipoDerecho;
  estado: 'pendiente' | 'en_proceso' | 'resuelta' | 'rechazada';
  titular_nombre: string | null;
  titular_rut: string;
  detalle: string | null;
  respuesta: string | null;
  creada_en: string;
  vence_en: string;
  prorrogada_en: string | null;
  vencida: boolean;
}

/** Atención de solicitudes de derechos por la administración del condominio. */
@Injectable({ providedIn: 'root' })
export class DerechosAdminService {
  private api = `${environment.apiUrl}/derechos/solicitudes`;
  constructor(private http: HttpClient) {}

  listar(estado?: string): Observable<SolicitudAdmin[]> {
    return this.http.get<SolicitudAdmin[]>(this.api, { params: estado ? { estado } : {} });
  }
  registrar(dto: { tipo: TipoDerecho; titular_rut: string; titular_nombre?: string; titular_email?: string; detalle?: string }) {
    return this.http.post(this.api, dto);
  }
  gestionar(s: SolicitudAdmin, dto: { estado?: string; respuesta?: string; prorrogar?: boolean }) {
    return this.http.patch(`${this.api}/${s.origen}/${s.id}`, dto);
  }
  suprimir(s: SolicitudAdmin) {
    return this.http.post(`${this.api}/${s.origen}/${s.id}/supresion`, {});
  }
}
