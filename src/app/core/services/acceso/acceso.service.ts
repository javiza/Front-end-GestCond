import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export type AccionSinRespuesta = 'DENEGAR' | 'ESCALAR_ADMIN' | 'EXCEPCION_GUARDIA';
export type TratamientoRechazo = 'DENEGAR' | 'DENEGAR_NOTIFICAR_ADMIN';
export type TipoVisita = 'visita' | 'delivery' | 'trabajador';

export interface ContactoEmergencia {
  nombre: string;
  telefono: string;
}

export interface ConfigAcceso {
  condominio_id: number;
  usar_whatsapp: boolean;
  usar_llamada: boolean;
  espera_whatsapp_seg: number;
  espera_llamada_seg: number;
  usa_segundo_responsable: boolean;
  accion_sin_respuesta: AccionSinRespuesta;
  tratamiento_rechazo: TratamientoRechazo;
  exigir_autorizacion_previa: boolean;
  tipos_exigidos: string[];
  emergencia_habilitada: boolean;
  emergencia_ingreso_inmediato: boolean;
  emergencia_instrucciones: string | null;
  emergencia_contactos: ContactoEmergencia[];
  instrucciones_guardia: string | null;
  version: number;
  actualizado_en: string;
}

export type UpdateConfigAcceso = Partial<
  Omit<ConfigAcceso, 'condominio_id' | 'version' | 'actualizado_en'>
> & { motivo_cambio: string };

export interface ConfigAccesoGuardia {
  accion_sin_respuesta: AccionSinRespuesta;
  tratamiento_rechazo: TratamientoRechazo;
  usa_segundo_responsable: boolean;
  emergencia_ingreso_inmediato: boolean;
  exigir_autorizacion_previa: boolean;
  tipos_exigidos: string[];
  instrucciones_guardia: string | null;
  emergencia_habilitada: boolean;
  emergencia_instrucciones: string | null;
  emergencia_contactos: ContactoEmergencia[];
}

export interface CasaContacto {
  id: number;
  id_casa: number;
  nombre: string;
  telefono: string;
  rol: 'PRINCIPAL' | 'SEGUNDO';
}

export interface PersonaContacto {
  nombre: string;
  telefono: string | null;
  email: string | null;
  /** Ej.: "Residente · Dueño", "Hijo de Ana Pérez", "Contacto designado". */
  relacion: string;
  id_residente: number | null;
  rol_responsable: 'PRINCIPAL' | 'SEGUNDO' | null;
  id_contacto: number | null;
  /** true si es principal solo porque el sistema lo eligió (dueño de la casa), sin designación explícita. */
  automatico: boolean;
}

export interface DirectorioCasa {
  casa: { id: number; direccion: string };
  personas: PersonaContacto[];
}

export type EstadoSolicitud =
  | 'PENDIENTE'
  | 'AUTORIZADA'
  | 'RECHAZADA'
  | 'SIN_RESPUESTA'
  | 'EXCEPCION'
  | 'DENEGADA'
  | 'INGRESADA'
  | 'CANCELADA';

export interface CrearSolicitud {
  id_casa: number;
  tipo_visita: TipoVisita;
  nombre_visita?: string;
  rut?: string;
  patente?: string;
  tipo_vehiculo?: string;
  codigo_qr?: string;
  es_emergencia?: boolean;
  motivo_emergencia?: string;
}

export interface VistaGuardia {
  id: number;
  estado: EstadoSolicitud;
  es_emergencia: boolean;
  visitante: {
    nombre: string | null;
    rut: string | null;
    patente: string | null;
    tipo_vehiculo: string | null;
    tipo_visita: string;
  };
  vivienda: { id_casa: number | null; descripcion: string };
  responsable_principal: { nombre: string; telefono: string } | null;
  segundo_responsable: { nombre: string; telefono: string } | null;
  estado_notificacion: {
    destinatario: 'PRINCIPAL' | 'SEGUNDO';
    estado: string;
    error: string | null;
    actualizado_en: string;
  }[];
  estado_autorizacion: {
    estado: EstadoSolicitud;
    via: string | null;
    autorizado_por: string | null;
    motivo: string | null;
    decidido_en: string | null;
  };
  tiempo_transcurrido_seg: number;
  segundos_restantes_paso: number | null;
  proxima_accion: { codigo: string; texto: string };
  acciones_permitidas: string[];
  instrucciones_guardia: string | null;
  protocolo_emergencia: {
    instrucciones: string | null;
    contactos: ContactoEmergencia[];
  } | null;
  creado_en: string;
}

export interface SolicitudResumen {
  id: number;
  estado: EstadoSolicitud;
  tipo_visita: string;
  nombre_visita: string | null;
  lugar_destino: string;
  es_emergencia: boolean;
  via_autorizacion: string | null;
  autorizado_por_texto: string | null;
  decision_motivo: string | null;
  decidido_por_rol: string | null;
  guardia_nombre: string | null;
  alerta_admin: boolean;
  creado_en: string;
  decidido_en: string | null;
}

export interface EventoAcceso {
  id: string;
  tipo: string;
  actor_tipo: string;
  actor_nombre: string | null;
  motivo: string | null;
  detalle: Record<string, unknown> | null;
  fecha: string;
}

