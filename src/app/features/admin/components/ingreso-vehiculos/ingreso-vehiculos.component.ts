import { TerminologiaService } from 'src/app/core/services/terminologia/terminologia.service';
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonItem,
  IonLabel,
  IonInput,
  IonButton,
  IonIcon,
  IonList,
  IonSelect,
  IonSelectOption,
  ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { createOutline, trashOutline, homeOutline, locationOutline } from 'ionicons/icons';
import { CasasService, Casa } from 'src/app/core/services/casas/casas.service';
import { FamiliaresService, Familiar } from 'src/app/core/services/familiares/familiares.service';
import { VehiculosService, Vehiculo } from 'src/app/core/services/vehiculos/vehiculos.service';
import { ReportesService } from 'src/app/core/services/reportes/reportes.service';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import { coincide } from 'src/app/shared/utils/busqueda';
import { descargarBlob, nombreExcel } from 'src/app/shared/utils/descargar-archivo';
import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';

import { ListaAdminComponent } from 'src/app/shared/components/lista-admin/lista-admin.component';
import { FormAccionesComponent } from 'src/app/shared/components/form-acciones/form-acciones.component';
@Component({
  selector: 'app-ingreso-vehiculos',
  templateUrl: './ingreso-vehiculos.component.html',
  styleUrls: ['./ingreso-vehiculos.component.scss'],
  standalone: true,
  imports: [ListaAdminComponent, FormAccionesComponent, 
    UnidadPipe,
    CommonModule,
    FormsModule,
    IonContent,
    IonItem,
    IonLabel,
    IonInput,
    IonButton,
    IonIcon,
    IonList,
    IonSelect,
    IonSelectOption,
    ],
})
export class IngresoVehiculosComponent implements OnInit {
  private readonly terminologia = inject(TerminologiaService);
  vehiculos: Vehiculo[] = [];
  vehiculosFiltrados: Vehiculo[] = [];
  paginatedVehiculos: Vehiculo[] = [];
  busqueda = '';
  descargandoExcel = false;
  casas: Casa[] = [];
  familiares: Familiar[] = [];

  /** Propietarios posibles de la casa elegida: residentes y familiares. value = 'r:ID' o 'f:ID'. */
  propietarios: { value: string; etiqueta: string }[] = [];

  // paginación
  pageSize = 10;
  currentPage = 1;

  // formulario
  id: number | null = null;
  propietario = ''; // 'r:ID' (residente) o 'f:ID' (familiar)
  patente = '';
  marca = '';
  modelo = '';
  color = '';
  tipo_vehiculo = '';
  id_casa: number | null = null;
  direccionCasaSeleccionada = '';

  private readonly terminos = inject(TerminologiaService);
  /** En una empresa no hay sesiones de locatario. */
  get esEmpresa(): boolean {
    return this.terminos.tipo() === 'empresa';
  }

  constructor(
    private vehiculosService: VehiculosService,
    private casasService: CasasService,
    private familiaresService: FamiliaresService,
    private toast: ToastController,
    private reportes: ReportesService,
    private alertas: AlertasService,
  ) {
    addIcons({ homeOutline, locationOutline, createOutline, trashOutline });
  }

  ngOnInit() {
    this.cargarVehiculos();
    this.cargarCasas();
    this.familiaresService.findAll().subscribe({
      next: (data) => {
        this.familiares = data;
        this.armarPropietarios();
      },
      error: (err) => this.alertas.errorCarga('No se pudieron cargar los familiares', err),
    });
  }

  cargarCasas() {
    this.casasService.findAll().subscribe({
      next: (data) => {
        this.casas = data;
        this.armarPropietarios();
      },
      error: (err) => this.alertas.errorCarga('No se pudieron cargar las casas', err),
    });
  }

  cargarVehiculos() {
    this.vehiculosService.findAll().subscribe({
      next: (data) => {
        this.vehiculos = data;
        this.filtrarVehiculos(); // respeta lo escrito en el buscador
      },
      error: (err) => this.alertas.errorCarga('No se pudieron cargar los vehículos', err),
    });
  }

  /** Busca por propietario, casa/dirección, patente, marca, modelo, color o tipo. */
  filtrarVehiculos() {
    this.vehiculosFiltrados = this.vehiculos.filter((v) =>
      coincide(this.busqueda, [
        v.nombre_dueno,
        v.casa?.direccion,
        v.patente,
        v.marca,
        v.modelo,
        v.color,
        v.tipo_vehiculo,
      ]),
    );
    this.currentPage = 1;
    this.actualizarPaginacion();
  }

  alBuscar(texto: string) {
    this.busqueda = texto;
    this.filtrarVehiculos();
  }

  /** Baja en Excel solo lo que coincide con la búsqueda (sesión del administrador). */
  descargarExcel() {
    if (this.descargandoExcel) return;
    this.descargandoExcel = true;
    this.reportes.descargarVehiculosExcel(this.busqueda).subscribe({
      next: (blob) => {
        descargarBlob(blob, nombreExcel('vehiculos'));
        this.descargandoExcel = false;
      },
      error: (err) => {
        this.descargandoExcel = false;
        this.alertas.error('No se pudo generar el Excel', err);
      },
    });
  }

