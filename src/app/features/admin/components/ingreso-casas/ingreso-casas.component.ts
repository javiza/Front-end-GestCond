import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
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

  // ---- Carga masiva desde Excel ----
  archivoExcel: File | null = null;
  importando = false;
  resultadoImport: ResultadoImportacion | null = null;
  errorImport = '';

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
      error: (err) => console.error('Error al cargar vehículos:', err),
    });
  }

  cargarCasas() {
    this.casasService.findAll().subscribe({
      next: (data) => {
        this.casas = data;
        this.filtrarCasas(); // respeta lo escrito en el buscador
      },
      error: (err) => console.error('Error al cargar casas:', err),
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

  ingresarCasa() {
    const payload: CreateCasaDto = {
      direccion: this.direccion.trim(),
    };

    if (this.id) {
      this.casasService.update(this.id, payload).subscribe({
        next: () => {
          this.limpiarFormulario();
          this.cargarCasas();
        },
        error: (err) => console.error('Error al actualizar casa:', err),
      });
    } else {
      this.casasService.create(payload).subscribe({
        next: () => {
          this.limpiarFormulario();
          this.cargarCasas();
        },
        error: (err) => console.error('Error al crear casa:', err),
      });
    }
  }

  editarCasa(casa: Casa) {
    this.id = casa.id;
    this.direccion = casa.direccion;
  }

  eliminarCasa(casa: Casa) {
    if (!confirm(`¿Seguro que deseas eliminar la casa ${casa.direccion}?`)) return;
    this.casasService.remove(casa.id).subscribe({
      next: () => this.cargarCasas(),
      error: (err) => console.error('Error al eliminar casa:', err),
    });
  }

  cancelarEdicion() {
    if (confirm('¿Deseas cancelar la edición actual?')) {
      this.limpiarFormulario();
    }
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
      next: (blob) =>
        this.guardarArchivo(blob, `casas-duenos-${new Date().toISOString().slice(0, 10)}.xlsx`),
      error: () => (this.errorImport = 'No se pudo descargar el Excel con los datos.'),
    });
  }

  descargarPlantilla() {
    this.casasService.descargarPlantilla().subscribe({
      next: (blob) => this.guardarArchivo(blob, 'plantilla-casas-duenos.xlsx'),
      error: () => (this.errorImport = 'No se pudo descargar la plantilla.'),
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
      },
      error: (err) => {
        this.importando = false;
        const msg = err?.error?.message;
        this.errorImport = Array.isArray(msg)
          ? msg.join(' ')
          : msg || 'No se pudo procesar el archivo.';
      },
    });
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
