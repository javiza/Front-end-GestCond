import { CommonModule } from '@angular/common';
import { coincide } from 'src/app/shared/utils/busqueda';
import { Component, OnInit } from '@angular/core';
import { VehiculosService, Vehiculo } from 'src/app/core/services/vehiculos/vehiculos.service';
import { FormsModule } from '@angular/forms';

import {
  IonItem,
  IonLabel,
  IonInput,
  IonButton,
  IonIcon,
  IonSelect,
  IonSelectOption,
  ToastController,
} from '@ionic/angular/standalone';

import { addIcons } from 'ionicons';

import {
  createOutline,
  trashOutline,
  peopleOutline,
  homeOutline,
} from 'ionicons/icons';

import {
  FamiliaresService,
  Familiar,
} from 'src/app/core/services/familiares/familiares.service';

import {
  ResidentesService,
  Residente,
} from 'src/app/core/services/residentes/residentes.service';
import { TerminologiaService } from 'src/app/core/services/terminologia/terminologia.service';
import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';

import { ListaAdminComponent } from 'src/app/shared/components/lista-admin/lista-admin.component';
import { FormAccionesComponent } from 'src/app/shared/components/form-acciones/form-acciones.component';
@Component({
  selector: 'app-ingreso-familiares',
  templateUrl: './ingreso-familiares.component.html',
  styleUrls: ['./ingreso-familiares.component.scss'],
  standalone: true,
  imports: [ListaAdminComponent, FormAccionesComponent, 
    UnidadPipe,
    CommonModule,
    FormsModule,
    IonItem,
    IonLabel,
    IonInput,
    IonButton,
    IonIcon,
    IonSelect,
    IonSelectOption,
  ],
})
export class IngresoFamiliaresComponent implements OnInit {
  familiares: Familiar[] = [];
  familiaresFiltrados: Familiar[] = [];
  paginatedFamiliares: Familiar[] = [];
  busqueda = '';

  residentes: Residente[] = [];
  /** Vehículos de cada casa (id de casa -> vehículos), para buscar y mostrar los de cada familiar. */
  vehiculosPorCasa = new Map<number, Vehiculo[]>();

  residentesFiltrados: Residente[] = [];
busquedaResidente = '';

  // PAGINACIÓN
  pageSize = 10;
  currentPage = 1;

  // FORMULARIO
  id: number | null = null;

  nombre = '';
  rut = '';
  parentesco = '';
  telefono = '';
  email = '';

  id_residente: number | null = null;

  residenteSeleccionado = '';

  constructor(
    private familiaresService: FamiliaresService,
    private residentesService: ResidentesService,
    private vehiculosService: VehiculosService,
    private toast: ToastController,
    private terminologia: TerminologiaService
  ) {
    addIcons({
      createOutline,
      trashOutline,
      peopleOutline,
      homeOutline,
    });
  }

  ngOnInit() {
    this.cargarFamiliares();
    this.cargarResidentes();
    this.vehiculosService.findAll().subscribe({
      next: (vehiculos) => {
        this.vehiculosPorCasa = new Map();
        for (const v of vehiculos) {
          const idCasa = v.casa?.id;
          if (idCasa == null) continue;
          this.vehiculosPorCasa.set(idCasa, [...(this.vehiculosPorCasa.get(idCasa) ?? []), v]);
        }
        this.filtrarLista();
      },
      error: (err) => console.error('Error cargando vehículos:', err),
    });
  }

  /** Vehículos registrados a nombre del propio familiar. */
  vehiculosDe(familiar: Familiar): Vehiculo[] {
    const idCasa = familiar.residente?.casa?.id;
    if (idCasa == null) return [];
    return (this.vehiculosPorCasa.get(idCasa) ?? []).filter((v) => v.familiar?.id === familiar.id);
  }

  /** Dato del familiar; si no lo tiene (es opcional) se usa el del propietario de la casa. */
  dato(familiar: Familiar, campo: 'rut' | 'telefono' | 'email'): { valor: string; delPropietario: boolean } {
    const propio = familiar[campo];
    if (propio) return { valor: propio, delPropietario: false };
    const dePropietario = familiar.residente?.[campo];
    return dePropietario
      ? { valor: dePropietario, delPropietario: true }
      : { valor: '-', delPropietario: false };
  }

