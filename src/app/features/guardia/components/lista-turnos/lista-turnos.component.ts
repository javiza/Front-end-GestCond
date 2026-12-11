import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { ReportesService } from 'src/app/core/services/reportes/reportes.service';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { BuscadorListaComponent } from 'src/app/shared/components/buscador-lista/buscador-lista.component';
import { coincide } from 'src/app/shared/utils/busqueda';
import { descargarBlob, nombreExcel } from 'src/app/shared/utils/descargar-archivo';

import { ObservacionesTurnoComponent } from 'src/app/features/guardia/components/observaciones-turno/observaciones-turno.component';
import { AsistenciaTurnoComponent } from 'src/app/features/guardia/components/asistencia-turno/asistencia-turno.component';
import { TurnoActualService } from 'src/app/features/guardia/services/turno-actual.service';
import { TurnosService, Turno } from 'src/app/core/services/turnos/turnos.service';

@Component({
  selector: 'app-lista-turnos',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule, BuscadorListaComponent, ObservacionesTurnoComponent, AsistenciaTurnoComponent],
  templateUrl: './lista-turnos.component.html',
  styleUrls: ['./lista-turnos.component.scss'],
})
export class ListaTurnosComponent implements OnInit {
  turnos: Turno[] = [];
  filtrados: Turno[] = [];
  paginados: Turno[] = [];
  terminoBusqueda = '';
  filtroFecha = '';
  /** Filtros extra del administrador. */
  filtroEstado: '' | 'abiertos' | 'cerrados' = '';
  filtroGuardia = '';
  filtroPorteria = '';
  currentPage = 1;
  pageSize = 10;
  descargandoExcel = false;
  /** Turno cuyo panel de información completa está abierto. */
  abiertoId: number | null = null;

  constructor(
    private turnosService: TurnosService,
    private reportes: ReportesService,
    private alertas: AlertasService,
    private auth: AuthService,
    private turnoActual: TurnoActualService,
  ) {}

  /** Los Excel salen de /reportes, que es solo del administrador: el guardia no ve el botón. */
  get puedeDescargar(): boolean {
    return this.auth.getUser()?.rol === 'administrador';
  }

  /** Agregar observaciones es solo del guardia a cargo, con el turno abierto (nadie edita ni borra). */
  puedeAgregar(t: Turno): boolean {
    const user = this.auth.getUser();
    return (
      user?.rol === 'guardia' &&
      !t.observacion_termino &&
      !!t.guardia?.id &&
      t.guardia.id === this.auth.getGuardiaId()
    );
  }

  /** Guardias a cargo y porterías que aparecen en los turnos (se calculan al cargar, no en cada ciclo). */
  guardiasLista: { id: number; nombre: string }[] = [];
  porteriasLista: { id: number; nombre: string }[] = [];

  /** Resumen de lo filtrado, para el administrador (se recalcula al filtrar). */
  resumen = { turnos: 0, abiertos: 0, observaciones: 0, rondas: 0, cambios: 0 };

  readonly porId = (_: number, x: { id: number }) => x.id;
  readonly porTurno = (_: number, t: Turno) => t.id;

  private recalcularListas() {
    const g = new Map<number, string>();
    const p = new Map<number, string>();
    this.turnos.forEach((t) => {
      if (t.guardia) g.set(t.guardia.id, t.guardia.nombre);
      if (t.porteria) p.set(t.porteria.id, t.porteria.nombre);
    });
    this.guardiasLista = [...g].map(([id, nombre]) => ({ id, nombre })).sort((x, y) => x.nombre.localeCompare(y.nombre));
    this.porteriasLista = [...p].map(([id, nombre]) => ({ id, nombre }));
  }

  private recalcularResumen() {
    const f = this.filtrados;
    this.resumen = {
      turnos: f.length,
      abiertos: f.filter((t) => !t.fecha_hora_termino).length,
      observaciones: f.reduce((n, t) => n + (t.observaciones?.length ?? 0), 0),
      rondas: f.reduce((n, t) => n + (t.total_rondas ?? 0), 0),
      cambios: f.reduce((n, t) => n + (t.novedades_asistencia ?? 0), 0),
    };
  }

