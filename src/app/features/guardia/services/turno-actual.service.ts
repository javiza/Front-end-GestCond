import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { Guardia, Turno, TurnosService } from 'src/app/core/services/turnos/turnos.service';

/** Estado del turno del guardia que tiene la sesión abierta. */
export interface EstadoTurno {
  /** false hasta que llega la primera respuesta del servidor. */
  cargado: boolean;
  guardia: Guardia | null;
  /** Turno en curso (sin observación de término) o null si no ha iniciado. */
  turno: Turno | null;
  /** Turno en curso donde este guardia es el de ronda. */
  turnoRonda?: Turno | null;
  /** Turno en curso donde figura de apoyo (sin ser el de ronda). */
  turnoApoyo?: Turno | null;
}

/** Copia local del turno en curso, para no dejar al guardia "sin turno" al abrir la app sin señal. */
const CLAVE_TURNO = 'sentri_turno';
const VIGENCIA_COPIA_MS = 24 * 60 * 60 * 1000;

@Injectable({ providedIn: 'root' })
export class TurnoActualService {
  private estado = new BehaviorSubject<EstadoTurno>({
    cargado: false,
    guardia: null,
    turno: null,
  });
  readonly estado$ = this.estado.asObservable();

  constructor(
    private turnosService: TurnosService,
    private authService: AuthService,
  ) {
    // al cerrar sesión no queda el estado del guardia anterior
    authService.sesionCambiada$?.subscribe(() => {
      if (!authService.isLoggedIn()) this.estado.next({ cargado: false, guardia: null, turno: null });
    });
    // al volver la señal se confirma el turno con el servidor
    window.addEventListener('online', () => {
      if (authService.isLoggedIn() && authService.getGuardiaId() != null) this.refrescar();
    });
  }

  /** Consulta al servidor si el guardia tiene un turno abierto. */
  refrescar(): void {
    const idGuardia = this.authService.getGuardiaId();

    this.turnosService.getTurnos(true).subscribe({
      next: (turnos) => {
        const turno =
          turnos.find(
            (t) =>
              !t.observacion_termino &&
              (idGuardia == null || t.guardia?.id === idGuardia),
          ) ?? null;
        const turnoRonda =
          idGuardia == null
            ? null
            : (turnos.find(
                (t) => !t.observacion_termino && t.guardia?.id !== idGuardia && t.ids_presentes?.includes(idGuardia),
              ) ?? null);
        const turnoApoyo =
          idGuardia == null
            ? null
            : (turnos.find(
                (t) =>
                  !t.observacion_termino &&
                  t.guardias_apoyo?.some((g) => g.id === idGuardia) &&
                  !t.ids_presentes?.includes(idGuardia),
              ) ?? null);
        const nuevo: EstadoTurno = {
          cargado: true,
          turnoApoyo,
          turnoRonda,
          guardia: turno?.guardia
            ? { id: turno.guardia.id, nombre: turno.guardia.nombre }
            : null,
          turno,
        };
        this.guardarCopia(nuevo);
        this.estado.next(nuevo);
      },
      error: (err) => {
        // sin señal con un turno en curso: se conserva lo último que se sabía
        if (this.estado.value.turno || this.estado.value.turnoRonda) return;
        // la copia solo sirve si el servidor no respondió o falló; un rechazo (401, 403) no
        const sinRespuesta = err?.status === 0 || err?.status >= 500;
        this.estado.next(
          (sinRespuesta && this.leerCopia()) || { cargado: true, guardia: null, turno: null },
        );
      },
    });
  }

  /** Se llama al cerrar el turno: la copia local ya no vale aunque no se pueda volver a consultar. */
  olvidar(): void {
    localStorage.removeItem(CLAVE_TURNO);
    this.estado.next({ cargado: true, guardia: null, turno: null });
  }

  private guardarCopia(estado: EstadoTurno): void {
    try {
      if (!estado.turno && !estado.turnoRonda) {
        localStorage.removeItem(CLAVE_TURNO);
        return;
      }
      localStorage.setItem(
        CLAVE_TURNO,
        JSON.stringify({ duenio: this.duenio(), guardado: Date.now(), estado }),
      );
    } catch {
      /* sin almacenamiento disponible: se sigue sin copia */
    }
  }

  private leerCopia(): EstadoTurno | null {
    try {
      const copia = JSON.parse(localStorage.getItem(CLAVE_TURNO) ?? 'null');
      if (!copia || copia.duenio !== this.duenio()) return null;
      if (Date.now() - copia.guardado > VIGENCIA_COPIA_MS) return null;
      return copia.estado;
    } catch {
      return null;
    }
  }

  private duenio(): string {
    const u = this.authService.getUser();
    return `${u?.id}:${u?.condominio_id}`;
  }
}