  cargarFamiliares() {
    this.familiaresService.findAll().subscribe({
      next: (data) => {
        this.familiares = data;
        this.filtrarLista(); // respeta lo escrito en el buscador
      },

      error: (err) => {
        console.error('Error cargando familiares:', err);
      },
    });
  }

 cargarResidentes() {
  this.residentesService.findAll().subscribe({
    next: (data) => {

      this.residentes = data;
    },

    error: (err) => {
      console.error('Error cargando residentes:', err);
    },
  });
 }
// cargarResidentes() {
//   console.log('TOKEN:', localStorage.getItem('token'));

//   console.log('URL API:', this.residentesService);

//   this.residentesService.findAll().subscribe({
//     next: (data) => {
//       console.log('RESIDENTES API:', data);

//       this.residentes = data;
//     },

//     error: (err) => {
//       console.error('ERROR API:', err);
//     }
//   });
// }

filtrarResidentes() {

  const texto =
    this.busquedaResidente
      .toLowerCase()
      .trim();

  if (!texto) {

    this.residentesFiltrados = [];
    return;
  }

  this.residentesFiltrados =
    this.residentes.filter((r) => {

      const nombre =
        r.nombre?.toLowerCase() || '';

      const casa =
        r.casa?.direccion?.toLowerCase() || '';

      return (
        nombre.includes(texto) ||
        casa.includes(texto)
      );

    });

}
// =========================
// RUT CHILENO
// =========================

validarRut(rut: string): boolean {

  if (!rut) return false;

  const rutLimpio = rut
    .replace(/\./g, '')
    .replace(/-/g, '')
    .toUpperCase();

  if (!/^[0-9]{7,8}[0-9K]$/.test(rutLimpio)) {
    return false;
  }

  const cuerpo = rutLimpio.slice(0, -1);
  const dv = rutLimpio.slice(-1);

  let suma = 0;
  let multiplo = 2;

  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += Number(cuerpo[i]) * multiplo;
    multiplo = multiplo < 7 ? multiplo + 1 : 2;
  }

  const esperado = 11 - (suma % 11);

  const dvFinal =
    esperado === 11
      ? '0'
      : esperado === 10
      ? 'K'
      : esperado.toString();

  return dv === dvFinal;
}


formatearRut(rut:string):string {

  if (!rut) return '';

  let limpio = rut
    .replace(/[^0-9kK]/g,'')
    .toUpperCase();

  let cuerpo = limpio.slice(0,-1);

  const dv = limpio.slice(-1);

  cuerpo = cuerpo.replace(
    /\B(?=(\d{3})+(?!\d))/g,
    '.'
  );

  return cuerpo + '-' + dv;
}


