import { HttpClient, HttpErrorResponse } from "@angular/common/http";
import { Capacitor } from "@capacitor/core";
import { Injectable, inject } from "@angular/core";
import { RevocacionService } from "./revocacion.service";
import { Observable, Subject, tap, firstValueFrom, catchError, of, timeout } from "rxjs";
import { environment } from "src/environments/environment";
import { TokenNativoService } from "./token-nativo.service";

export interface LoginResponse {
  /** Solo llega en la app nativa. En la web el token viaja en una cookie httpOnly y el JS nunca lo ve. */
  access_token?: string;
  /** Vencimiento de la sesión (ms epoch). */
  expira_en?: number | null;
  /** Solo sirve para completar más tarde un cierre de sesión hecho sin señal. */
  token_revocacion?: string;
  user: {
    id: number;
    id_guardia?: number | null; 
    nombre: string;             
    email: string;
    rol: 'administrador' | 'guardia' | 'locatario' | 'super_admin';
    condominio_id?: number | null;
    condominio_nombre?: string | null;
    /** Solo si la persona pertenece a más de un condominio. */
    condominios?: { id: number; nombre: string }[];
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
  /** Aceptación del tratamiento de datos personales (obligatoria). */
  acepta_tratamiento_datos: boolean;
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
  private revocacion = inject(RevocacionService);
  private apiUrl = `${environment.apiUrl}/auth`;

  private cambios = new Subject<void>();
  /** Avisa cuando cambian los datos de la sesión (p. ej. el nombre, desde "Mi cuenta"). */
  readonly sesionCambiada$ = this.cambios.asObservable();

  constructor(private http: HttpClient, private tokenNativo: TokenNativoService) {
    // Sesiones antiguas: el token ya no se guarda en el navegador. Se descarta el que haya quedado.
    if (!this.esNativo()) {
      localStorage.removeItem('token');
      if (localStorage.getItem('user') && !localStorage.getItem('sesion_exp')) {
        localStorage.removeItem('user'); // sin cookie de sesión: hay que iniciar sesión de nuevo
      }
    }
  }

  /**
   * Web: la sesión es una cookie `httpOnly` (inaccesible para JavaScript, resiste XSS).
   * App nativa (Capacitor): las cookies entre sitios no son confiables, así que usa el token con Bearer,
   * guardado en el almacén seguro del teléfono (Keychain / Keystore).
   */
  esNativo(): boolean {
    return Capacitor.isNativePlatform();
  }

  /**
   * Se ejecuta antes de mostrar la app. Recupera el token nativo si corresponde y valida
   * la sesión contra /auth/me; los datos de localStorage nunca se consideran autoridad.
   */
  async inicializar(): Promise<void> {
    if (this.esNativo()) await this.tokenNativo.cargar(!!this.getUser());
    if (!this.getUser() || (this.esNativo() && !this.getToken())) return;
    await firstValueFrom(
      this.refreshPerfil().pipe(
        timeout({ first: 5000 }),
        catchError((error: unknown) => {
          // Solo una respuesta explícita de autenticación inválida borra la sesión local.
          // Un corte temporal de red no debe bloquear el arranque ni expulsar al usuario.
          if (error instanceof HttpErrorResponse && [401, 403].includes(error.status)) {
            this.limpiarLocal();
            this.cambios.next();
          }
          return of(null);
        }),
      ),
    );
  }

  // Login: el servidor fija la cookie de sesión y devuelve los datos del usuario
  login(email: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/login`, { email, password });
  }

  // Quien tiene casa en más de un condominio elige en cuál trabajar; el servidor emite una sesión nueva
  cambiarCondominio(condominioId: number): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${this.apiUrl}/cambiar-condominio`, { condominio_id: condominioId })
      .pipe(
        tap((res) => {
          this.saveSession(res);
          // el nombre de las unidades (casas/departamentos) es de cada condominio
          localStorage.removeItem('sentri_tipo_unidad');
        }),
      );
  }

  // Registro de un nuevo condominio + su administrador (devuelve sesión iniciada)
  registrarCondominio(data: RegistroCondominioPayload): Observable<RegistroCondominioResponse> {
    return this.http.post<RegistroCondominioResponse>(`${this.apiUrl}/registro-condominio`, data);
  }

  // Guarda solo datos de pantalla (nombre, rol...) y el vencimiento; el token NO se guarda en la web
  saveSession(res: LoginResponse) {
    if (this.esNativo() && res.access_token) void this.tokenNativo.guardar(res.access_token);
    this.revocacion.olvidarUsuario(res.user.id);
    this.guardarRevocacion(res.token_revocacion);
    localStorage.setItem('user', JSON.stringify(res.user));
    this.guardarVencimiento(res.expira_en);
    this.cambios.next();
  }

  // Tras editar la cuenta el servidor entrega un token nuevo (el anterior queda revocado)
  renovarSesion(res: { access_token?: string; expira_en?: number | null; token_revocacion?: string }, datos: { nombre: string; email: string }) {
    if (this.esNativo() && res.access_token) void this.tokenNativo.guardar(res.access_token);
    this.guardarRevocacion(res.token_revocacion);
    localStorage.setItem('user', JSON.stringify({ ...this.getUser(), ...datos }));
    this.guardarVencimiento(res.expira_en);
    this.cambios.next();
  }

  logout() {
    const habiaSesion = !!this.getUser();
    // Se anota antes de enviar: si no hay señal (o se cierra la app) se reintenta después
    const uid = this.getUser()?.id;
    const token = localStorage.getItem('sentri_revocacion');
    const pendiente = uid && token ? { uid, token } : null;
    if (pendiente) this.revocacion.anotar(pendiente);
    // El interceptor adjunta cookie web o Bearer nativo. Se envía antes de borrar el token
    // para que el backend pueda incrementar token_version y revocar sesiones copiadas.
    if (habiaSesion) {
      this.http.post(`${this.apiUrl}/logout`, {}).subscribe({
        next: () => pendiente && this.revocacion.quitar(pendiente.token),
        error: () => pendiente && this.revocacion.programar(),
      });
    }
    this.limpiarLocal();
    this.cambios.next();
  }

  private limpiarLocal() {
    if (this.esNativo()) void this.tokenNativo.borrar();
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('sesion_exp');
    localStorage.removeItem('sentri_turno');
    localStorage.removeItem('sentri_revocacion');
    localStorage.removeItem('sentri_tipo_unidad');
  }

  private guardarRevocacion(token?: string) {
    if (token) localStorage.setItem('sentri_revocacion', token);
  }

  private guardarVencimiento(exp?: number | null) {
    if (exp) localStorage.setItem('sesion_exp', String(exp));
    else localStorage.removeItem('sesion_exp');
  }

  /** Solo existe en la app nativa. En la web siempre es null (el token no es legible). */
  getToken(): string | null {
    return this.esNativo() ? this.tokenNativo.obtener() : null;
  }

  getUser() {
    const user = localStorage.getItem('user');
    try {
      return user ? JSON.parse(user) : null;
    } catch {
      return null;
    }
  }

  getRol(): string | null {
    return this.getUser()?.rol ?? null;
  }

  /** ¿Hay una sesión vigente? (el servidor igual la valida en cada petición) */
  isLoggedIn(): boolean {
    if (!this.getUser()) return false;
    if (this.esNativo() && !this.getToken()) return false;
    const exp = Number(localStorage.getItem('sesion_exp'));
    if (exp && exp < Date.now()) {
      this.limpiarLocal();
      return false;
    }
    return this.esNativo() ? true : exp > 0;
  }

  getUserId(): number {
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