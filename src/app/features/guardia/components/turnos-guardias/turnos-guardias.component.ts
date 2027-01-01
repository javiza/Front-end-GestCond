import { mensajeError } from 'src/app/shared/utils/errores';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import { Component, ElementRef, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { take } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { TurnosService, Turno, Guardia } from 'src/app/core/services/turnos/turnos.service';
import { Porteria, TerrenoService } from 'src/app/core/services/terreno/terreno.service';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { ObservacionesTurnoComponent } from 'src/app/features/guardia/components/observaciones-turno/observaciones-turno.component';
import { AsistenciaTurnoComponent } from 'src/app/features/guardia/components/asistencia-turno/asistencia-turno.component';
import { TurnoActualService } from 'src/app/features/guardia/services/turno-actual.service';

/**
 * Inicio y cierre de turno. Un turno tiene un guardia a cargo (el que hace todos los registros)
 * y, opcionalmente, otros guardias de apoyo. Si quien inicia sesión es guardia, él es el
 * encargado; solo el administrador elige quién queda a cargo.
 */
@Component({
  selector: 'app-turnos-guardias',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule, ObservacionesTurnoComponent, AsistenciaTurnoComponent],
  templateUrl: './turnos-guardias.component.html',
  styleUrls: ['./turnos-guardias.component.scss'],
})
export class TurnosGuardiasComponent implements OnInit {
  observacion_inicio = '';
  observacion_termino = '';
  cargando = false;
  mensaje = '';
  turnoActivo: Turno | null = null;
  /** true hasta que el servidor responde: evita mostrar el formulario de inicio mientras se consulta. */
  cargandoTurnos = true;
  /** La asistencia del turno en curso ya cargó: recién entonces se muestra el bloque completo. */
  asistenciaLista = false;

  /** La página pide mostrar el cierre del turno (botón «Terminar turno»). */
  @Input() set irAlCierre(ir: boolean) {
    this.cierrePendiente = ir;
    this.mostrarCierre();
  }
  @Output() cierreMostrado = new EventEmitter<void>();
  @ViewChild('cierre', { read: ElementRef }) private cierre?: ElementRef<HTMLElement>;
  private cierrePendiente = false;

  guardias: Guardia[] = [];
  /** Guardia a cargo del turno (fijo para un guardia; elegible para el administrador). */
  id_guardia: number | null = null;
  /** Guardias que acompañan el turno. */
  ids_apoyo: number[] = [];

  porterias: Porteria[] = [];
  id_porteria: number | null = null;
  id_relevo: number | null = null;

  private turnos: Turno[] = [];
  /** Guardias que ya están en un turno en curso: id → con quién. */
  private ocupados = new Map<number, string>();
  readonly esGuardia: boolean;

  constructor(
    private turnosService: TurnosService,
    private turnoActual: TurnoActualService,
    private authService: AuthService,
    private terreno: TerrenoService,
    private alertas: AlertasService,
  ) {
    this.esGuardia = this.authService.getUser()?.rol === 'guardia';
    if (this.esGuardia) this.id_guardia = this.authService.getGuardiaId();
  }

  ngOnInit() {
    // El estado del turno ya lo consulta la página: si está disponible se usa al instante.
    this.turnoActual.estado$.pipe(take(1)).subscribe((e) => {
      if (!e.cargado) return;
      this.turnos = e.turno ? [e.turno] : [];
      this.actualizarTurnoActivo();
      this.cargandoTurnos = false;
    });
    this.cargarTurnos();
    this.cargarGuardias();
    this.terreno.porterias().subscribe({
      next: (p) => {
        this.porterias = p.filter((x) => x.activa);
        this.preseleccionarPorteria();
      },
      error: () => {},
    });
  }

  alCargarAsistencia() {
    this.asistenciaLista = true;
    this.mostrarCierre();
  }

  /** Baja hasta el cierre cuando el bloque del turno ya está visible (antes no tiene posición). */
  private mostrarCierre() {
    if (!this.cierrePendiente || !this.asistenciaLista) return;
    setTimeout(() => {
      if (!this.cierrePendiente || !this.cierre) return;
      this.cierrePendiente = false;
      this.cierre.nativeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      this.cierreMostrado.emit();
    }, 150);
  }