onRutInput(event:any){

  const value =
    event.target.value ?? '';

  this.rut =
    this.formatearRut(value);
}
  /** Busca en la lista (sin mayúsculas ni tildes): cada palabra escrita debe aparecer en algún dato. */
  filtrarLista() {
    this.familiaresFiltrados = this.familiares.filter((x) =>
      coincide(this.busqueda, [x.nombre, x.rut, x.parentesco, x.telefono, x.email, x.residente?.nombre, x.residente?.rut, x.residente?.telefono, x.residente?.email, x.residente?.casa?.direccion, ...this.vehiculosDe(x).flatMap((v) => [v.patente, v.marca, v.modelo, v.color, v.tipo_vehiculo])]),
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

    this.paginatedFamiliares =
      this.familiaresFiltrados.slice(start, end);
  }

  get totalPages() {
    return Math.ceil(
      this.familiaresFiltrados.length / this.pageSize
    );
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

  onResidenteChange(event: any) {
    const id = event.detail.value;

    this.id_residente = id;

    const residente = this.residentes.find(
      (r) => r.id === id
    );

    this.residenteSeleccionado = residente
      ? `${residente.nombre} — ${residente.casa?.direccion || this.terminologia.t('Sin casa')}`
      : '';
  }

  async ingresarFamiliar() {
    if (!this.nombre.trim()) {
      await this.presentToast(
        'El nombre es obligatorio.'
      );
      return;
    }

    if (!this.id_residente) {
      await this.presentToast(
        'Debes seleccionar un residente.'
      );
      return;
    }
    if (this.rut && !this.validarRut(this.rut)) {

  await this.presentToast(
    'RUT inválido.'
  );

  return;
}

    const payload: any = {
      nombre: this.nombre.trim(),
      rut: this.rut.replace(/\./g, '').trim() || undefined, // el backend lo exige sin puntos
      parentesco: this.parentesco.trim() || undefined,
      telefono: this.telefono.trim() || undefined,
      email: this.email.trim() || undefined,
      id_residente: this.id_residente,
    };

    if (this.id) {
      // EDITAR
      this.familiaresService
        .update(this.id, payload)
        .subscribe({
          next: async () => {
            await this.presentToast(
              'Familiar actualizado correctamente.'
            );

            this.limpiarFormulario();

            this.cargarFamiliares();
          },

          error: async (err) => {
            console.error(err);

            const m = err?.error?.message;
            await this.presentToast(
              err?.status === 400 && m
                ? (Array.isArray(m) ? m.join(' ') : String(m))
                : 'Error al actualizar familiar.'
            );
          },
        });
    } else {
      // CREAR
      this.familiaresService
        .create(payload)
        .subscribe({
          next: async () => {
            await this.presentToast(
              'Familiar registrado correctamente.'
            );

            this.limpiarFormulario();

            this.cargarFamiliares();
          },

          error: async (err) => {
            console.error(err);

            if (err.status === 409) {
              await this.presentToast(
                'El RUT ya existe.'
              );
            } else if (err.status === 400 && err.error?.message) {
              const m = err.error.message;
              await this.presentToast(Array.isArray(m) ? m.join(' ') : String(m));
            } else {
              await this.presentToast(
                'Error al registrar familiar.'
              );
            }
          },
        });
    }
  }
seleccionarResidente(residente: Residente) {

  this.id_residente = residente.id;

  this.busquedaResidente = residente.nombre;

  this.residenteSeleccionado =
    `${residente.nombre} — ${
      residente.casa?.direccion || this.terminologia.t('Sin casa')
    }`;

  // oculta lista después de elegir
  this.residentesFiltrados = [];
}
  editarFamiliar(familiar: Familiar) {
    this.id = familiar.id;

    this.nombre = familiar.nombre || '';

    this.rut = familiar.rut || '';

    this.parentesco =
      familiar.parentesco || '';

    this.telefono =
      familiar.telefono || '';

    this.email = familiar.email || '';

    this.id_residente =
      familiar.residente?.id || null;

    this.residenteSeleccionado =
      familiar.residente?.nombre || '';
  }

  eliminarFamiliar(familiar: Familiar) {
    if (
      !confirm(
        `¿Eliminar familiar ${familiar.nombre}?`
      )
    ) {
      return;
    }

    this.familiaresService
      .remove(familiar.id)
      .subscribe({
        next: async () => {
          await this.presentToast(
            'Familiar eliminado.'
          );

          this.cargarFamiliares();
        },

        error: async () => {
          await this.presentToast(
            'Error al eliminar familiar.'
          );
        },
      });
  }

  cancelarEdicion() {
    if (
      confirm(
        '¿Deseas cancelar la edición?'
      )
    ) {
      this.limpiarFormulario();
    }
  }

 limpiarFormulario() {

  this.id = null;

  this.nombre = '';
  this.rut = '';
  this.parentesco = '';
  this.telefono = '';
  this.email = '';

  this.id_residente = null;

  this.residenteSeleccionado = '';

  this.busquedaResidente = '';

  this.residentesFiltrados = [];
}

  async presentToast(msg: string) {
    const toast = await this.toast.create({
      message: msg,
      duration: 2500,
      position: 'bottom',
    });

    await toast.present();
  }
}

