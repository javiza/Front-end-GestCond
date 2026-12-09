import { CommonModule } from '@angular/common';
import { coincide } from 'src/app/shared/utils/busqueda';
import { Component, OnInit, Input } from '@angular/core';
import { FormsModule } from '@angular/forms';

import {
    IonSelect,
  IonSelectOption,
  IonToggle,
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
  Personal,
  PersonalService,
  CreatePersonalDto,
} from 'src/app/core/services/personal/personal.service';
import { EmpresasContratistasService, EmpresaContratista } from 'src/app/core/services/empresa-contratista/empresas-contratistas.service';


import { ListaAdminComponent } from 'src/app/shared/components/lista-admin/lista-admin.component';
import { FormAccionesComponent } from 'src/app/shared/components/form-acciones/form-acciones.component';
@Component({
  selector: 'app-registrar-personal',
  templateUrl: './registrar-personal.component.html',
  styleUrls: ['./registrar-personal.component.scss'],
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
    
    IonSelect,
    IonSelectOption,
    IonToggle,
],
})
export class RegistrarPersonalComponent implements OnInit {
  @Input() modo: 'registrar' | 'listar' = 'registrar';
  personalList: Personal[] = [];
  personalFiltrado: Personal[] = [];
  paginatedPersonal: Personal[] = [];
  busqueda = '';
  empresas: EmpresaContratista[] = [];

  // Paginación
  pageSize = 3;
  currentPage = 1;

  // Formulario
  id: number | null = null;
  nombre = '';
  rut = '';
  cargo = '';
  telefono = '';
  id_empresa_contratista: number | null = null;
  activo = true;

  constructor(
    private personalService: PersonalService,
    private empresasService: EmpresasContratistasService,
    private toast: ToastController
  ) {
    addIcons({ createOutline, trashOutline });
  }

  ngOnInit() {
    this.cargarPersonal();
    this.cargarEmpresas();
  }

  cargarEmpresas() {
    this.empresasService.findAll().subscribe({
      next: (data) => (this.empresas = data),
      error: (err) => console.error('Error al cargar empresas:', err),
    });
  }

  cargarPersonal() {
    this.personalService.findAll().subscribe({
      next: (data) => {
        this.personalList = data;
        this.filtrarLista(); // respeta lo escrito en el buscador
      },
      error: (err) => console.error('Error al cargar personal:', err),
    });
  }

  /** Busca en la lista (sin mayúsculas ni tildes): cada palabra escrita debe aparecer en algún dato. */
  filtrarLista() {
    this.personalFiltrado = this.personalList.filter((x) =>
      coincide(this.busqueda, [x.nombre, x.rut, x.cargo, x.telefono, x.activo ? 'activo' : 'inactivo', x.empresa_contratista?.nombre_empresa, x.empresa_contratista?.nombre_encargado]),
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
    this.paginatedPersonal = this.personalFiltrado.slice(start, end);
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
    return Math.ceil(this.personalFiltrado.length / this.pageSize);
  }

  // Validar formato RUT
  validarRut(rut: string): boolean {
    if (!rut) return false;
    const rutLimpio = rut.replace(/\./g, '').replace(/-/g, '').toUpperCase();
    const cuerpo = rutLimpio.slice(0, -1);
    let dv = rutLimpio.slice(-1);
    if (!/^\d+$/.test(cuerpo)) return false;

    let suma = 0;
    let multiplo = 2;
    for (let i = cuerpo.length - 1; i >= 0; i--) {
      suma += parseInt(cuerpo.charAt(i), 10) * multiplo;
      multiplo = multiplo < 7 ? multiplo + 1 : 2;
    }

    const dvEsperado = 11 - (suma % 11);
    const dvFinal =
      dvEsperado === 11 ? '0' : dvEsperado === 10 ? 'K' : dvEsperado.toString();

    return dv === dvFinal;
  }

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

  async ingresarPersonal() {
    if (!this.nombre || !this.rut || !this.cargo) {
      await this.presentToast('Completa todos los campos obligatorios.');
      return;
    }

    if (!this.validarRut(this.rut)) {
      await this.presentToast('El RUT ingresado no es válido.');
      return;
    }

    const payload: CreatePersonalDto = {
      nombre: this.nombre.trim(),
      // El backend exige el formato 12345678-9 (sin puntos y con guion)
      rut: this.formatearRut(this.rut).replace(/\./g, ''),
      cargo: this.cargo.trim(),
      // vacío = sin teléfono (el backend lo normaliza a +56...)
      telefono: this.telefono.trim(),
      id_empresa_contratista: this.id_empresa_contratista ?? undefined,
      activo: this.activo,
    };

    if (this.id) {
      this.personalService.update(this.id, payload).subscribe({
        next: async () => {
          await this.presentToast('Personal actualizado correctamente.');
          this.limpiarFormulario();
          this.cargarPersonal();
        },
        error: async (err) => {
          console.error('Error al actualizar personal:', err);
          await this.presentToast(
            err.status === 400 && /tel[eé]fono/i.test(JSON.stringify(err.error))
              ? 'Teléfono inválido. Usa el formato +56912345678.'
              : 'No se pudo actualizar el registro.',
          );
        },
      });
    } else {
      this.personalService.create(payload).subscribe({
        next: async () => {
          await this.presentToast('Personal registrado correctamente.');
          this.limpiarFormulario();
          this.cargarPersonal();
        },
        error: async (err) => {
          console.error('Error al crear personal:', err);
          if (err.status === 409) {
            await this.presentToast('El RUT ya está registrado.');
          } else if (err.status === 400 && /tel[eé]fono/i.test(JSON.stringify(err.error))) {
            await this.presentToast('Teléfono inválido. Usa el formato +56912345678.');
          } else {
            await this.presentToast('Error al registrar el personal.');
          }
        },
      });
    }
  }

  editarPersonal(p: Personal) {
    this.id = p.id;
    this.nombre = p.nombre;
    this.rut = this.formatearRut(p.rut); // se guarda sin guion
    this.cargo = p.cargo;
    this.telefono = p.telefono ?? '';
    this.id_empresa_contratista = p.empresa_contratista?.id ?? null;

    this.activo = p.activo;
  }

  eliminarPersonal(p: Personal) {
    if (!confirm(`¿Seguro que deseas eliminar a ${p.nombre}?`)) return;
    this.personalService.remove(p.id).subscribe({
      next: async () => {
        await this.presentToast('Registro eliminado.');
        this.cargarPersonal();
      },
      error: async () => {
        await this.presentToast('Error al eliminar registro.');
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
    this.nombre = '';
    this.rut = '';
    this.cargo = '';
    this.telefono = '';
    this.id_empresa_contratista = null;
    this.activo = true;
  }

  private async presentToast(msg: string) {
    const t = await this.toast.create({ message: msg, duration: 2500, position: 'bottom' });
    await t.present();
  }
}
