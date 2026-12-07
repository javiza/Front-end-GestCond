import { HttpClient } from "@angular/common/http";
import { Injectable } from "@angular/core";
import { Observable, Subject, tap } from "rxjs";
import { environment } from "src/environments/environment";

export interface LoginResponse {
  access_token: string;
  user: {
    id: number;
    id_guardia?: number | null; 
    nombre: string;             
    email: string;
    rol: 'administrador' | 'guardia' | 'locatario' | 'super_admin';
    condominio_id?: number | null;
    condominio_nombre?: string | null;
  };
}

export interface RegistroCondominioPayload {
  nombre: string;
  rut: string;
  correo: string;
  tipo_via: string;
  calle: string;
  numero: string;
  comuna: string;
  ciudad: string;
  region: string;
  pais: string;
  admin_nombre: string;
  admin_rut: string;
  admin_email: string;
  admin_password: string;
  modalidad?: 'TRIAL' | 'PAGAR_AHORA';
}

export interface RegistroCondominioResponse extends LoginResponse {
  condominio: { id: number; nombre: string; slug: string };
  suscripcion?: {
    estado: string;
    modalidad: 'TRIAL' | 'PAGAR_AHORA';
    dias_trial: number;
    precio_mensual: number | null;
    /** true cuando el cobro está activo: hay que llevar al administrador a registrar su tarjeta. */
    requiere_tarjeta: boolean;
  };
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private apiUrl = `${environment.apiUrl}/auth`;

  private cambios = new Subject<void>();
  /** Avisa cuando cambian los datos de la sesión (p. ej. el nombre, desde "Mi cuenta"). */
  readonly sesionCambiada$ = this.cambios.asObservable();

  constructor(private http: HttpClient) {}

  // Login: obtiene el token y datos del usuario
  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, { email, password });
  }

  // Registro de un nuevo condominio + su administrador (devuelve sesión iniciada)
  registrarCondominio(data: RegistroCondominioPayload): Observable<RegistroCondominioResponse> {
    return this.http.post<RegistroCondominioResponse>(`${this.apiUrl}/registro-condominio`, data);
  }

  // Guarda la sesión con todos los campos, incluido id_guardia
  saveSession(res: LoginResponse) {
    localStorage.setItem('token', res.access_token);
    localStorage.setItem('user', JSON.stringify(res.user));
    this.cambios.next();
  }

  // Tras editar la cuenta el servidor entrega un token nuevo (el anterior queda revocado)
  renovarSesion(token: string, datos: { nombre: string; email: string }) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify({ ...this.getUser(), ...datos }));
    this.cambios.next();
  }

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('sentri_tipo_unidad');
    this.cambios.next();
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  getUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  getUserId(): number {
    const token = this.getToken();
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        if (payload?.sub) {
          return Number(payload.sub);
        }
      } catch (e) {
        console.warn('Error al decodificar el token JWT:', e);
      }
    }
    const user = this.getUser();
    return user?.id ? Number(user.id) : 0;
  }

  // Ahora devuelve el nombre real (campo nombre)
  getUserName(): string {
    const user = this.getUser();
    return user?.nombre || '';
  }

  // Nombre del condominio de la sesión (puede faltar en sesiones iniciadas antes de esta mejora)
  getCondominioNombre(): string {
    return this.getUser()?.condominio_nombre || '';
  }

  // Pide el perfil al servidor y completa el nombre del condominio en la sesión guardada.
  // Cubre a quien ya tenía la sesión abierta cuando se agregó el nombre al login.
  refreshPerfil(): Observable<{ condominio_nombre?: string | null }> {
    return this.http.get<{ condominio_nombre?: string | null }>(`${this.apiUrl}/me`).pipe(
      tap((perfil) => {
        const user = this.getUser();
        if (user && perfil?.condominio_nombre) {
          user.condominio_nombre = perfil.condominio_nombre;
          localStorage.setItem('user', JSON.stringify(user));
        }
      })
    );
  }

  // NUEVO: obtener id_guardia directamente
  getGuardiaId(): number | null {
    const user = this.getUser();
    return user?.id_guardia ?? null;
  }
}