export interface SolicitudDetalle extends SolicitudResumen {
  plan: string[];
  notificaciones: {
    id: number;
    destinatario: string;
    nombre_destinatario: string | null;
    telefono: string;
    estado: string;
    error: string | null;
    informativa: boolean;
  }[];
  eventos: EventoAcceso[];
}

export interface CambioConfig {
  id: number;
  fecha: string;
  usuario: string | null;
  detalle: {
    motivo: string;
    version_nueva: number;
    cambios: Record<string, { antes: unknown; despues: unknown }>;
  };
}

@Injectable({ providedIn: 'root' })
export class AccesoService {
  private admin = `${environment.apiUrl}/acceso/admin`;
  private guardia = `${environment.apiUrl}/acceso/guardia`;

  constructor(private http: HttpClient) {}

  // ── administrador ──
  getConfig(): Observable<ConfigAcceso> {
    return this.http.get<ConfigAcceso>(`${this.admin}/config`);
  }
  updateConfig(dto: UpdateConfigAcceso): Observable<ConfigAcceso> {
    return this.http.put<ConfigAcceso>(`${this.admin}/config`, dto);
  }
  historialConfig(): Observable<CambioConfig[]> {
    return this.http.get<CambioConfig[]>(`${this.admin}/config/historial`);
  }
  contactos(idCasa?: number): Observable<CasaContacto[]> {
    let params = new HttpParams();
    if (idCasa) params = params.set('id_casa', idCasa);
    return this.http.get<CasaContacto[]>(`${this.admin}/contactos`, { params });
  }
  directorioCasa(idCasa: number): Observable<DirectorioCasa> {
    return this.http.get<DirectorioCasa>(`${this.admin}/contactos/casa/${idCasa}/directorio`);
  }
  guardarContacto(dto: {
    id_residente?: number;
    id_casa: number;
    nombre: string;
    telefono: string;
    rol: 'PRINCIPAL' | 'SEGUNDO';
  }): Observable<CasaContacto> {
    return this.http.post<CasaContacto>(`${this.admin}/contactos`, dto);
  }
  quitarContacto(id: number) {
    return this.http.delete(`${this.admin}/contactos/${id}`);
  }
  historial(f: { estado?: string; desde?: string; hasta?: string } = {}): Observable<SolicitudResumen[]> {
    let params = new HttpParams();
    for (const [k, v] of Object.entries(f)) if (v) params = params.set(k, v);
    return this.http.get<SolicitudResumen[]>(`${this.admin}/solicitudes`, { params });
  }
  excepciones(): Observable<any[]> {
    return this.http.get<any[]>(`${this.admin}/solicitudes/excepciones`);
  }
  alertas(): Observable<{ id: number; estado: string; lugar_destino: string; nombre_visita: string | null; creado_en: string }[]> {
    return this.http.get<any[]>(`${this.admin}/solicitudes/alertas`);
  }
  detalle(id: number): Observable<SolicitudDetalle> {
    return this.http.get<SolicitudDetalle>(`${this.admin}/solicitudes/${id}`);
  }
  decidir(id: number, decision: 'AUTORIZAR' | 'DENEGAR', motivo: string) {
    return this.http.post<SolicitudDetalle>(`${this.admin}/solicitudes/${id}/decision`, { decision, motivo });
  }

  // ── guardia ──
  configGuardia(): Observable<ConfigAccesoGuardia> {
    return this.http.get<ConfigAccesoGuardia>(`${this.guardia}/config`);
  }
  crear(dto: CrearSolicitud): Observable<VistaGuardia> {
    return this.http.post<VistaGuardia>(`${this.guardia}/solicitudes`, dto);
  }
  activas(): Observable<VistaGuardia[]> {
    return this.http.get<VistaGuardia[]>(`${this.guardia}/solicitudes/activas`);
  }
  registrarLlamada(
    id: number,
    dto: { contacto: 'PRINCIPAL' | 'SEGUNDO'; resultado: 'AUTORIZO' | 'RECHAZO' | 'NO_CONTESTO' | 'NUMERO_INVALIDO'; observacion?: string },
  ): Observable<VistaGuardia> {
    return this.http.post<VistaGuardia>(`${this.guardia}/solicitudes/${id}/llamada`, dto);
  }
  reenviarWhatsapp(id: number) {
    return this.http.post<VistaGuardia & { ok: boolean }>(`${this.guardia}/solicitudes/${id}/reenviar-whatsapp`, {});
  }
  denegar(id: number, motivo: string) {
    return this.http.post<VistaGuardia>(`${this.guardia}/solicitudes/${id}/denegar`, { motivo });
  }
  cancelar(id: number, motivo: string) {
    return this.http.post<VistaGuardia>(`${this.guardia}/solicitudes/${id}/cancelar`, { motivo });
  }
  excepcion(id: number, motivo: string) {
    return this.http.post<VistaGuardia>(`${this.guardia}/solicitudes/${id}/excepcion`, { motivo });
  }
  confirmarIngreso(id: number) {
    return this.http.post<VistaGuardia>(`${this.guardia}/solicitudes/${id}/confirmar-ingreso`, {});
  }
}
