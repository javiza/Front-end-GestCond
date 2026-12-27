import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';
import { CommonModule } from '@angular/common';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import { FormsModule } from '@angular/forms';
import { Component, OnInit } from '@angular/core';
import { IonButton, IonSpinner } from '@ionic/angular/standalone';
import * as QRCode from 'qrcode';
import { firstValueFrom } from 'rxjs';
import { TIPOS_VEHICULO, TIPOS_VISITA } from '../autorizacion-qr/autorizacion-qr.component';
import { aIso, fechaLocal, horaLocal, hoyLocal, textoHorario } from 'src/app/shared/utils/horario';
import { formatearRut, normalizarRut, rutValido } from 'src/app/shared/utils/rut';
import {
  Acompanante,
  AutorizacionQR,
  AutorizacionQrService,
} from 'src/app/core/services/autorizacion-qr/autorizacion-qr.service';

type Filtro = 'pendientes' | 'usadas' | 'no_ingresaron' | 'todas';

/** Códigos QR que el locatario ya generó: con sus visitas, estado y el QR para volver a compartirlo. */
@Component({
  selector: 'app-visitas-programadas',
  standalone: true,
  imports: [UnidadPipe, CommonModule, FormsModule, IonButton, IonSpinner],
  templateUrl: './visitas-programadas.component.html',
  styleUrls: ['./visitas-programadas.component.scss'],
})
export class VisitasProgramadasComponent implements OnInit {
  autorizaciones: AutorizacionQR[] = [];
  filtro: Filtro = 'pendientes';
  cargando = true;
  mensaje = '';

  /** QR abierto (por id) y su imagen. */
  abierta: number | null = null;
  qrUrl = '';

  readonly tiposVisita = TIPOS_VISITA;
  readonly tiposVehiculo = TIPOS_VEHICULO;
  readonly hoy = hoyLocal();
  readonly maxAnticipacionHoras = 24;
  readonly maxFecha = fechaLocal(new Date(Date.now() + 24 * 3_600_000).toISOString());
  readonly textoHorario = textoHorario;

  /** Autorización en edición (solo una a la vez). */
  edicion: {
    id: number;
    nombre: string;
    rut: string;
    tipo_visita: string;
    tipo_vehiculo: string;
    patente: string;
    motivo: string;
    fecha: string;
    desde: string;
    hasta: string;
    acompanantes: Acompanante[];
    nuevoNombre: string;
    nuevoRut: string;
  } | null = null;
  guardando = false;
  errorEdicion = '';

  constructor(
    private service: AutorizacionQrService,
    private alertas: AlertasService,
  ) {}

  ngOnInit() {
    this.cargar();
  }

  async cargar() {
    this.cargando = true;
    this.mensaje = '';
    try {
      this.autorizaciones = await firstValueFrom(this.service.getMine());
    } catch (err: any) {
      this.autorizaciones = [];
      this.mensaje = err?.error?.message || 'No se pudieron cargar tus visitas programadas.';
    } finally {
      this.cargando = false;
    }
  }

  get pendientes(): number {
    return this.autorizaciones.filter((a) => this.estado(a) === 'pendiente').length;
  }

  get noIngresaron(): number {
    return this.autorizaciones.filter((a) => this.estado(a) === 'no_ingreso').length;
  }

  estado(a: AutorizacionQR): 'ingreso' | 'pendiente' | 'no_ingreso' {
    return a.estado ?? (a.usado ? 'ingreso' : 'pendiente');
  }

  textoEstado(a: AutorizacionQR): string {
    return { ingreso: 'Ya ingresó', pendiente: 'Pendiente', no_ingreso: 'No ingresó' }[this.estado(a)];
  }

  get visibles(): AutorizacionQR[] {
    switch (this.filtro) {
      case 'pendientes':
        return this.autorizaciones.filter((a) => this.estado(a) === 'pendiente');
      case 'usadas':
        return this.autorizaciones.filter((a) => this.estado(a) === 'ingreso');
      case 'no_ingresaron':
        return this.autorizaciones.filter((a) => this.estado(a) === 'no_ingreso');
      default:
        return this.autorizaciones;
    }
  }

  personas(a: AutorizacionQR): number {
    return 1 + (a.acompanantes?.length ?? 0);
  }

  async verQr(a: AutorizacionQR) {
    if (this.abierta === a.id) {
      this.abierta = null;
      return;
    }
    this.qrUrl = a.codigo_qr ? await QRCode.toDataURL(a.codigo_qr, { margin: 1, width: 360 }) : '';
    this.abierta = a.id ?? null;
  }

  descargar(a: AutorizacionQR) {
    if (!this.qrUrl || !a.codigo_qr) return;
    const enlace = document.createElement('a');
    enlace.href = this.qrUrl;
    enlace.download = `${a.codigo_qr}.png`;
    enlace.click();
  }

  trackId(_: number, a: AutorizacionQR) {
    return a.id;
  }

  // ---------- eliminar ----------

  async eliminar(a: AutorizacionQR) {
    if (this.guardando || !a.id) return;
    const aviso =
      this.estado(a) === 'no_ingreso'
        ? `¿Eliminar la visita de ${a.nombre_visita}? No ingresó a la comunidad.`
        : `¿Eliminar la visita programada de ${a.nombre_visita}? Su código QR dejará de funcionar.`;
    if (!(await this.alertas.confirmar('Eliminar visita', aviso, 'Eliminar'))) return;
    this.guardando = true;
    this.mensaje = '';
    try {
      await firstValueFrom(this.service.eliminar(a.id));
      if (this.edicion?.id === a.id) this.edicion = null;
      if (this.abierta === a.id) this.abierta = null;
      this.autorizaciones = this.autorizaciones.filter((x) => x.id !== a.id);
    } catch (err: any) {
      this.mensaje = this.textoError(err, 'No se pudo eliminar la visita.');
      if (err?.status === 409) await this.cargar(); // ya ingresó: se actualiza su estado
    } finally {
      this.guardando = false;
    }
  }