  /** Si el guardia tiene portería asignada y aún no eligió otra, se propone la suya. */
  private preseleccionarPorteria() {
    if (this.id_porteria != null || !this.id_guardia) return;
    const propia = this.guardias.find((g) => g.id === this.id_guardia)?.id_porteria;
    if (propia != null && this.porterias.some((p) => p.id === propia)) this.id_porteria = propia;
  }

  /** Cambió la portería: se descartan los acompañantes que ya no se pueden elegir. */
  alCambiarPorteria() {
    const permitidos = new Set(this.guardiasDisponibles.map((g) => g.id));
    this.ids_apoyo = this.ids_apoyo.filter((id) => permitidos.has(id));
  }

  /** Guardias presentes que pueden recibir el cargo. */
  get candidatosRelevo(): Guardia[] {
    const t = this.turnoActivo;
    return (t?.guardias_apoyo ?? []).filter((g) => t?.ids_presentes?.includes(g.id!));
  }

  async traspasar() {
    const t = this.turnoActivo;
    const nuevo = this.candidatosRelevo.find((g) => g.id === this.id_relevo);
    if (!t?.id || !nuevo) {
      this.mensaje = 'Elige a quién le pasas el cargo.';
      return;
    }
    if (
      !(await this.alertas.confirmar(
        'Pasar el cargo',
        `¿Pasar el cargo de responsable a ${nuevo.nombre}? Tú seguirás en el turno como guardia de ronda.`,
        'Pasar cargo',
      ))
    )
      return;
    this.cargando = true;
    this.turnosService.relevar(t.id, nuevo.id!).subscribe({
      next: () => {
        this.cargando = false;
        this.id_relevo = null;
        this.turnoActual.refrescar();
      },
      error: (e) => {
        this.cargando = false;
        this.mensaje = mensajeError(e, 'No se pudo pasar el cargo.');
        this.cargarTurnos();
      },
    });
  }

  /** Nombre del guardia a cargo, para mostrarlo cuando no se puede elegir. */
  get nombreEncargado(): string {
    return (
      this.guardias.find((g) => g.id === this.id_guardia)?.nombre ||
      this.authService.getUserName() ||
      ''
    );
  }

  /**
   * Candidatos de apoyo: todos menos el guardia a cargo, sin importar a qué portería estén
   * asignados. Solo quedan deshabilitados los que ya están en un turno (ver `ocupadoCon`).
   */
  get guardiasDisponibles(): Guardia[] {
    return this.guardias.filter((g) => g.id !== this.id_guardia);
  }

  /** Turno en curso de otro guardia en esa portería (el servidor admite uno por portería). */
  turnoEnPorteria(id: number | null | undefined): Turno | null {
    if (!id) return null;
    return (
      this.turnos.find(
        (t) => !t.observacion_termino && t.porteria?.id === id && t.guardia?.id !== this.id_guardia,
      ) ?? null
    );
  }

  /** Texto que explica por qué un guardia no se puede elegir; vacío si está libre. */
  ocupadoCon(id: number): string {
    return this.ocupados.get(id) ?? '';
  }

  private cargarOcupados() {
    this.terreno.ocupados().subscribe({
      next: (lista) => {
        this.ocupados = new Map(
          lista.map((o) => [o.id_guardia, o.id_guardia === o.id_responsable ? 'a cargo de otro turno' : `en turno con ${o.responsable}`]),
        );
        this.ids_apoyo = this.ids_apoyo.filter((id) => !this.ocupados.has(id));
      },
      error: () => {},
    });
  }

  cargarTurnos() {
    this.cargarOcupados();
    this.turnosService.getTurnos(true).subscribe({
      next: (data) => {
        this.turnos = data;
        this.actualizarTurnoActivo();
        this.cargandoTurnos = false;
      },
      error: (err) => {
        console.error('Error al cargar turnos:', err);
        this.cargandoTurnos = false;
      },
    });
  }

  cargarGuardias() {
    this.turnosService.getGuardias().subscribe({
      next: (data) => {
        this.guardias = data;
        this.preseleccionarPorteria();
      },
      error: (err) => console.error('Error al cargar guardias:', err),
    });
  }

