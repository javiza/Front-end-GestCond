import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';
import { mensajeError } from 'src/app/shared/utils/errores';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule, ToastController } from '@ionic/angular';
import {
  ComunidadItem,
  ComunidadService,
  CrearComunidadItem,
  NotificacionRegisteria,
  TipoComunidad,
} from 'src/app/core/services/comunidad/comunidad.service';
import { AuthService } from 'src/app/core/services/auth/auth.service';

@Component({
  selector: 'app-comunidad',
  standalone: true,
  imports: [UnidadPipe, CommonModule, FormsModule, IonicModule],
  template: `
    <ion-header>
      <ion-toolbar color="primary">
        <ion-buttons slot="start"><ion-back-button defaultHref="/home"></ion-back-button></ion-buttons>
        <ion-title>{{ 'Servicios de la comunidad' | unidad }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      <section class="intro">
        <h1>Servicios REGISTERIA</h1>
        <p>Gestiona encomiendas, incidentes, reservas, mantenciones y alertas.</p>
      </section>

      <ion-segment scrollable="true" [value]="tipo" (ionChange)="cambiarTipo($event.detail.value)">
        <ion-segment-button *ngFor="let opcion of tiposVisibles" [value]="opcion.value">
          <ion-label>{{ opcion.label }}</ion-label>
        </ion-segment-button>
      </ion-segment>

      <ion-card>
        <ion-card-header>
          <ion-card-title>{{ tituloFormulario }}</ion-card-title>
          <ion-card-subtitle>{{ 'Los registros quedan asociados a la comunidad de tu sesión.' | unidad }}</ion-card-subtitle>
        </ion-card-header>
        <ion-card-content>
          <ion-item>
            <ion-input label="Título" labelPlacement="stacked" [(ngModel)]="form.titulo" maxlength="120" placeholder="Escribe un título"></ion-input>
          </ion-item>
          <ion-item>
            <ion-textarea label="Detalle" labelPlacement="stacked" [(ngModel)]="form.detalle" maxlength="4000" autoGrow="true"></ion-textarea>
          </ion-item>
          <ion-item *ngIf="tipo === 'ENCOMIENDA'">
            <ion-input label="Dirección de la vivienda" labelPlacement="stacked" [(ngModel)]="form.unidad" placeholder="Dirección registrada de la casa"></ion-input>
          </ion-item>
          <ion-item *ngIf="tipo === 'RESERVA'">
            <ion-input label="Espacio común" labelPlacement="stacked" [(ngModel)]="form.recurso" placeholder="Ej. Quincho 1"></ion-input>
          </ion-item>
          <ion-item *ngIf="tipo === 'RESERVA'">
            <ion-label position="stacked">Desde</ion-label>
            <ion-input type="datetime-local" [(ngModel)]="fechaInicio"></ion-input>
          </ion-item>
          <ion-item *ngIf="tipo === 'RESERVA'">
            <ion-label position="stacked">Hasta</ion-label>
            <ion-input type="datetime-local" [(ngModel)]="fechaFin"></ion-input>
          </ion-item>
          <ion-button expand="block" class="ion-margin-top" [disabled]="guardando || !form.titulo.trim()" (click)="crear()">
            {{ guardando ? 'Guardando…' : botonCrear }}
          </ion-button>
        </ion-card-content>
      </ion-card>

      <div class="list-header">
        <h2>{{ tituloListado }}</h2>
        <ion-button fill="clear" size="small" (click)="cargar()">Actualizar</ion-button>
      </div>
      <ion-card *ngFor="let item of items">
        <ion-card-header>
          <ion-card-title>{{ item.titulo }}</ion-card-title>
          <ion-card-subtitle>{{ item.estado }} · {{ item.creado_en | date:'short' }}</ion-card-subtitle>
        </ion-card-header>
        <ion-card-content>
          <p>{{ item.detalle || 'Sin detalle adicional.' }}</p>
          <p *ngIf="item.recurso">Espacio: {{ item.recurso }}</p>
          <p *ngIf="item.fecha_inicio">Horario: {{ item.fecha_inicio | date:'short' }} – {{ item.fecha_fin | date:'short' }}</p>
          <ion-button *ngIf="tipo === 'RESERVA' && item.estado !== 'CANCELADO'" fill="outline" color="medium" size="small" (click)="cancelar(item)">Cancelar reserva</ion-button>
          <ion-button *ngIf="esOperador && item.estado !== 'RESUELTO' && item.estado !== 'ENTREGADO'" fill="outline" color="success" size="small" (click)="resolver(item)">Marcar resuelto</ion-button>
        </ion-card-content>
      </ion-card>
      <ion-card *ngIf="!cargando && !items.length">
        <ion-card-content>No hay registros para esta sección.</ion-card-content>
      </ion-card>

      <div class="list-header">
        <h2>Mis notificaciones</h2>
        <ion-button fill="clear" size="small" (click)="cargarNotificaciones()">Actualizar</ion-button>
      </div>
      <ion-card *ngFor="let aviso of notificaciones">
        <ion-card-header>
          <ion-card-title>{{ aviso.titulo }}</ion-card-title>
          <ion-card-subtitle>{{ aviso.creado_en | date:'short' }} · {{ aviso.leida_en ? 'Leída' : 'Pendiente' }}</ion-card-subtitle>
        </ion-card-header>
        <ion-card-content>
          <p>{{ aviso.mensaje }}</p>
          <ion-button *ngIf="!aviso.leida_en" fill="outline" size="small" (click)="marcarLeida(aviso)">Marcar como leída</ion-button>
        </ion-card-content>
      </ion-card>
      <ion-card *ngIf="!notificaciones.length">
        <ion-card-content>No tienes notificaciones nuevas.</ion-card-content>
      </ion-card>
      <ion-spinner *ngIf="cargando" name="crescent"></ion-spinner>
    </ion-content>
  `,
  styles: [`
    .intro { max-width: 900px; margin: 8px auto 20px; }
    .intro h1 { font-size: 1.45rem; font-weight: 700; }
    .intro p { color: var(--ion-color-medium); }
    ion-segment { max-width: 1000px; margin: 0 auto 16px; overflow-x: auto; }
    ion-card { max-width: 1000px; margin: 12px auto; }
    .list-header { max-width: 1000px; margin: 22px auto 8px; display: flex; align-items: center; justify-content: space-between; }
    .list-header h2 { font-size: 1.15rem; font-weight: 700; }
  `],
})
export class ComunidadPage implements OnInit {
  tipo: TipoComunidad = 'INCIDENTE';
  items: ComunidadItem[] = [];
  notificaciones: NotificacionRegisteria[] = [];
  cargando = false;
  guardando = false;
  fechaInicio = '';
  fechaFin = '';
  form: CrearComunidadItem = { titulo: '', detalle: '' };
  readonly esOperador: boolean;
  readonly tiposVisibles: { value: TipoComunidad; label: string }[];

