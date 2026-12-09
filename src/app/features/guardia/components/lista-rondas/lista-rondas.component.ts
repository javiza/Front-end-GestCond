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

import { RondasService, Ronda } from 'src/app/core/services/rondas/rondas.service';

@Component({
  selector: 'app-lista-rondas',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule, BuscadorListaComponent],
  templateUrl: './lista-rondas.component.html',
  styleUrls: ['./lista-rondas.component.scss'],
})
export class ListaRondasComponent implements OnInit {

  rondas: Ronda[] = [];
  filtradas: Ronda[] = [];
  rondasPaginadas: Ronda[] = [];

  terminoBusqueda = '';
  filtroFecha = '';

  // 🔹 PAGINACIÓN
  pageSize = 10;
  currentPage = 1;

  descargandoExcel = false;

  /** Ronda cuyo panel de información completa está abierto. */
  detalle: Ronda | null = null;

  constructor(
    private rondasService: RondasService,
    private reportes: ReportesService,
    private alertas: AlertasService,
    private auth: AuthService,
  ) {}

  /** Los Excel salen de /reportes, que es solo del administrador: el guardia no ve el botón. */
  get puedeDescargar(): boolean {
    return this.auth.getUser()?.rol === 'administrador';
  }

  ngOnInit() {
    this.cargarRondas();
  }

  cargarRondas() {
    this.rondasService.getRondas().subscribe({
      next: (data) => {
        this.rondas = data;
        this.filtrar(); // respeta lo escrito en el buscador
      },
      error: () => {}
    });
  }

  /** Busca por guardia u observación (sin mayúsculas ni tildes) y, opcionalmente, por día de inicio. */
  filtrar() {
    this.filtradas = this.rondas.filter(
      (r) =>
        coincide(this.terminoBusqueda, [r.guardia?.nombre, r.turno?.guardia?.nombre, r.observacion_ronda]) &&
        (!this.filtroFecha || !!r.fecha_hora_inicio?.startsWith(this.filtroFecha)),
    );
    this.currentPage = 1;
    this.actualizarPaginacion();
  }

  alBuscar(texto: string) {
    this.terminoBusqueda = texto;
    this.filtrar();
  }

  /** Baja en Excel solo lo que coincide con la búsqueda y la fecha (sesión del administrador). */
  descargarExcel() {
    if (this.descargandoExcel) return;
    this.descargandoExcel = true;
    this.reportes.descargarRondasExcel(this.terminoBusqueda, this.filtroFecha).subscribe({
      next: (blob) => {
        descargarBlob(blob, nombreExcel('rondas'));
        this.descargandoExcel = false;
      },
      error: (err) => {
        this.descargandoExcel = false;
        this.alertas.error('No se pudo generar el Excel', err);
      },
    });
  }

  verCompleta(r: Ronda) {
    this.detalle = r;
  }

  limpiarFiltros() {
    this.terminoBusqueda = '';
    this.filtroFecha = '';
    this.filtrar();
  }

  // 🔹 PAGINACIÓN -----------------------
  actualizarPaginacion() {
    const start = (this.currentPage - 1) * this.pageSize;
    const end = start + this.pageSize;
    this.rondasPaginadas = this.filtradas.slice(start, end);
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
    return Math.ceil(this.filtradas.length / this.pageSize);
  }
}