  actualizarPaginacion() {
    const start = (this.currentPage - 1) * this.pageSize;
    const end = start + this.pageSize;
    this.paginatedVehiculos = this.vehiculosFiltrados.slice(start, end);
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
    return Math.ceil(this.vehiculosFiltrados.length / this.pageSize);
  }

  onCasaChange(event: any) {
    const id = event.detail.value;
    this.id_casa = id;
    const casa = this.casas.find((c) => c.id === id);
    this.direccionCasaSeleccionada = casa ? casa.direccion : '';
    this.propietario = '';
    this.armarPropietarios();
    // Si la casa tiene un solo dueño, se deja elegido
    const duenos = (casa?.residentes ?? []).filter((r) => r.es_dueno && r.activo !== false);
    if (duenos.length === 1) this.propietario = `r:${duenos[0].id}`;
  }

  /** Residentes y familiares de la casa seleccionada. */
  private armarPropietarios() {
    const casa = this.casas.find((c) => c.id === this.id_casa);
    if (!casa) {
      this.propietarios = [];
      return;
    }
    const residentes = (casa.residentes ?? [])
      .filter((r) => r.activo !== false)
      .map((r) => ({
        value: `r:${r.id}`,
        etiqueta: `${r.nombre}${r.es_dueno ? ' (dueño)' : ' (residente)'}`,
      }));
    const familiares = this.familiares
      .filter((f) => f.residente?.casa?.id === casa.id && f.activo !== false)
      .map((f) => ({ value: `f:${f.id}`, etiqueta: `${f.nombre} (${this.terminologia.t('familiar')})` }));
    this.propietarios = [...residentes, ...familiares];
  }

  // REGISTRO DE VEHÍCULO
  async ingresarVehiculo() {
    if (!this.id_casa) {
      await this.presentToast('Selecciona una casa antes de registrar el vehículo.');
      return;
    }

    if (
      !this.propietario ||
      !this.patente ||
      !this.marca ||
      !this.modelo ||
      !this.color ||
      !this.tipo_vehiculo
    ) {
      await this.presentToast('Completa todos los campos requeridos, incluido el propietario.');
      return;
    }

    // Crear payload con claves esperadas por el backend
    const idPropietario = Number(this.propietario.slice(2));
    const payload: any = {
      patente: this.patente.trim(),
      marca: this.marca.trim(),
      modelo: this.modelo.trim(),
      color: this.color.trim(),
      tipo_vehiculo: this.tipo_vehiculo.trim(),
      id_casa: this.id_casa!,
      ...(this.propietario.startsWith('f:')
        ? { id_familiar: idPropietario }
        : { id_residente: idPropietario }),
    };

    if (this.id) {
      // Modo edición
      this.vehiculosService.update(this.id, payload).subscribe({
        next: async () => {
          await this.presentToast('Vehículo actualizado correctamente.');
          this.limpiarFormulario();
          this.cargarVehiculos();
        },
        error: (err) => this.alertas.error('No se pudo actualizar el vehículo', err),
      });
    } else {
      //  Modo creación
      this.vehiculosService.create(payload).subscribe({
        next: async () => {
          await this.presentToast('Vehículo registrado correctamente.');
          this.limpiarFormulario();
          this.cargarVehiculos();
        },
        error: (err) => this.alertas.error('No se pudo registrar el vehículo', err),
      });
    }
  }

  editarVehiculo(vehiculo: Vehiculo) {
    this.id = vehiculo.id;
    this.propietario = vehiculo.residente
      ? `r:${vehiculo.residente.id}`
      : vehiculo.familiar
        ? `f:${vehiculo.familiar.id}`
        : '';
    this.patente = vehiculo.patente;
    this.marca = vehiculo.marca;
    this.modelo = vehiculo.modelo;
    this.color = vehiculo.color;
    this.tipo_vehiculo = vehiculo.tipo_vehiculo;
    this.id_casa = vehiculo.casa?.id || null;
    this.direccionCasaSeleccionada = vehiculo.casa?.direccion || '';
    this.armarPropietarios();
  }

  async eliminarVehiculo(vehiculo: Vehiculo) {
    const confirmado = await this.alertas.confirmar('Eliminar vehículo', `¿Seguro que deseas eliminar el vehículo ${vehiculo.patente}?`, 'Eliminar');
    if (!confirmado) return;
    this.vehiculosService.remove(vehiculo.id).subscribe({
      next: async () => {
        await this.presentToast('Vehículo eliminado.');
        this.cargarVehiculos();
      },
      error: (err) => this.alertas.error('No se pudo eliminar el vehículo', err),
    });
  }

  async cancelarEdicion() {
    const confirmado = await this.alertas.confirmar(
      'Cancelar edición',
      '¿Deseas cancelar la edición actual? Se perderán los cambios sin guardar.',
      'Sí, cancelar',
    );
    if (confirmado) this.limpiarFormulario();
  }

  limpiarFormulario() {
    this.id = null;
    this.propietario = '';
    this.propietarios = [];
    this.patente = '';
    this.marca = '';
    this.modelo = '';
    this.color = '';
    this.tipo_vehiculo = '';
    this.id_casa = null;
    this.direccionCasaSeleccionada = '';
  }

  // TOAST
  private async presentToast(msg: string) {
    const t = await this.toast.create({ message: msg, duration: 2500, position: 'bottom' });
    await t.present();
  }
}
