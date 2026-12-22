import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, catchError, map, of, tap } from 'rxjs';
import { environment } from 'src/environments/environment';
import { AuthService } from '../auth/auth.service';
import { RolAyuda, RUTA_INICIO_ROL, TUTORIAL_VERSION } from './ayuda-contenido';

export interface EstadoTutorial {
  version_vigente: string;
  visto: boolean;
  estado: 'completado' | 'omitido' | null;
  visto_en: string | null;
}

/**
 * Estado de la ayuda: panel de preguntas y tutorial guiado.
 * Que alguien ya vio el tutorial se recuerda en el servidor (por usuario y versión), así no reaparece
 * al entrar desde otro equipo. El navegador guarda solo una copia para no consultar en cada pantalla.
 */
@Injectable({ providedIn: 'root' })
export class AyudaService {
  private api = `${environment.apiUrl}/cuenta/tutorial`;

  private panel = new BehaviorSubject<boolean>(false);
  private tour = new BehaviorSubject<boolean>(false);
  readonly panelAbierto$ = this.panel.asObservable();
  readonly tourActivo$ = this.tour.asObservable();

  /** Usuario cuyo estado ya se consultó en esta carga de la app (se vuelve a consultar al cambiar de usuario). */
  private evaluadoUsuarioId: number | null = null;

  constructor(private http: HttpClient, private auth: AuthService) {
    this.auth.sesionCambiada$.subscribe(() => {
      if (this.auth.getUser()?.id !== this.evaluadoUsuarioId) this.evaluadoUsuarioId = null;
      if (!this.auth.isLoggedIn()) {
        this.panel.next(false);
        this.tour.next(false);
      }
    });
  }

  /** Rol que decide qué ayuda se muestra; sin sesión, la ayuda general de ingreso. */
  rol(): RolAyuda {
    const rol = this.auth.isLoggedIn() ? this.auth.getRol() : null;
    return rol === 'administrador' || rol === 'guardia' || rol === 'locatario' || rol === 'super_admin' ? rol : 'publico';
  }

  /** Pantalla principal del rol actual (null sin sesión). */
  rutaInicio(): string | null {
    const rol = this.rol();
    return rol === 'publico' ? null : RUTA_INICIO_ROL[rol];
  }

  get panelAbierto(): boolean { return this.panel.value; }
  get tourActivo(): boolean { return this.tour.value; }

  abrirPanel(): void { this.panel.next(true); }
  cerrarPanel(): void { this.panel.next(false); }
  alternarPanel(): void { this.panel.next(!this.panel.value); }

  iniciarTour(): void {
    this.panel.next(false);
    this.tour.next(true);
  }
  terminarTour(): void { this.tour.next(false); }

  /** ¿Hay que lanzar el tutorial solo? Solo la primera vez de cada persona (por versión del tutorial). */
  debeLanzarseSolo(): Observable<boolean> {
    const id = this.auth.getUser()?.id;
    if (!this.auth.isLoggedIn() || !id || this.rol() === 'publico') return of(false);
    if (this.evaluadoUsuarioId === id || this.copiaLocal(id)) return of(false);
    return this.http.get<EstadoTutorial>(this.api).pipe(
      tap((e) => {
        this.evaluadoUsuarioId = id;
        if (e.visto) this.guardarCopiaLocal(id);
      }),
      map((e) => !e.visto),
      // Si el servidor no responde no se molesta a nadie: se volverá a intentar en la próxima carga.
      catchError(() => of(false)),
    );
  }

  /** Deja constancia (en el servidor y en este navegador) de que la persona vio u omitió el tutorial. */
  marcarVisto(estado: 'completado' | 'omitido'): void {
    const id = this.auth.getUser()?.id;
    if (!id) return;
    this.guardarCopiaLocal(id);
    this.evaluadoUsuarioId = id;
    this.http.post<EstadoTutorial>(this.api, { estado }).subscribe({ error: () => undefined });
  }

  private clave(id: number): string { return `sentri_tutorial_${TUTORIAL_VERSION}_${id}`; }
  private copiaLocal(id: number): boolean {
    try { return localStorage.getItem(this.clave(id)) === '1'; } catch { return false; }
  }
  private guardarCopiaLocal(id: number): void {
    try { localStorage.setItem(this.clave(id), '1'); } catch { /* sin almacenamiento: se confía en el servidor */ }
  }
}
