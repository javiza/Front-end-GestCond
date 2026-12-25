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
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { firstValueFrom } from 'rxjs';
import {
  cloudUploadOutline,
  createOutline,
  downloadOutline,
  trashOutline,
} from 'ionicons/icons';
import { ReportesService } from 'src/app/core/services/reportes/reportes.service';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import { VehiculosService, Vehiculo } from 'src/app/core/services/vehiculos/vehiculos.service';
import { coincide } from 'src/app/shared/utils/busqueda';
import {
  Casa,
  CasasService,
  CreateCasaDto,
  ResultadoImportacion,
} from 'src/app/core/services/casas/casas.service';
import { TerminologiaService } from 'src/app/core/services/terminologia/terminologia.service';
import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';

import { ListaAdminComponent } from 'src/app/shared/components/lista-admin/lista-admin.component';
import { FormAccionesComponent } from 'src/app/shared/components/form-acciones/form-acciones.component';
@Component({
  selector: 'app-ingreso-casas',
  templateUrl: './ingreso-casas.component.html',
  styleUrls: ['./ingreso-casas.component.scss'],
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
    ],
})
export class IngresoCasasComponent implements OnInit {
  casas: Casa[] = [];
  casasFiltradas: Casa[] = [];
  paginatedCasas: Casa[] = [];
  busqueda = '';
  descargandoBusqueda = false;
  /** Vehículos de cada casa (id de casa -> vehículos), para buscar por marca, modelo o color. */
  private vehiculosPorCasa = new Map<number, Vehiculo[]>();

  pageSize = 10;
  currentPage = 1;

  id: number | null = null;
  direccion = '';
  /** true mientras se registra/actualiza/elimina: evita el doble clic y bloquea el botón. */
  guardando = false;

  // ---- Carga masiva desde Excel ----
  archivoExcel: File | null = null;
  importando = false;
  resultadoImport: ResultadoImportacion | null = null;
  errorImport = '';

  private readonly terminos = inject(TerminologiaService);
  /** En una empresa no hay sesiones de locatario. */
  get esEmpresa(): boolean {
    return this.terminos.tipo() === 'empresa';
  }

  constructor(
    private casasService: CasasService,
    private reportes: ReportesService,
    private alertas: AlertasService,
    private vehiculosService: VehiculosService,
    private terminologia: TerminologiaService,
  ) {
    addIcons({ cloudUploadOutline, createOutline, downloadOutline, trashOutline });
  }

  ngOnInit() {
    this.cargarCasas();
    this.vehiculosService.findAll().subscribe({
      next: (vehiculos) => {
        this.vehiculosPorCasa = new Map();
        for (const v of vehiculos) {
          const idCasa = v.casa?.id;
          if (idCasa == null) continue;
          this.vehiculosPorCasa.set(idCasa, [...(this.vehiculosPorCasa.get(idCasa) ?? []), v]);
        }
        this.filtrarCasas();
      },
      error: (err) => this.alertas.errorCarga('No se pudieron cargar los vehículos', err),
    });
  }

  cargarCasas() {
    this.casasService.findAll().subscribe({
      next: (data) => {
        this.casas = data;
        this.filtrarCasas(); // respeta lo escrito en el buscador
      },
      error: (err) => this.alertas.errorCarga('No se pudieron cargar las casas', err),
    });
  }

  /** Busca por dirección, residentes (nombre, RUT, correo, teléfono) o vehículos (patente, marca, modelo, color). */
  filtrarCasas() {
    this.casasFiltradas = this.casas.filter((c) =>
      coincide(this.busqueda, [
        c.direccion,
        ...(c.residentes ?? []).flatMap((r) => [r.nombre, r.rut, r.email, r.telefono]),
        ...(c.vehiculos ?? []).map((v) => v.patente),
        ...(this.vehiculosPorCasa.get(c.id) ?? []).flatMap((v) => [
          v.patente,
          v.marca,
          v.modelo,
          v.color,
          v.tipo_vehiculo,
        ]),
      ]),
    );
    this.currentPage = 1;
    this.actualizarPaginacion();
  }

  alBuscar(texto: string) {
    this.busqueda = texto;
    this.filtrarCasas();
  }

