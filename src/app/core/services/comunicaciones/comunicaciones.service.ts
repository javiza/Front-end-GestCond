import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export type Seguridad = 'SSL' | 'STARTTLS' | 'NINGUNA';
export type Canal = 'EMAIL' | 'WHATSAPP';

export interface ConfigCorreo {
  email_activo: boolean;
  smtp_host: string | null;
  smtp_puerto: number;
  smtp_seguridad: Seguridad;
  smtp_usuario: string | null;
  tiene_smtp_password: boolean;
  remitente_nombre: string | null;
  remitente_email: string | null;
  responder_a: string | null;
  firma: string | null;
  imap_activo: boolean;
  imap_host: string | null;
  imap_puerto: number;
  imap_seguridad: Seguridad;
  imap_usuario: string | null;
  tiene_imap_password: boolean;
  imap_carpeta: string;
  imap_ultima_sync: string | null;
  imap_ultimo_error: string | null;
}

export interface ConfigWhatsApp {
  wa_activo: boolean;
  wa_phone_number_id: string | null;
  wa_business_account_id: string | null;
  wa_numero_visible: string | null;
  tiene_wa_token: boolean;
  tiene_wa_app_secret: boolean;
  wa_verify_token: string | null;
  wa_plantilla: string | null;
  wa_plantilla_idioma: string;
  webhook_url: string;
}

export interface ConfigComunicaciones {
  correo: ConfigCorreo;
  whatsapp: ConfigWhatsApp;
}

export interface Mensaje {
  id: number;
  canal: Canal;
  direccion: 'ENTRANTE' | 'SALIENTE';
  contraparte: string;
  contraparte_nombre: string | null;
  asunto: string | null;
  cuerpo: string;
  estado: string;
  error: string | null;
  leido: boolean;
  fecha: string;
}

export interface Bandeja {
  total: number;
  sin_leer: number;
  mensajes: Mensaje[];
}

@Injectable({ providedIn: 'root' })
export class ComunicacionesService {
  private api = `${environment.apiUrl}/comunicaciones/admin`;

  constructor(private http: HttpClient) {}

  config(): Observable<ConfigComunicaciones> {
    return this.http.get<ConfigComunicaciones>(`${this.api}/config`);
  }

  guardarCorreo(datos: Record<string, unknown>): Observable<ConfigComunicaciones> {
    return this.http.put<ConfigComunicaciones>(`${this.api}/correo`, datos);
  }

  guardarWhatsApp(datos: Record<string, unknown>): Observable<ConfigComunicaciones> {
    return this.http.put<ConfigComunicaciones>(`${this.api}/whatsapp`, datos);
  }

  probarCorreo(destinatario: string): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(`${this.api}/correo/probar`, { destinatario });
  }

  probarEntrada(): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(`${this.api}/correo/probar-entrada`, {});
  }

  probarWhatsApp(telefono: string): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(`${this.api}/whatsapp/probar`, { telefono });
  }

  mensajes(canal: Canal | '', offset = 0): Observable<Bandeja> {
    let params = new HttpParams().set('limit', 30).set('offset', offset);
    if (canal) params = params.set('canal', canal);
    return this.http.get<Bandeja>(`${this.api}/mensajes`, { params });
  }

  sincronizar(): Observable<{ nuevos: number }> {
    return this.http.post<{ nuevos: number }>(`${this.api}/mensajes/sincronizar`, {});
  }

  marcarLeido(id: number): Observable<unknown> {
    return this.http.post(`${this.api}/mensajes/${id}/leido`, {});
  }

  responder(id: number, texto: string): Observable<unknown> {
    return this.http.post(`${this.api}/mensajes/${id}/responder`, { texto });
  }

  nuevoCorreo(para: string, asunto: string, texto: string): Observable<unknown> {
    return this.http.post(`${this.api}/mensajes/correo`, { para, asunto, texto });
  }
}
