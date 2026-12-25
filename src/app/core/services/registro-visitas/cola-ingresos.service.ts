import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BehaviorSubject, timeout } from 'rxjs';
import { mensajeError } from 'src/app/shared/utils/errores';
import { AuthService } from '../auth/auth.service';
import { RegistroVisitasService } from './registro-visitas.service';

const CLAVE = 'sentri_cola_ingresos';
const REINTENTO_MS = 30_000;
/** El servidor contestó y no acepta el ingreso: reintentar no lo arregla. */
const RECHAZOS = [400, 403, 404, 409];

export interface IngresoPendiente {
  duenio: string;
  body: any;
  /** Motivo del rechazo del servidor; mientras exista no se reintenta. */
  error?: string;
}

/** Ingresos anotados sin señal: se guardan en el equipo y se envían al recuperarla. */
@Injectable({ providedIn: 'root' })
export class ColaIngresosService {
  private readonly cambios = new BehaviorSubject<IngresoPendiente[]>([]);
  /** Pendientes del usuario con la sesión abierta. */
  readonly pendientes$ = this.cambios.asObservable();
  private enviando = false;

  constructor(
    private registros: RegistroVisitasService,
    private auth: AuthService,
  ) {
    window.addEventListener('online', () => this.enviar());
    registros.reconectado$?.subscribe(() => this.enviar());
    auth.sesionCambiada$?.subscribe(() => this.enviar());
    setInterval(() => this.enviar(), REINTENTO_MS);
    setTimeout(() => this.enviar(), 0);
  }

  /** false si el equipo no pudo guardarlo: el formulario no se debe vaciar. */
  encolar(body: any): boolean {
    const resto = this.leer().filter((p) => p.body.clave_envio !== body.clave_envio);
    const ok = this.guardar([...resto, { duenio: this.duenio(), body }]);
    this.publicar();
    return ok;
  }

  descartar(clave: string): void {
    this.guardar(this.leer().filter((p) => p.body.clave_envio !== clave));
    this.publicar();
  }

  reintentar(clave: string): void {
    this.cambiar(clave, { error: undefined });
    this.enviar();
  }

  /** Envía de a uno y en orden; ante un fallo de red se detiene y reintenta más tarde. */
  enviar(): void {
    this.publicar();
    if (this.enviando || !this.auth.isLoggedIn()) return;
    const siguiente = this.cambios.value.find((p) => !p.error);
    if (!siguiente) return;
    const clave = siguiente.body.clave_envio;
    this.enviando = true;
    this.registros.crearRegistro(siguiente.body).pipe(timeout(20_000)).subscribe({
      next: () => {
        this.enviando = false;
        this.descartar(clave);
        this.enviar();
      },
      error: (e: HttpErrorResponse) => {
        this.enviando = false;
        if (!RECHAZOS.includes(e.status)) return;
        this.cambiar(clave, { error: mensajeError(e, 'El servidor rechazó el ingreso.') });
        this.enviar();
      },
    });
  }

  private cambiar(clave: string, datos: Partial<IngresoPendiente>): void {
    this.guardar(this.leer().map((p) => (p.body.clave_envio === clave ? { ...p, ...datos } : p)));
    this.publicar();
  }

  private publicar(): void {
    const mios = this.auth.isLoggedIn() ? this.leer().filter((p) => p.duenio === this.duenio()) : [];
    this.cambios.next(mios);
  }

  private duenio(): string {
    const u = this.auth.getUser();
    return `${u?.id}:${u?.condominio_id}`;
  }

  private leer(): IngresoPendiente[] {
    try {
      return JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
    } catch {
      return [];
    }
  }

  private guardar(lista: IngresoPendiente[]): boolean {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(lista));
      return true;
    } catch {
      return false;
    }
  }
}