  // ---------- edición ----------

  get pedirPatente(): boolean {
    return !!this.edicion?.tipo_vehiculo && !['peatonal', 'bicicleta'].includes(this.edicion.tipo_vehiculo);
  }

  editar(a: AutorizacionQR) {
    this.abierta = null;
    this.errorEdicion = '';
    this.edicion = {
      id: a.id!,
      nombre: a.nombre_visita,
      rut: a.rut ?? '',
      tipo_visita: a.tipo_visita ?? 'visita',
      tipo_vehiculo: a.tipo_vehiculo ?? '',
      patente: a.patente ?? '',
      motivo: a.motivo ?? '',
      fecha: fechaLocal(a.llegada_desde),
      desde: horaLocal(a.llegada_desde),
      hasta: horaLocal(a.llegada_hasta),
      acompanantes: [...(a.acompanantes ?? [])],
      nuevoNombre: '',
      nuevoRut: '',
    };
  }

  cancelarEdicion() {
    this.edicion = null;
    this.errorEdicion = '';
  }

  onRut(campo: 'rut' | 'nuevoRut', ev: any) {
    if (!this.edicion) return;
    const f = formatearRut(ev?.target?.value ?? '');
    this.edicion[campo] = f;
    if (ev?.target && ev.target.value !== f) ev.target.value = f;
  }

  async guardarEdicion() {
    const e = this.edicion;
    if (!e || this.guardando) return;
    if (e.nombre.trim().length < 3) return this.falla('El nombre debe tener al menos 3 letras.');
    if (e.rut.trim() && !rutValido(e.rut)) return this.falla('El RUT no es válido.');
    if (!e.fecha || !e.desde) return this.falla('Indica la fecha y la hora de llegada.');
    const desde = new Date(`${e.fecha}T${e.desde}`);
    const hasta = e.hasta ? new Date(`${e.fecha}T${e.hasta}`) : null;
    if (hasta && hasta <= desde) return this.falla('La hora límite debe ser posterior a la de llegada.');
    if ((hasta ?? new Date(desde.getTime() + 3 * 3_600_000)).getTime() < Date.now()) {
      return this.falla('El horario de llegada ya pasó. Elige una fecha y hora futuras.');
    }
    if (desde.getTime() > Date.now() + this.maxAnticipacionHoras * 3_600_000) {
      return this.falla(`Solo puedes programar una visita con hasta ${this.maxAnticipacionHoras} horas de anticipación.`);
    }
    const patente = e.patente.replace(/[^0-9a-zA-Z]/g, '').toUpperCase();
    if (this.pedirPatente && patente && (patente.length < 5 || patente.length > 7)) {
      return this.falla('La patente debe tener entre 5 y 7 caracteres.');
    }

    this.guardando = true;
    this.errorEdicion = '';
    try {
      await firstValueFrom(
        this.service.actualizar(e.id, {
          nombre_visita: e.nombre.trim(),
          rut: e.rut.trim() ? normalizarRut(e.rut) : '',
          tipo_visita: e.tipo_visita,
          tipo_vehiculo: e.tipo_vehiculo,
          patente: this.pedirPatente ? patente : '',
          motivo: e.motivo.trim(),
          llegada_desde: aIso(e.fecha, e.desde),
          // sin hora límite: el servidor toma 3 horas desde la llegada
          llegada_hasta: e.hasta ? aIso(e.fecha, e.hasta) : undefined,
        }),
      );
      this.edicion = null;
      await this.cargar();
    } catch (err: any) {
      this.falla(this.textoError(err, 'No se pudieron guardar los cambios.'));
      if (err?.status === 409) await this.cargar(); // ya ingresó: se refresca el estado
    } finally {
      this.guardando = false;
    }
  }

  async agregarAcompanante() {
    const e = this.edicion;
    if (!e || this.guardando) return;
    if (e.nuevoNombre.trim().length < 3) return this.falla('El nombre de la visita adicional debe tener al menos 3 letras.');
    if (e.nuevoRut.trim() && !rutValido(e.nuevoRut)) return this.falla('El RUT de la visita adicional no es válido.');
    this.guardando = true;
    this.errorEdicion = '';
    try {
      const nuevo = await firstValueFrom(
        this.service.agregarAcompanante(e.id, {
          nombre: e.nuevoNombre.trim(),
          ...(e.nuevoRut.trim() ? { rut: normalizarRut(e.nuevoRut) } : {}),
        }),
      );
      e.acompanantes.push(nuevo);
      e.nuevoNombre = e.nuevoRut = '';
    } catch (err: any) {
      this.falla(this.textoError(err, 'No se pudo agregar la visita.'));
    } finally {
      this.guardando = false;
    }
  }

  async quitarAcompanante(p: Acompanante) {
    const e = this.edicion;
    if (!e || !p.id || this.guardando) return;
    this.guardando = true;
    this.errorEdicion = '';
    try {
      await firstValueFrom(this.service.quitarAcompanante(e.id, p.id));
      e.acompanantes = e.acompanantes.filter((x) => x.id !== p.id);
    } catch (err: any) {
      this.falla(this.textoError(err, 'No se pudo quitar la visita.'));
    } finally {
      this.guardando = false;
    }
  }

  private falla(texto: string) {
    this.errorEdicion = texto;
  }

  private textoError(err: any, defecto: string): string {
    const m = err?.error?.message;
    return Array.isArray(m) ? m.join(' ') : m || defecto;
  }
}
