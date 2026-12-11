import { mensajeError } from 'src/app/shared/utils/errores';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import {
  AsistenciaGuardia,
  AsistenciaTurno,
  Guardia,
  TipoCambioAsistencia,
  TurnosService,
} from 'src/app/core/services/turnos/turnos.service';
import { Ocupado, TerrenoService } from 'src/app/core/services/terreno/terreno.service';

/**
 * Asistencia de los guardias dentro de un turno: quién llegó, a qué hora, quién se retiró antes y
 * quién quedó como responsable. Cada cambio se guarda en un historial que nadie puede editar ni
 * borrar; la hora la pone el servidor (solo el administrador puede corregirla, y queda marcada).
 */
@Component({
  selector: 'app-asistencia-turno',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule],
  templateUrl: './asistencia-turno.component.html',
  styleUrls: ['./asistencia-turno.component.scss'],
})
export class AsistenciaTurnoComponent implements OnChanges {
  @Input() turnoId!: number;
  /** Quien puede anotar cambios: el guardia a cargo (turno abierto) o el administrador. */
  @Input() puedeRegistrar = false;
  @Input() esAdmin = false;
  /** Se anotó un cambio: el padre recarga el turno (puede haber cambiado el guardia a cargo). */
  @Output() cambio = new EventEmitter<void>();
  /** La primera carga de la asistencia terminó (con datos o con error). */
  @Output() cargado = new EventEmitter<void>();

  asistencia: AsistenciaTurno | null = null;
  guardiasCondominio: Guardia[] = [];
  cargando = false;
  mensaje = '';
  mensajeOk = false;

  tipo: TipoCambioAsistencia = 'salida';
  id_guardia: number | null = null;
  id_responsable: number | null = null;
  motivo = '';
  fecha_hora_evento = '';

  private ocupados: Ocupado[] = [];

  constructor(private turnos: TurnosService, private terreno: TerrenoService) {}

  private cargarOcupados() {
    this.terreno.ocupados().subscribe({
      next: (o) => {
        this.ocupados = o;
        this.recalcular();
      },
      error: () => {},
    });
  }

  ngOnChanges(c: SimpleChanges) {
    if (c['turnoId'] && this.turnoId) this.cargar();
  }

  cargar() {
    if (this.puedeRegistrar) this.cargarOcupados();
    this.turnos.getAsistencia(this.turnoId).subscribe({
      next: (a) => {
        this.asistencia = a;
        this.recalcular();
        this.cargado.emit();
      },
      error: (e) => {
        this.mensaje = mensajeError(e, 'No se pudo cargar la asistencia.');
        this.cargado.emit();
      },
    });
    if (this.puedeRegistrar && !this.guardiasCondominio.length) {
      this.turnos.getGuardias().subscribe({
        next: (g) => {
          this.guardiasCondominio = g;
          this.recalcular();
        },
      });
    }
  }

  /** Listas calculadas una sola vez por cambio (no en cada ciclo de detección de Angular). */
  presentes: AsistenciaGuardia[] = [];
  candidatos: { id: number; nombre: string; ocupado?: string }[] = [];
  responsables: { id: number; nombre: string }[] = [];

  readonly porId = (_: number, x: { id: number }) => x.id;
  readonly porIdGuardia = (_: number, x: { id_guardia: number }) => x.id_guardia;
  readonly porEvento = (_: number, x: { id: number }) => x.id;

  /** Guardias que se pueden elegir según el tipo de cambio, y compañeros que pueden responder. */
  recalcular() {
    const idsPresentes = new Set(this.asistencia?.presentes ?? []);
    this.presentes = (this.asistencia?.guardias ?? []).filter((g) => g.estado === 'presente');
    this.candidatos =
      this.tipo === 'salida'
        ? this.presentes.map((g) => ({ id: g.id_guardia, nombre: g.nombre }))
        : this.guardiasCondominio
            .filter((g) => !idsPresentes.has(g.id) && (g as any).activo !== false)
            .map((g) => {
              const o = this.tipo === 'llegada'
                ? this.ocupados.find((x) => x.id_guardia === g.id && x.id_turno !== this.turnoId)
                : undefined;
              return {
                id: g.id!,
                nombre: g.nombre,
                ocupado: o ? (o.id_responsable === o.id_guardia ? 'a cargo de otro turno' : `en turno con ${o.responsable}`) : undefined,
              };
            });
    this.responsables = this.presentes
      .filter((g) => g.id_guardia !== this.id_guardia)
      .map((g) => ({ id: g.id_guardia, nombre: g.nombre }));
  }

  get seRetiraElEncargado(): boolean {
    return this.tipo === 'salida' && this.id_guardia === this.asistencia?.id_encargado;
  }

  alCambiarTipo() {
    this.id_guardia = null;
    this.id_responsable = null;
    this.recalcular();
  }

  alCambiarGuardia() {
    if (this.id_responsable === this.id_guardia) this.id_responsable = null;
    this.recalcular();
  }

  registrar() {
    if (!this.id_guardia) return this.avisar('Elige el guardia.');
    if (!this.id_responsable) {
      return this.avisar(
        this.seRetiraElEncargado ? 'Elige quién queda a cargo del turno.' : 'Elige el compañero que queda como responsable.',
      );
    }
    if (this.motivo.trim().length < 5) return this.avisar('Explica el motivo (mínimo 5 caracteres).');

    this.cargando = true;
    this.turnos
      .registrarAsistencia(this.turnoId, {
        tipo: this.tipo,
        id_guardia: this.id_guardia,
        id_responsable: this.id_responsable,
        ...(this.seRetiraElEncargado ? { id_nuevo_encargado: this.id_responsable } : {}),
        motivo: this.motivo.trim(),
        ...(this.esAdmin && this.fecha_hora_evento ? { fecha_hora_evento: this.fecha_hora_evento } : {}),
      })
      .subscribe({
        next: (a) => {
          this.asistencia = a;
          this.recalcular();
          this.id_guardia = null;
          this.id_responsable = null;
          this.motivo = '';
          this.fecha_hora_evento = '';
          this.cargando = false;
          this.avisar('Cambio registrado. Queda en el historial y no se puede modificar.', true);
          this.cargarOcupados();
          this.cambio.emit();
        },
        error: (e) => {
          this.cargando = false;
          this.avisar(mensajeError(e, 'No se pudo registrar el cambio.'));
        },
      });
  }

  private avisar(m: string, ok = false) {
    this.mensaje = m;
    this.mensajeOk = ok;
  }

  etiquetaEstado(g: AsistenciaGuardia): string {
    switch (g.estado) {
      case 'presente': return 'Presente';
      case 'se_retiro': return 'Se retiró antes';
      case 'ausente': return 'No asistió';
      default: return 'Turno completo';
    }
  }

  etiquetaTipo(t: string): string {
    return t === 'llegada' ? 'Llegada' : t === 'salida' ? 'Salida' : 'Ausencia';
  }
}
