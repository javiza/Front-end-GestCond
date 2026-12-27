import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import { CommonModule } from '@angular/common';
import { coincide } from 'src/app/shared/utils/busqueda';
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
  IonCheckbox,
  ToastController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { createOutline, trashOutline, peopleOutline, calendarOutline, logoWhatsapp, refreshOutline } from 'ionicons/icons';
import { TrabajosService, Trabajo, CreateTrabajoDto, EstadoTrabajo, EstadoAviso } from 'src/app/core/services/trabajos/trabajos.service';
import { PersonalService, Personal } from 'src/app/core/services/personal/personal.service';
import { ListaAdminComponent } from 'src/app/shared/components/lista-admin/lista-admin.component';
import { FormAccionesComponent } from 'src/app/shared/components/form-acciones/form-acciones.component';
const ESTADOS: { valor: EstadoTrabajo; etiqueta: string; clase: string }[] = [
  { valor: 'ASIGNADO', etiqueta: 'Sin respuesta', clase: 'bg-gray-200 text-gray-800' },
  { valor: 'TERMINADO', etiqueta: 'Terminado', clase: 'bg-green-100 text-green-800' },
  { valor: 'PENDIENTE', etiqueta: 'Pendiente', clase: 'bg-yellow-100 text-yellow-800' },
  { valor: 'NO_TERMINADO', etiqueta: 'No se terminó', clase: 'bg-orange-100 text-orange-800' },
  { valor: 'NO_REALIZADO', etiqueta: 'No se realizó', clase: 'bg-red-100 text-red-800' },
];

const AVISOS: Record<EstadoAviso, { etiqueta: string; clase: string }> = {
  SIN_ENVIAR: { etiqueta: 'No se avisó', clase: 'text-gray-500' },
  PENDIENTE: { etiqueta: 'En espera: el trabajador debe escribir al WhatsApp de la comunidad', clase: 'text-yellow-700' },
  ENVIADO: { etiqueta: 'Aviso enviado', clase: 'text-green-700' },
  FALLIDO: { etiqueta: 'No se pudo enviar', clase: 'text-red-700' },
  SIN_TELEFONO: { etiqueta: 'El trabajador no tiene teléfono', clase: 'text-red-700' },
};

@Component({
  selector: 'app-trabajos-personal',
  templateUrl: './trabajos-personal.component.html',
  styleUrls: ['./trabajos-personal.component.scss'],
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
    IonCheckbox,
  ],
})
export class TrabajosPersonalComponent implements OnInit {
  trabajos: Trabajo[] = [];
  trabajosFiltrados: Trabajo[] = [];
  paginatedTrabajos: Trabajo[] = [];
  busqueda = '';
  personalInterno: Personal[] = [];
  filtroEstado: EstadoTrabajo | '' = '';
  readonly estados = ESTADOS;
  notificar = true;

  // paginación
  pageSize = 10;
  currentPage = 1;

  // formulario
  id: number | null = null;
  trabajo_realizado = '';
  fecha_inicio = '';
  fecha_termino = '';
  id_personal_interno: number | null = null;

  private alertas = inject(AlertasService);

  constructor(
    private trabajosService: TrabajosService,
    private personalService: PersonalService,
    private toast: ToastController
  ) {
    addIcons({ createOutline, trashOutline, peopleOutline, calendarOutline, logoWhatsapp, refreshOutline });
  }

  ngOnInit() {
    this.cargarTrabajos();
    this.cargarPersonal();
  }

  cargarPersonal() {
    this.personalService.findAll().subscribe({
      next: (data) => (this.personalInterno = data),
      error: (err) => this.alertas.errorCarga('No se pudo cargar el personal interno', err),
    });
  }

  cargarTrabajos() {
    this.trabajosService.findAll().subscribe({
      next: (data) => {
        this.trabajos = data;
        this.filtrarLista(); // respeta lo escrito en el buscador
      },
      error: (err) => this.alertas.errorCarga('No se pudieron cargar los trabajos', err),
    });
  }

  /** Busca en la lista (sin mayúsculas ni tildes): cada palabra escrita debe aparecer en algún dato. */
  filtrarLista() {
    this.trabajosFiltrados = this.trabajos.filter(
      (x) =>
        (!this.filtroEstado || x.estado === this.filtroEstado) &&
        coincide(this.busqueda, [x.trabajo_realizado, x.fecha_inicio, x.fecha_termino, x.personal_interno?.nombre, x.personal_interno?.rut, x.personal_interno?.cargo, this.etiquetaEstado(x.estado), x.observacion_trabajador]),
    );
    this.currentPage = 1;
    this.actualizarPaginacion();
  }

  etiquetaEstado(e: EstadoTrabajo): string {
    return ESTADOS.find((x) => x.valor === e)?.etiqueta ?? e;
  }

  claseEstado(e: EstadoTrabajo): string {
    return ESTADOS.find((x) => x.valor === e)?.clase ?? '';
  }

