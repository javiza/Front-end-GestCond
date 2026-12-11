import { mensajeError } from 'src/app/shared/utils/errores';
import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { Turno, TurnoObservacion, TurnosService } from 'src/app/core/services/turnos/turnos.service';

/**
 * Línea de tiempo de un turno: observación de inicio → novedades anotadas durante el turno
 * (cada una con su hora) → observación de término. Solo permite AGREGAR: por seguridad las
 * observaciones no se editan ni se eliminan (el backend tampoco tiene rutas para hacerlo).
 */
@Component({
  selector: 'app-observaciones-turno',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule],
  templateUrl: './observaciones-turno.component.html',
})
export class ObservacionesTurnoComponent implements OnChanges {
  @Input({ required: true }) turno!: Turno;
  /** Puede escribir una nueva observación (el guardia a cargo, con el turno abierto). */
  @Input() puedeAgregar = false;
  /** Vista resumida (administrador): textos largos recortados, con botón para verlos completos. */
  @Input() resumido = false;
  /** Avisa que algo cambió para que quien lo usa recargue los datos. */
  @Output() cambio = new EventEmitter<void>();

  /** Filtros de la lista: día exacto y hora (desde esa hora en adelante). */
  filtroFecha = '';
  filtroHora = '';
  readonly pageSize = 10;
  currentPage = 1;

  /** Observaciones desplegadas con «Ver completo» (ids, o 'inicio' / 'termino'). */
  private abiertas = new Set<number | string>();
  readonly largoMaximo = 110;

  esLarga(texto?: string | null): boolean {
    return !!texto && (texto.length > this.largoMaximo || texto.includes('\n'));
  }

  recortada(clave: number | string, texto?: string | null): boolean {
    return this.resumido && this.esLarga(texto) && !this.abiertas.has(clave);
  }

  alternar(clave: number | string) {
    this.abiertas.has(clave) ? this.abiertas.delete(clave) : this.abiertas.add(clave);
  }

  estaAbierta(clave: number | string): boolean {
    return this.abiertas.has(clave);
  }

  nueva = '';
  guardando = false;
  mensaje = '';

  constructor(private turnosService: TurnosService) {}

  private dosDigitos(n: number): string {
    return n < 10 ? '0' + n : '' + n;
  }

  /** Resultado del filtro y de la página actual: se calculan al cambiar los datos, no en cada ciclo. */
  filtradas: TurnoObservacion[] = [];
  paginadas: TurnoObservacion[] = [];
  totalPages = 1;
  readonly porObs = (_: number, o: TurnoObservacion) => o.id;

  ngOnChanges() {
    this.recalcular();
  }

  /** Usa la hora local, la misma que se muestra en pantalla. */
  private recalcular() {
    this.filtradas = (this.turno?.observaciones ?? []).filter((o) => {
      if (!this.filtroFecha && !this.filtroHora) return true;
      const d = new Date(o.fecha_hora);
      if (isNaN(d.getTime())) return false;
      const dia = `${d.getFullYear()}-${this.dosDigitos(d.getMonth() + 1)}-${this.dosDigitos(d.getDate())}`;
      const hora = `${this.dosDigitos(d.getHours())}:${this.dosDigitos(d.getMinutes())}`;
      return (!this.filtroFecha || dia === this.filtroFecha) && (!this.filtroHora || hora >= this.filtroHora);
    });
    this.totalPages = Math.max(1, Math.ceil(this.filtradas.length / this.pageSize));
    if (this.currentPage > this.totalPages) this.currentPage = this.totalPages;
    const ini = (this.currentPage - 1) * this.pageSize;
    this.paginadas = this.filtradas.slice(ini, ini + this.pageSize);
  }

  get hayFiltro(): boolean {
    return !!(this.filtroFecha || this.filtroHora);
  }

  alFiltrar() {
    this.currentPage = 1;
    this.recalcular();
  }

  limpiarFiltros() {
    this.filtroFecha = '';
    this.filtroHora = '';
    this.currentPage = 1;
    this.recalcular();
  }

  prevPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.recalcular();
    }
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.recalcular();
    }
  }

  agregar() {
    const texto = this.nueva.trim();
    if (!texto) {
      this.mensaje = 'Escribe la observación antes de agregarla.';
      return;
    }
    if (!this.turno.id) return;
    this.guardando = true;
    this.mensaje = '';
    this.turnosService.crearObservacion(this.turno.id, texto).subscribe({
      next: () => {
        this.nueva = '';
        this.guardando = false;
        this.cambio.emit();
      },
      error: (err) => this.fallo(err, 'No se pudo guardar la observación.'),
    });
  }

  private fallo(err: any, porDefecto: string) {
    this.guardando = false;
    this.mensaje = mensajeError(err, porDefecto);
  }
}
