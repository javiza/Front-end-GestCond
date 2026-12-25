import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, catchError, map, of, tap } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Router } from '@angular/router';
import { EstadoTurno, TurnoActualService } from 'src/app/features/guardia/services/turno-actual.service';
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
  private evaluados = new Set<string>();

  private turno: EstadoTurno | null = null;

  constructor(
    private http: HttpClient,
    private auth: AuthService,
    private router: Router,
    turnoActual: TurnoActualService,
  ) {
    turnoActual.estado$.subscribe((e) => (this.turno = e));
    this.auth.sesionCambiada$.subscribe(() => {
      if (!this.auth.isLoggedIn()) {
        this.panel.next(false);
        this.tour.next(false);
      }
    });
  }

  /** Rol que decide qué ayuda se muestra; sin sesión, la ayuda general de ingreso. */
  rol(): RolAyuda {
    const rol = this.auth.isLoggedIn() ? this.auth.getRol() : null;
    if (rol === 'guardia') return this.esGuardiaDeRonda() ? 'guardia_ronda' : 'guardia';
    return rol === 'administrador' || rol === 'locatario' || rol === 'super_admin' ? rol : 'publico';
  }

  /** En la pantalla de ronda, o asignado a las rondas sin turno propio (aunque esté en otra pantalla). */
  private esGuardiaDeRonda(): boolean {
    if (this.router.url.startsWith('/ronda-guardia')) return true;
    return !!this.turno && !this.turno.turno && !!this.turno.turnoRonda;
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
    const rol = this.rol();
    const clave = this.clave(id, rol);
    if (this.evaluados.has(clave) || this.copiaLocal(clave)) return of(false);
    const url = rol === 'guardia_ronda' ? `${this.api}?recorrido=ronda` : this.api;
    return this.http.get<EstadoTutorial>(url).pipe(
      tap((e) => {
        // Solo se deja de consultar si ya lo vio: un lanzamiento cancelado debe poder repetirse.
        if (!e.visto) return;
        this.evaluados.add(clave);
        this.guardarCopiaLocal(clave);
      }),
      map((e) => !e.visto),
      // Si el servidor no responde no se molesta a nadie: se volverá a intentar en la próxima carga.
      catchError(() => of(false)),
    );
  }

  /** Deja constancia (en el servidor y en este navegador) de que la persona vio u omitió el tutorial. */
  marcarVisto(estado: 'completado' | 'omitido', rol: RolAyuda = this.rol()): void {
    const id = this.auth.getUser()?.id;
    if (!id) return;
    const clave = this.clave(id, rol);
    this.guardarCopiaLocal(clave);
    this.evaluados.add(clave);
    const cuerpo = rol === 'guardia_ronda' ? { estado, recorrido: 'ronda' } : { estado };
    this.http.post<EstadoTutorial>(this.api, cuerpo).subscribe({ error: () => undefined });
  }

  private clave(id: number, rol: RolAyuda): string {
    const sufijo = rol === 'guardia_ronda' ? ':ronda' : '';
    return `sentri_tutorial_${TUTORIAL_VERSION}${sufijo}_${id}`;
  }
  private copiaLocal(clave: string): boolean {
    try { return localStorage.getItem(clave) === '1'; } catch { return false; }
  }
  private guardarCopiaLocal(clave: string): void {
    try { localStorage.setItem(clave, '1'); } catch { /* sin almacenamiento: se confía en el servidor */ }
  }
}
