import { mensajeError } from 'src/app/shared/utils/errores';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { RondasService, Ronda, Guardia } from 'src/app/core/services/rondas/rondas.service';
import { TurnoActualService } from 'src/app/features/guardia/services/turno-actual.service';

@Component({
  selector: 'app-rondas-guardia',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule],
  templateUrl: './rondas-guardia.component.html',
  styleUrls: ['./rondas-guardia.component.scss'],
})
export class RondasGuardiaComponent implements OnInit, OnDestroy {

  observacion_inicio = '';
  observacion_termino = '';
  mensaje = '';
  cargando = false;

  rondaActiva: Ronda | null = null;

  /** Guardias del turno en curso (a cargo + apoyo): cualquiera de ellos puede hacer la ronda. */
  integrantes: Guardia[] = [];
  /** Guardia que hace la ronda; por defecto, el guardia a cargo. */
  id_guardia: number | null = null;

  private subTurno?: Subscription;

  constructor(
    private rondasService: RondasService,
    private turnoActual: TurnoActualService,
  ) {}

  ngOnInit() {
    this.cargarRondas();
    this.subTurno = this.turnoActual.estado$.subscribe((e) => {
      const encargado = e.turno?.guardia;
      this.integrantes = [...(encargado ? [encargado] : []), ...(e.turno?.guardias_apoyo ?? [])];
      // Si el guardia elegido ya no está en el turno, vuelve al guardia a cargo.
      if (!this.integrantes.some((g) => g.id === this.id_guardia)) {
        this.id_guardia = encargado?.id ?? null;
      }
    });
  }

  ngOnDestroy() {
    this.subTurno?.unsubscribe();
  }

  /** Nombre del guardia a cargo, para indicar que él registra aunque otro haga la ronda. */
  get nombreEncargado(): string {
    return this.integrantes[0]?.nombre ?? '';
  }

  cargarRondas() {
    this.rondasService.getRondas().subscribe({
      next: (data) => {
this.rondaActiva = data.find(r =>
  r.fecha_hora_termino === null || r.fecha_hora_termino === undefined
) || null;
      },
      error: () => {}
    });
  }

  iniciarRonda() {
    if (!this.observacion_inicio.trim()) {
      this.mensaje = 'Debe ingresar una observación de inicio.';
      return;
    }

    this.cargando = true;

    this.rondasService.crearRonda({
      observacion_ronda: this.observacion_inicio,
      ...(this.id_guardia ? { id_guardia: this.id_guardia } : {}),
    }).subscribe({
      next: (res) => {
        // El servidor la guarda ya terminada: solo sigue activa si no trae hora de término
        this.rondaActiva = res.fecha_hora_termino ? null : res;
        this.observacion_inicio = '';
        this.mensaje = 'Ronda iniciada correctamente.';
      },
      error: (err) => {
        this.mensaje = mensajeError(err, 'Error al iniciar la ronda.');
        this.cargando = false;
      },
      complete: () => (this.cargando = false),
    });
  }

  cerrarRonda() {
    if (!this.rondaActiva) {
      this.mensaje = 'No hay una ronda activa.';
      return;
    }

    if (!this.observacion_termino.trim()) {
      this.mensaje = 'Debe ingresar una observación de término.';
      return;
    }

    this.cargando = true;

    this.rondasService.actualizarRonda(this.rondaActiva.id!, {
      observacion_ronda: this.observacion_termino
    }).subscribe({
      next: (res) => {
        this.mensaje = 'Ronda finalizada correctamente.';
        this.rondaActiva = null;
        this.observacion_termino = '';
      },
      error: (err) => {
        this.mensaje = mensajeError(err, 'Error al finalizar la ronda.');
        this.cargando = false;
      },
      complete: () => (this.cargando = false),
    });
  }

}