  /** Duración del turno ("8 h 15 min"); si sigue abierto, lo que lleva hasta ahora. */
  duracion(t: Turno): string {
    if (!t.fecha_hora_inicio) return '—';
    const ini = new Date(t.fecha_hora_inicio).getTime();
    const fin = t.fecha_hora_termino ? new Date(t.fecha_hora_termino).getTime() : Date.now();
    const min = Math.max(0, Math.round((fin - ini) / 60000));
    const h = Math.floor(min / 60);
    return h ? `${h} h ${min % 60} min` : `${min} min`;
  }

  get esAdmin(): boolean {
    return this.auth.getUser()?.rol === 'administrador';
  }

  verCompleta(t: Turno) {
    this.abiertoId = t.id ?? null;
    this.sincronizarDetalle();
  }

  cerrarDetalle() {
    this.abiertoId = null;
    this.detalle = null;
  }

  /** Turno del panel abierto, siempre con los datos más recientes de la lista. */
  detalle: Turno | null = null;

  private sincronizarDetalle() {
    this.detalle = this.abiertoId === null ? null : (this.turnos.find((t) => t.id === this.abiertoId) ?? null);
  }

  alCambiarObservaciones() {
    this.cargarTurnos();
    this.turnoActual.refrescar();
  }

  ngOnInit() {
    this.cargarTurnos();
  }

  cargarTurnos() {
    this.turnosService.getTurnos().subscribe({
      next: (data) => {
        this.turnos = data;
        this.recalcularListas();
        this.sincronizarDetalle();
        this.filtrar(); // respeta lo escrito en el buscador
      },
      error: (err) => this.alertas.errorCarga('No se pudieron cargar los turnos', err),
    });
  }

  /** Busca por guardia u observaciones (sin mayúsculas ni tildes) y, opcionalmente, por día de inicio. */
  filtrar() {
    this.filtrados = this.turnos.filter(
      (t) =>
        coincide(this.terminoBusqueda, [
          t.guardia?.nombre,
          this.nombresApoyo(t),
          (t.observaciones ?? []).map((o) => o.observacion).join(' '),
          t.observacion_inicio,
          t.observacion_termino,
        ]) &&
        (!this.filtroFecha || !!t.fecha_hora_inicio?.startsWith(this.filtroFecha)) &&
        (!this.filtroEstado || (this.filtroEstado === 'abiertos') === !t.fecha_hora_termino) &&
        (!this.filtroGuardia || String(t.guardia?.id) === this.filtroGuardia) &&
        (!this.filtroPorteria || String(t.porteria?.id) === this.filtroPorteria),
    );
    this.currentPage = 1;
    this.recalcularResumen();
    this.actualizarPaginacion();
  }

  /** Nombres de los guardias de apoyo del turno, o un guion si no tiene. */
  nombresApoyo(t: Turno): string {
    return t.guardias_apoyo?.length ? t.guardias_apoyo.map((g) => g.nombre).join(', ') : '—';
  }

  alBuscar(texto: string) {
    this.terminoBusqueda = texto;
    this.filtrar();
  }

  /** Baja en Excel solo lo que coincide con la búsqueda y la fecha (sesión del administrador). */
  descargarExcel() {
    if (this.descargandoExcel) return;
    this.descargandoExcel = true;
    this.reportes.descargarTurnosExcel(this.terminoBusqueda, this.filtroFecha).subscribe({
      next: (blob) => {
        descargarBlob(blob, nombreExcel('turnos'));
        this.descargandoExcel = false;
      },
      error: (err) => {
        this.descargandoExcel = false;
        this.alertas.error('No se pudo generar el Excel', err);
      },
    });
  }

  limpiarFiltros() {
    this.terminoBusqueda = '';
    this.filtroFecha = '';
    this.filtroEstado = '';
    this.filtroGuardia = '';
    this.filtroPorteria = '';
    this.filtrar();
  }

  actualizarPaginacion() {
    const start = (this.currentPage - 1) * this.pageSize;
    const end = start + this.pageSize;
    this.paginados = this.filtrados.slice(start, end);
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.actualizarPaginacion();
    }
  }

  prevPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.actualizarPaginacion();
    }
  }

  get totalPages() {
    return Math.ceil(this.filtrados.length / this.pageSize);
  }
}
