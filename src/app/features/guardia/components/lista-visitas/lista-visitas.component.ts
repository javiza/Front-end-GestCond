import { Component, OnDestroy, OnInit, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule, ToastController } from '@ionic/angular';
import { RegistroVisitasService } from 'src/app/core/services/registro-visitas/registro-visitas.service';
import { SocketService } from 'src/app/core/services/socket.service';
import { ReportesService } from 'src/app/core/services/reportes/reportes.service';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { BuscadorListaComponent } from 'src/app/shared/components/buscador-lista/buscador-lista.component';
import { coincide } from 'src/app/shared/utils/busqueda';
import { descargarBlob, nombreExcel } from 'src/app/shared/utils/descargar-archivo';


@Component({
  selector: 'app-lista-visitas',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule, BuscadorListaComponent],
  templateUrl: './lista-visitas.component.html',
  styleUrls: ['./lista-visitas.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class ListaVisitasComponent implements OnInit, OnDestroy {
  visitas: any[] = [];
  visitasFiltradas: any[] = [];
  paginatedVisitas: any[] = [];
  cargando = true;
  terminoBusqueda = '';
  filtroFecha: string = '';
  pageSize = 10;
  currentPage = 1;
  descargandoExcel = false;
  /** Solo el guardia marca salidas; el administrador consulta el historial. */
  esGuardia = false;
  /** Registro abierto en el panel de detalle. */
  detalle: any = null;

  verDetalle(v: any) {
    this.detalle = v;
  }

  constructor(
    private registroService: RegistroVisitasService,
    private toastCtrl: ToastController,
    private socketService: SocketService,
    private reportes: ReportesService,
    private alertas: AlertasService,
    private auth: AuthService,
  ) {}

  /** Los Excel salen de /reportes, que es solo del administrador: el guardia no ve el botón. */
  get puedeDescargar(): boolean {
    return this.auth.getUser()?.rol === 'administrador';
  }

  // Referencia estable para poder quitar el listener al destruir el componente
  private readonly alRegistroActualizado = (nuevo: any) => {
    this.visitas.unshift(nuevo);
    this.filtrarVisitas(); // mantiene el buscador y la paginación al día
  };

  ngOnInit() {
    this.esGuardia = this.auth.getUser()?.rol === 'guardia';
    this.cargarVisitas();
    this.socketService.onRegistroActualizado(this.alRegistroActualizado);
  }

  ngOnDestroy() {
    this.socketService.offRegistroActualizado(this.alRegistroActualizado);
  }

  cargarVisitas() {
    this.cargando = true;
    // El guardia trabaja con lo reciente; el administrador sigue viendo todo el historial.
    this.registroService.obtenerRegistros(this.esGuardia ? 500 : undefined).subscribe({
      next: (res) => {
        this.visitas = res;
        this.filtrarVisitas(); // respeta lo escrito en el buscador
      },
      error: (err) => console.error(' Error al obtener visitas:', err),
      complete: () => (this.cargando = false),
    });
  }

  // 🔹 Nuevo método para marcar la salida
  registrarSalida(v: any) {
    if (v.fechaHoraSalida) {
      this.mostrarToast('Esta visita ya tiene registrada la salida.', 'warning');
      return;
    }

    this.registroService.marcarSalida(v.id).subscribe({
      next: (res) => {
        v.fechaHoraSalida = res.fechaHoraSalida;
        this.mostrarToast('Salida registrada correctamente.', 'success');
      },
      error: (err) => {
        console.error(' Error al registrar salida:', err);
        this.mostrarToast('Error al registrar salida.', 'danger');
      },
    });
  }

  async mostrarToast(mensaje: string, color: string = 'primary') {
    const toast = await this.toastCtrl.create({
      message: mensaje,
      color,
      duration: 2000,
      position: 'top',
    });
    await toast.present();
  }

  // =================== FILTROS Y PAGINACIÓN ===================
  /** Busca por visitante, RUT, vehículo/patente, destino (casa), quién autorizó o guardia, y opcionalmente por día de ingreso. */
  filtrarVisitas() {
    this.visitasFiltradas = this.visitas.filter(
      (v) =>
        coincide(this.terminoBusqueda, [
          v.nombre,
          v.rut,
          v.patente,
          v.tipoVehiculo,
          v.tipoVisita,
          v.lugarDestino,
          v.autorizadoPor,
          v.guardia?.nombre,
        ]) &&
        (!this.filtroFecha ||
          (!!v.fechaHoraIngreso &&
            new Date(v.fechaHoraIngreso).toISOString().slice(0, 10) === this.filtroFecha)),
    );
    this.currentPage = 1;
    this.actualizarPaginacion();
  }

  alBuscar(texto: string) {
    this.terminoBusqueda = texto;
    this.filtrarVisitas();
  }

  /** Baja en Excel solo lo que coincide con la búsqueda y la fecha (sesión del administrador). */
  descargarExcel() {
    if (this.descargandoExcel) return;
    this.descargandoExcel = true;
    const dia = this.filtroFecha || undefined;
    this.reportes.descargarVisitasExcel(this.terminoBusqueda, dia, dia).subscribe({
      next: (blob) => {
        descargarBlob(blob, nombreExcel('registros-ingreso'));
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
    this.filtrarVisitas();
  }

  actualizarPaginacion() {
    const start = (this.currentPage - 1) * this.pageSize;
    const end = start + this.pageSize;
    this.paginatedVisitas = this.visitasFiltradas.slice(start, end);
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
    return Math.ceil(this.visitasFiltradas.length / this.pageSize);
  }
}