  aviso(t: Trabajo) {
    return AVISOS[t.aviso_estado] ?? AVISOS.SIN_ENVIAR;
  }

  /** Cantidad de trabajos por estado (sobre todos, sin filtros) para las etiquetas del resumen. */
  cuantos(e: EstadoTrabajo): number {
    return this.trabajos.filter((t) => t.estado === e).length;
  }

  cambiarFiltroEstado(e: EstadoTrabajo | '') {
    this.filtroEstado = this.filtroEstado === e ? '' : e;
    this.filtrarLista();
  }

  /** Abre WhatsApp del propio administrador con el aviso escrito: alternativa gratuita cuando el aviso quedó en espera. */
  enlaceWhatsapp(t: Trabajo): string | null {
    const tel = (t.personal_interno?.telefono ?? '').replace(/\D/g, '');
    if (!tel) return null;
    const fmt = (f?: string | null) => (f ? new Date(f).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' }) : 'sin definir');
    const texto = `Hola ${t.personal_interno?.nombre ?? ''}, se te asignó el trabajo: ${t.trabajo_realizado}. Inicio: ${fmt(t.fecha_inicio)}. Término: ${fmt(t.fecha_termino)}.`;
    return `https://wa.me/${tel}?text=${encodeURIComponent(texto)}`;
  }

  reenviar(t: Trabajo) {
    this.trabajosService.reenviar(t.id).subscribe({
      next: async (r) => {
        await this.presentToast(
          r.aviso_estado === 'ENVIADO'
            ? 'Aviso enviado al trabajador.'
            : r.aviso_estado === 'PENDIENTE'
              ? 'En espera: se enviará cuando el trabajador escriba al WhatsApp de la comunidad.'
              : 'No se pudo enviar el aviso: ' + this.aviso(r).etiqueta + '.',
        );
        this.cargarTrabajos();
      },
      error: (err) => this.alertas.error('No se pudo reenviar el aviso', err),
    });
  }

  alBuscar(texto: string) {
    this.busqueda = texto;
    this.filtrarLista();
  }

  actualizarPaginacion() {
    const start = (this.currentPage - 1) * this.pageSize;
    const end = start + this.pageSize;
    this.paginatedTrabajos = this.trabajosFiltrados.slice(start, end);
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
    return Math.ceil(this.trabajosFiltrados.length / this.pageSize);
  }

  async ingresarTrabajo() {
    if (!this.trabajo_realizado || !this.id_personal_interno) {
      await this.presentToast('Completa todos los campos obligatorios.');
      return;
    }

    const payload: CreateTrabajoDto = {
      trabajo_realizado: this.trabajo_realizado.trim(),
      fecha_inicio: this.fecha_inicio || undefined,
      fecha_termino: this.fecha_termino || undefined,
      id_personal_interno: this.id_personal_interno,
      // Al crear se avisa según el check; al editar solo si se marca (si cambia el trabajador, el backend avisa solo)
      notificar: this.id ? (this.notificar ? true : undefined) : this.notificar,
    };

    if (this.id) {
      this.trabajosService.update(this.id, payload).subscribe({
        next: async () => {
          await this.presentToast('Trabajo actualizado correctamente.');
          this.limpiarFormulario();
          this.cargarTrabajos();
        },
        error: (err) => this.alertas.error('No se pudo actualizar el trabajo', err),
      });
    } else {
      this.trabajosService.create(payload).subscribe({
        next: async () => {
          await this.presentToast('Trabajo registrado correctamente.');
          this.limpiarFormulario();
          this.cargarTrabajos();
        },
        error: (err) => this.alertas.error('No se pudo registrar el trabajo', err),
      });
    }
  }

  editarTrabajo(trabajo: Trabajo) {
    this.id = trabajo.id;
    this.trabajo_realizado = trabajo.trabajo_realizado;
    this.fecha_inicio = trabajo.fecha_inicio;
    this.fecha_termino = trabajo.fecha_termino || '';
    this.id_personal_interno = trabajo.personal_interno?.id || null;
    this.notificar = false;
  }

  async eliminarTrabajo(trabajo: Trabajo) {
    const confirmado = await this.alertas.confirmar(
      'Eliminar trabajo',
      `¿Seguro que deseas eliminar el trabajo "${trabajo.trabajo_realizado}"?`,
      'Eliminar',
    );
    if (!confirmado) return;
    this.trabajosService.remove(trabajo.id).subscribe({
      next: async () => {
        await this.presentToast('Trabajo eliminado.');
        this.cargarTrabajos();
      },
      error: (err) => this.alertas.error('No se pudo eliminar el trabajo', err),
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
    this.trabajo_realizado = '';
    this.fecha_inicio = '';
    this.fecha_termino = '';
    this.id_personal_interno = null;
    this.notificar = true;
  }

  private async presentToast(msg: string) {
    const t = await this.toast.create({ message: msg, duration: 2500, position: 'bottom' });
    await t.present();
  }
}
