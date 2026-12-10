import { CommonModule } from '@angular/common';
import { rutValido } from 'src/app/shared/utils/rut';
import { coincide } from 'src/app/shared/utils/busqueda';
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
  ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { createOutline, trashOutline } from 'ionicons/icons';
import {
  EmpresasContratistasService,
  EmpresaContratista,
  CreateEmpresaContratista,
} from 'src/app/core/services/empresa-contratista/empresas-contratistas.service';

import { ListaAdminComponent } from 'src/app/shared/components/lista-admin/lista-admin.component';
import { FormAccionesComponent } from 'src/app/shared/components/form-acciones/form-acciones.component';
@Component({
  selector: 'app-registrar-empresas',
  templateUrl: './registrar-empresas.component.html',
  styleUrls: ['./registrar-empresas.component.scss'],
  standalone: true,
  imports: [ListaAdminComponent, FormAccionesComponent, 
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
export class RegistrarEmpresasComponent implements OnInit {
  empresas: EmpresaContratista[] = [];
  empresasFiltradas: EmpresaContratista[] = [];
  paginatedEmpresas: EmpresaContratista[] = [];
  busqueda = '';

  // Paginación
  pageSize = 10;
  currentPage = 1;

  // Formulario
  id: number | null = null;
  nombre_encargado = '';
  nombre_empresa = '';
  rut = '';
  rubro = '';
  telefono = '';
  email = '';

  constructor(
    private empresasService: EmpresasContratistasService,
    private toast: ToastController
  ) {
    addIcons({ createOutline, trashOutline });
  }

  ngOnInit() {
    this.cargarEmpresas();
  }

  cargarEmpresas() {
    this.empresasService.findAll().subscribe({
      next: (data) => {
        this.empresas = data;
        this.filtrarLista(); // respeta lo escrito en el buscador
      },
      error: (err) => console.error('Error al cargar empresas:', err),
    });
  }

  /** Busca en la lista (sin mayúsculas ni tildes): cada palabra escrita debe aparecer en algún dato. */
  filtrarLista() {
    this.empresasFiltradas = this.empresas.filter((x) =>
      coincide(this.busqueda, [x.nombre_empresa, x.rut, x.nombre_encargado, x.rubro, x.telefono, x.email]),
    );
    this.currentPage = 1;
    this.actualizarPaginacion();
  }

  alBuscar(texto: string) {
    this.busqueda = texto;
    this.filtrarLista();
  }

  actualizarPaginacion() {
    const start = (this.currentPage - 1) * this.pageSize;
    const end = start + this.pageSize;
    this.paginatedEmpresas = this.empresasFiltradas.slice(start, end);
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
    return Math.ceil(this.empresasFiltradas.length / this.pageSize);
  }

  // Validar formato y dígito verificador del RUT
  validarRut(rut: string): boolean {
    // Misma regla en toda la app: 7 u 8 dígitos y dígito verificador correcto (shared/utils/rut.ts)
    return rutValido(rut);
  }

  //  Formatear RUT automáticamente mientras se escribe
  onRutInput(event: any) {
    const value = (event.target as HTMLInputElement).value ?? '';
    this.rut = this.formatearRut(value.toString());
  }

  formatearRut(rut: string): string {
    if (!rut) return '';
    let limpio = rut.replace(/[^0-9kK]/g, '').toUpperCase();
    if (limpio.length <= 1) return limpio;

    let cuerpo = limpio.slice(0, -1);
    let dv = limpio.slice(-1);
    cuerpo = cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return cuerpo + '-' + dv;
  }

  //  Crear o actualizar empresa
  async ingresarEmpresa() {
    if (this.rut && !this.validarRut(this.rut)) {
      await this.presentToast('El RUT ingresado no es válido.');
      return;
    }

    // El backend exige el RUT sin puntos (12345678-5) y no acepta "" en los campos opcionales
    // (teléfono/correo se validan por formato): se omiten si están vacíos.
    const rubro = this.rubro.trim();
    const telefono = this.telefono.replace(/[\s()-]/g, '');
    const email = this.email.trim();
    const payload: CreateEmpresaContratista = {
      nombre_encargado: this.nombre_encargado.trim(),
      nombre_empresa: this.nombre_empresa.trim(),
      rut: this.rut.replace(/\./g, '').trim().toUpperCase(),
      ...(rubro && { rubro }),
      ...(telefono && { telefono }),
      ...(email && { email }),
    };

    if (this.id) {
      this.empresasService.update(this.id, payload).subscribe({
        next: async () => {
          await this.presentToast('Empresa actualizada correctamente.');
          this.limpiarFormulario();
          this.cargarEmpresas();
        },
        error: async (err) => {
          console.error('Error al actualizar empresa:', err);
          await this.presentToast('No se pudo actualizar la empresa.');
        },
      });
    } else {
      this.empresasService.create(payload).subscribe({
        next: async () => {
          await this.presentToast('Empresa registrada correctamente.');
          this.limpiarFormulario();
          this.cargarEmpresas();
        },
        error: async (err) => {
          console.error('Error al crear empresa:', err);
          if (err.status === 409) {
            await this.presentToast('La empresa o el correo ya están registrados.');
          } else if (err.status === 400 && err.error?.message) {
            const m = err.error.message;
            await this.presentToast(Array.isArray(m) ? m.join(' · ') : m);
          } else {
            await this.presentToast('Error al registrar la empresa.');
          }
        },
      });
    }
  }

  editarEmpresa(empresa: EmpresaContratista) {
    this.id = empresa.id;
    this.nombre_encargado = empresa.nombre_encargado;
    this.nombre_empresa = empresa.nombre_empresa;
    this.rut = empresa.rut || '';
    this.rubro = empresa.rubro || '';
    this.telefono = empresa.telefono || '';
    this.email = empresa.email || '';
  }

  eliminarEmpresa(empresa: EmpresaContratista) {
    if (!confirm(`¿Seguro que deseas eliminar ${empresa.nombre_empresa}?`)) return;
    this.empresasService.remove(empresa.id).subscribe({
      next: async () => {
        await this.presentToast('Empresa eliminada.');
        this.cargarEmpresas();
      },
      error: async () => {
        await this.presentToast('Error al eliminar empresa.');
      },
    });
  }

  cancelarEdicion() {
    if (confirm('¿Deseas cancelar la edición actual?')) {
      this.limpiarFormulario();
    }
  }

  limpiarFormulario() {
    this.id = null;
    this.nombre_encargado = '';
    this.nombre_empresa = '';
    this.rut = '';
    this.rubro = '';
    this.telefono = '';
    this.email = '';
  }

  private async presentToast(msg: string) {
    const t = await this.toast.create({ message: msg, duration: 2500, position: 'bottom' });
    await t.present();
  }
}