  /** Baja en Excel solo las casas que coinciden con la búsqueda (sesión del administrador). */
  descargarBusqueda() {
    if (this.descargandoBusqueda) return;
    this.descargandoBusqueda = true;
    this.reportes.descargarCasasExcel(this.busqueda).subscribe({
      next: (blob) => {
        this.guardarArchivo(blob, `casas-${new Date().toISOString().slice(0, 10)}.xlsx`);
        this.descargandoBusqueda = false;
        void this.alertas.exito('Excel descargado.');
      },
      error: (err) => {
        this.descargandoBusqueda = false;
        this.alertas.error('No se pudo generar el Excel', err);
      },
    });
  }

  actualizarPaginacion() {
    const start = (this.currentPage - 1) * this.pageSize;
    const end = start + this.pageSize;
    this.paginatedCasas = this.casasFiltradas.slice(start, end);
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
    return Math.ceil(this.casasFiltradas.length / this.pageSize);
  }

  /** Dueño de la casa (el residente marcado como dueño). */
  duenoDe(casa: Casa) {
    return casa.residentes?.find((r) => r.es_dueno);
  }

  patentesDe(casa: Casa): string {
    return (casa.vehiculos ?? []).map((v) => v.patente).join(', ');
  }

  /** Valida el formulario. Devuelve el problema encontrado, o '' si está todo bien. */
  private validarFormulario(): string {
    const direccion = this.direccion.trim();
    if (!direccion) return 'Ingresa la dirección de la casa.';
    if (direccion.length > 150) return 'La dirección no puede superar los 150 caracteres.';
    return '';
  }

  async ingresarCasa() {
    if (this.guardando) return;

    const problema = this.validarFormulario();
    if (problema) {
      await this.alertas.advertencia(problema);
      return;
    }

    const payload: CreateCasaDto = { direccion: this.direccion.trim().replace(/\s+/g, ' ') };
    const id = this.id;
    const nombre = this.terminologia.protegido(payload.direccion);

    this.guardando = true;
    try {
      if (id) {
        await firstValueFrom(this.casasService.update(id, payload));
      } else {
        await firstValueFrom(this.casasService.create(payload));
      }
      this.limpiarFormulario();
      // El aviso sale apenas se guarda; la lista se refresca en segundo plano.
      void this.alertas.exito(
        id ? `Casa actualizada correctamente: ${nombre}.` : `Casa registrada correctamente: ${nombre}.`,
      );
      this.cargarCasas();
    } catch (err) {
      await this.alertas.error(
        id ? 'No se pudo actualizar la casa' : 'No se pudo registrar la casa',
        err,
      );
    } finally {
      this.guardando = false;
    }
  }

  editarCasa(casa: Casa) {
    this.id = casa.id;
    this.direccion = casa.direccion;
  }

  async eliminarCasa(casa: Casa) {
    if (this.guardando) return;

    // Al borrar una casa, sus vehículos se eliminan y sus residentes quedan sin casa: se avisa antes.
    const nVehiculos = casa.vehiculos?.length ?? 0;
    const nResidentes = casa.residentes?.length ?? 0;
    const efectos: string[] = [];
    if (nVehiculos) efectos.push(`se eliminarán sus ${nVehiculos} vehículo${nVehiculos > 1 ? 's' : ''}`);
    if (nResidentes) {
      efectos.push(
        `${nResidentes} residente${nResidentes > 1 ? 's quedarán' : ' quedará'} sin casa asignada`,
      );
    }
    const nombre = this.terminologia.protegido(casa.direccion);
    const detalle = efectos.length ? ` Además, ${efectos.join(' y ')}.` : '';

    const confirmado = await this.alertas.confirmar(
      'Eliminar casa',
      `¿Seguro que deseas eliminar la casa ${nombre}?${detalle} Esta acción no se puede deshacer.`,
      'Eliminar',
    );
    if (!confirmado) return;

    this.guardando = true;
    try {
      await firstValueFrom(this.casasService.remove(casa.id));
      if (this.id === casa.id) this.limpiarFormulario();
      void this.alertas.exito(`Casa eliminada correctamente: ${nombre}.`);
      this.cargarCasas();
    } catch (err) {
      await this.alertas.error('No se pudo eliminar la casa', err);
    } finally {
      this.guardando = false;
    }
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
    this.direccion = '';
  }

  // ---------- Carga masiva desde Excel ----------

