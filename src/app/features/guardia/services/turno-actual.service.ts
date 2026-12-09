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
        this.estado.next({
          cargado: true,
          turnoApoyo,
          turnoRonda,
          guardia: turno?.guardia
            ? { id: turno.guardia.id, nombre: turno.guardia.nombre }
            : null,
          turno,
        });
      },
      error: () => {
        // sin señal con un turno en curso: se conserva lo último que se sabía
        if (this.estado.value.turno || this.estado.value.turnoRonda) return;
        this.estado.next({ cargado: true, guardia: null, turno: null });
      },
    });
  }
}