  /** El turno abierto es el del guardia a cargo (nunca el de otro guardia). */
  private actualizarTurnoActivo() {
    const anterior = this.turnoActivo?.id;
    this.turnoActivo =
      this.turnos.find((t) => !t.observacion_termino && t.guardia?.id === this.id_guardia) || null;
    if (!this.turnoActivo || this.turnoActivo.id !== anterior) this.asistenciaLista = false;
  }

  /** Se agregó, editó o eliminó una observación: se recargan el turno y el banner. */
  alCambiarObservaciones() {
    this.cargarTurnos();
    this.turnoActual.refrescar();
  }

  /** El administrador cambió el guardia a cargo. */
  alCambiarEncargado() {
    this.ids_apoyo = this.ids_apoyo.filter((id) => id !== this.id_guardia);
    this.alCambiarPorteria();
    this.actualizarTurnoActivo();
  }

  iniciarTurno(confirmarSalidaApoyo = false) {
    if (!this.observacion_inicio.trim()) {
      this.mensaje = 'Debe ingresar una observación de inicio.';
      return;
    }

    if (!this.id_guardia) {
      this.mensaje = this.esGuardia
        ? 'Tu usuario no está asociado a un guardia.'
        : 'Debe seleccionar el guardia a cargo.';
      return;
    }

    this.cargando = true;
    this.turnosService
      .crearTurno({
        ...(this.id_porteria ? { id_porteria: this.id_porteria } : {}),
        observacion_inicio: this.observacion_inicio,
        // Un guardia no envía su id: el servidor usa el de su sesión.
        ...(this.esGuardia ? {} : { id_guardia: this.id_guardia }),
        ids_guardias_apoyo: this.ids_apoyo,
        ...(confirmarSalidaApoyo ? { confirmar_salida_apoyo: true } : {}),
      })
      .subscribe({
        next: (res) => {
          this.mensaje = 'Turno iniciado correctamente.';
          this.observacion_inicio = '';
          this.ids_apoyo = [];
          this.asistenciaLista = false;
          this.turnoActivo = res;
          this.turnos = [res, ...this.turnos];
          this.turnoActual.refrescar();
        },
        error: async (err) => {
          console.error(err);
          // Figura de apoyo en el turno de otro: se avisa y, si acepta, se reintenta confirmado
          if (err?.status === 409 && err?.error?.error === 'APOYO_EN_OTRO_TURNO') {
            this.cargando = false;
            const acepta = await this.alertas.confirmar(
              'Estás en el turno de otro guardia',
              `${err.error.message} ¿Quieres iniciar tu turno de todas formas?`,
              'Iniciar mi turno',
            );
            if (acepta) this.iniciarTurno(true);
            return;
          }
          this.mensaje = mensajeError(err, 'Error al iniciar el turno.');
          // Recarga turnos y ocupados: puede que otro guardia acabe de iniciar en esa portería
          this.cargarTurnos();
          this.cargando = false;
        },
        complete: () => (this.cargando = false),
      });
  }

  async cerrarTurno() {
    if (!this.turnoActivo) {
      this.mensaje = 'No hay un turno activo para cerrar.';
      return;
    }

    if (!this.observacion_termino.trim()) {
      this.mensaje = 'Debe ingresar una observación de término.';
      return;
    }

    // El cierre no se puede deshacer: se confirma antes de enviarlo.
    if (
      !(await this.alertas.confirmar(
        'Terminar turno',
        '¿Cerrar el turno ahora? Después no se puede reabrir.',
        'Cerrar turno',
      ))
    )
      return;

    this.cargando = true;
    this.turnosService
      .cerrarTurno(this.turnoActivo.id!, { observacion_termino: this.observacion_termino })
      .subscribe({
        next: () => {
          this.mensaje = 'Turno cerrado correctamente.';
          this.observacion_termino = '';
          this.turnoActivo = null;
          this.asistenciaLista = false;
          this.cargarTurnos();
          this.turnoActual.olvidar();
          this.turnoActual.refrescar();
        },
        error: (err) => {
          console.error(err);
          this.mensaje = mensajeError(err, 'Error al cerrar el turno.');
          this.cargando = false;
        },
        complete: () => (this.cargando = false),
      });
  }
}