  constructor(
    private readonly comunidad: ComunidadService,
    private readonly auth: AuthService,
    private readonly toast: ToastController,
  ) {
    this.esOperador = ['administrador', 'guardia'].includes(this.auth.getRol() ?? '');
    this.tiposVisibles = [
      ...(this.esOperador ? [{ value: 'ENCOMIENDA' as const, label: 'Encomiendas' }] : []),
      { value: 'INCIDENTE', label: 'Incidentes' },
      { value: 'RESERVA', label: 'Reservas' },
      { value: 'MANTENCION', label: 'Mantenciones' },
      ...(this.esOperador ? [{ value: 'EMERGENCIA' as const, label: 'Emergencias' }] : []),
    ];
  }

  ngOnInit(): void { this.cargar(); this.cargarNotificaciones(); }

  get tituloFormulario(): string {
    return ({ ENCOMIENDA: 'Registrar encomienda', INCIDENTE: 'Reportar incidente', RESERVA: 'Solicitar reserva', MANTENCION: 'Solicitar mantención', EMERGENCIA: 'Emitir alerta de emergencia' } as Record<TipoComunidad, string>)[this.tipo];
  }
  get botonCrear(): string { return this.tipo === 'RESERVA' ? 'Solicitar reserva' : 'Guardar registro'; }
  get tituloListado(): string { return `Historial de ${this.tipo.toLowerCase()}`; }

  cambiarTipo(value: string | number | undefined): void {
    if (!value) return;
    this.tipo = value as TipoComunidad;
    this.form = { titulo: '', detalle: '' };
    this.fechaInicio = '';
    this.fechaFin = '';
    this.cargar();
  }

  cargarNotificaciones(): void {
    this.comunidad.misNotificaciones().subscribe({
      next: (items) => this.notificaciones = items ?? [],
      error: () => this.notificaciones = [],
    });
  }

  marcarLeida(aviso: NotificacionRegisteria): void {
    this.comunidad.marcarLeida(aviso.id).subscribe({
      next: () => this.cargarNotificaciones(),
      error: (err) => void this.mensaje(mensajeError(err, 'No fue posible actualizar la notificación.')),
    });
  }

  cargar(): void {
    this.cargando = true;
    this.comunidad.listar(this.tipo).subscribe({
      next: (items) => { this.items = items ?? []; this.cargando = false; },
      error: (err) => { this.items = []; this.cargando = false; void this.mensaje(mensajeError(err, 'No fue posible cargar los registros.')); },
    });
  }

  crear(): void {
    if (!this.form.titulo.trim()) return;
    if (this.tipo === 'RESERVA' && (!this.form.recurso?.trim() || !this.fechaInicio || !this.fechaFin)) {
      void this.mensaje('Completa el espacio y el horario de la reserva.');
      return;
    }
    const payload: CrearComunidadItem = {
      ...this.form,
      titulo: this.form.titulo.trim(),
      ...(this.tipo === 'RESERVA' ? {
        fecha_inicio: new Date(this.fechaInicio).toISOString(),
        fecha_fin: new Date(this.fechaFin).toISOString(),
      } : {}),
    };
    this.guardando = true;
    this.comunidad.crear(this.tipo, payload).subscribe({
      next: () => {
        this.guardando = false;
        this.form = { titulo: '', detalle: '' };
        this.fechaInicio = '';
        this.fechaFin = '';
        this.cargar();
        this.cargarNotificaciones();
        void this.mensaje('Registro guardado correctamente.');
      },
      error: (err) => {
        this.guardando = false;
        void this.mensaje(mensajeError(err, 'No fue posible guardar el registro.'));
      },
    });
  }

  cancelar(item: ComunidadItem): void { this.actualizarEstado(item, 'CANCELADO'); }
  resolver(item: ComunidadItem): void { this.actualizarEstado(item, item.tipo === 'ENCOMIENDA' ? 'ENTREGADO' : 'RESUELTO'); }

  private actualizarEstado(item: ComunidadItem, estado: string): void {
    this.comunidad.cambiarEstado(item.id, estado).subscribe({
      next: () => { this.cargar(); void this.mensaje('Estado actualizado.'); },
      error: (err) => void this.mensaje(mensajeError(err, 'No fue posible actualizar el estado.')),
    });
  }

  private async mensaje(message: string): Promise<void> {
    const toast = await this.toast.create({ message, duration: 2600, position: 'bottom' });
    await toast.present();
  }
}
