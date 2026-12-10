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
import { formatearRut, normalizarRut, rutValido } from 'src/app/shared/utils/rut';
import { fechaLocal } from 'src/app/shared/utils/horario';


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

  /** Persona que se está sumando desde el detalle (mismo vehículo que el registro abierto). */
  agregando = false;
  nuevoAcomp = { nombre: '', rut: '' };
  guardandoAcomp = false;
  errorAcomp = '';

  /** Acompañantes de cada registro principal, armado con lo que ya está en la lista. */
  private acompanantesPorPrincipal = new Map<number, any[]>();

  verDetalle(v: any) {
    this.detalle = v;
    this.cancelarAgregar();
  }

  /** Solo se muestra la columna de portería si el condominio tiene varias (el servidor la informa). */
  get hayPorterias(): boolean {
    return this.visitas.some((v) => !!v.porteria?.nombre);
  }

  private reindexar() {
    this.acompanantesPorPrincipal.clear();
    for (const v of this.visitas) {
      if (!v.idRegistroPrincipal) continue;
      const lista = this.acompanantesPorPrincipal.get(v.idRegistroPrincipal) ?? [];
      lista.push(v);
      this.acompanantesPorPrincipal.set(v.idRegistroPrincipal, lista);
    }
  }

  /** Personas que entraron en el mismo vehículo de este registro (vacío si es un acompañante). */
  acompanantesDe(v: any): any[] {
    return this.acompanantesPorPrincipal.get(v?.id) ?? [];
  }

  /** Registro del vehículo al que va ligado un acompañante. */
  principalDe(v: any): any | null {
    return v?.idRegistroPrincipal ? this.visitas.find((x) => x.id === v.idRegistroPrincipal) ?? null : null;
  }

  /** Se puede sumar a alguien mientras el vehículo no haya registrado su salida. */
  get puedeAgregarAcompanante(): boolean {
    const d = this.detalle;
    if (!this.esGuardia || !d) return false;
    const principal = this.principalDe(d) ?? d;
    return !principal.fechaHoraSalida;
  }

  abrirAgregar() {
    this.agregando = true;
    this.nuevoAcomp = { nombre: '', rut: '' };
    this.errorAcomp = '';
  }

  cancelarAgregar() {
    this.agregando = false;
    this.errorAcomp = '';
  }

  onRutNuevo(ev: any) {
    const formateado = formatearRut(ev?.detail?.value ?? '');
    this.nuevoAcomp.rut = formateado;
    if (ev?.target && ev.target.value !== formateado) ev.target.value = formateado;
  }

  guardarAcompanante() {
    const d = this.detalle;
    const nombre = this.nuevoAcomp.nombre.trim();
    const rut = this.nuevoAcomp.rut.trim();
    if (!d || this.guardandoAcomp) return;
    if (nombre.length < 3) {
      this.errorAcomp = 'Escribe el nombre (mínimo 3 letras).';
      return;
    }
    if (rut && !rutValido(rut)) {
      this.errorAcomp = 'El RUT no es válido: revisa el dígito verificador o déjalo en blanco.';
      return;
    }
    this.guardandoAcomp = true;
    this.errorAcomp = '';
    this.registroService
      .agregarAcompanante(d.id, { nombre, ...(rut ? { rut: normalizarRut(rut) } : {}) })
      .subscribe({
        next: () => {
          this.guardandoAcomp = false;
          this.agregando = false;
          this.mostrarToast('Acompañante agregado.', 'success');
          // El servidor también avisa por WebSocket; se recarga para que quede ligado al vehículo
          this.cargarVisitas();
        },
        error: (err) => {
          this.guardandoAcomp = false;
          const detalle = err?.error?.message;
          this.errorAcomp = (Array.isArray(detalle) ? detalle.join(' ') : detalle) || 'No se pudo agregar al acompañante.';
        },
      });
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
    if (this.visitas.some((v) => v.id === nuevo?.id)) return; // ya está en la lista
    this.visitas.unshift(nuevo);
    this.reindexar();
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
        this.reindexar();
        this.filtrarVisitas(); // respeta lo escrito en el buscador
        // el detalle abierto sigue al día con la lista recién cargada
        if (this.detalle) this.detalle = this.visitas.find((v) => v.id === this.detalle.id) ?? this.detalle;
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
        // Al salir el vehículo salen también quienes iban en él (lo hace el servidor)
        for (const a of this.acompanantesDe(v)) a.fechaHoraSalida ??= res.fechaHoraSalida;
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
          v.porteria?.nombre,
        ]) &&
        (!this.filtroFecha ||
          // el día elegido es local (input date): se compara con el día local del ingreso, no con el UTC
          (!!v.fechaHoraIngreso && fechaLocal(v.fechaHoraIngreso) === this.filtroFecha)),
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