  /** Baja los datos ya registrados (casas, dueños y vehículos) con las mismas columnas de la plantilla. */
  descargarDatos() {
    this.errorImport = '';
    this.reportes.descargarCasasExcel().subscribe({
      next: (blob) => {
        this.guardarArchivo(blob, `casas-duenos-${new Date().toISOString().slice(0, 10)}.xlsx`);
        void this.alertas.exito('Excel con los datos registrados descargado.');
      },
      error: (err) => this.alertas.error('No se pudo descargar el Excel con los datos', err),
    });
  }

  descargarPlantilla() {
    this.errorImport = '';
    this.casasService.descargarPlantilla().subscribe({
      next: (blob) => {
        this.guardarArchivo(blob, 'plantilla-casas-duenos.xlsx');
        void this.alertas.exito('Plantilla descargada.');
      },
      error: (err) => this.alertas.error('No se pudo descargar la plantilla', err),
    });
  }

  onArchivoSeleccionado(event: Event) {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0] ?? null;
    this.resultadoImport = null;
    this.errorImport = '';
    if (archivo && !archivo.name.toLowerCase().endsWith('.xlsx')) {
      this.archivoExcel = null;
      input.value = '';
      this.errorImport = 'Solo se aceptan archivos Excel .xlsx.';
      return;
    }
    this.archivoExcel = archivo;
  }

  subirExcel(input: HTMLInputElement) {
    if (!this.archivoExcel || this.importando) return;
    this.importando = true;
    this.errorImport = '';
    this.resultadoImport = null;
    this.casasService.importarExcel(this.archivoExcel).subscribe({
      next: (res) => {
        this.resultadoImport = res;
        this.importando = false;
        this.archivoExcel = null;
        input.value = '';
        this.cargarCasas();
        this.avisarResultadoImportacion(res);
      },
      error: (err) => {
        this.importando = false;
        // El archivo no se cargó: se deja también el texto en pantalla por si cierran el aviso.
        this.errorImport = this.alertas.mensajeDeError(err, 'No se pudo procesar el archivo.');
        void this.alertas.error('No se pudo cargar el Excel', err);
      },
    });
  }

  /** Resume en un aviso cómo salió la carga masiva (el detalle fila por fila queda en la tabla). */
  private avisarResultadoImportacion(res: ResultadoImportacion) {
    if (res.con_error === 0 && res.creados > 0) {
      void this.alertas.exito(
        `Carga completada: ${res.creados} de ${res.total} filas registradas` +
          (res.omitidos ? ` (${res.omitidos} ya existían y se omitieron).` : '.'),
      );
    } else if (res.creados > 0) {
      void this.alertas.advertencia(
        `Se cargaron ${res.creados} de ${res.total} filas. ${res.con_error} tuvieron error y no se cargaron: revisa el detalle más abajo, corrígelas y vuelve a subirlas.`,
      );
    } else if (res.con_error > 0) {
      void this.alertas.advertencia(
        `No se cargó ninguna fila: ${res.con_error} tuvieron error. Revisa el detalle más abajo.`,
      );
    } else {
      void this.alertas.advertencia(
        res.total
          ? 'Todas las filas ya estaban registradas, no se agregó nada nuevo.'
          : 'El archivo no tiene filas para cargar.',
      );
    }
  }

  get filasCreadas() {
    return (this.resultadoImport?.resultados ?? []).filter((r) => r.estado === 'creado');
  }

  get filasConError() {
    return (this.resultadoImport?.resultados ?? []).filter((r) => r.estado === 'error');
  }

  /**
   * CSV con las contraseñas temporales (solo existen en esta respuesta; no se pueden recuperar después).
   * Separador ";" y BOM para que Excel en español lo abra bien con tildes.
   */
  descargarCredenciales() {
    const celda = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lineas = [
      [this.terminologia.t('Dirección casa'), 'Nombre', 'RUT', 'Correo (usuario)', 'Contraseña temporal'].map(celda).join(';'),
      ...this.filasCreadas.map((r) =>
        [r.casa, r.nombre, r.rut, r.email, r.password ?? ''].map(celda).join(';'),
      ),
    ];
    const blob = new Blob(['\uFEFF' + lineas.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    this.guardarArchivo(blob, 'credenciales-duenos.csv');
  }

  private guardarArchivo(blob: Blob, nombre: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombre;
    a.click();
    URL.revokeObjectURL(url);
  }
}
