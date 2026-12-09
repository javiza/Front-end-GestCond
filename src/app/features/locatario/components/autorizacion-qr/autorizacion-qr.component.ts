import { Component, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { AutorizacionQrService, AutorizacionQR } from 'src/app/core/services/autorizacion-qr/autorizacion-qr.service';
import * as QRCode from 'qrcode';

type TipoVisita = 'visita' | 'delivery' | 'trabajador';

export const TIPOS_VISITA: { valor: TipoVisita; texto: string }[] = [
  { valor: 'visita', texto: 'Visita' },
  { valor: 'delivery', texto: 'Delivery' },
  { valor: 'trabajador', texto: 'Trabajador' },
];

/** Mismas opciones que el guardia usa al registrar un ingreso. */
export const TIPOS_VEHICULO = [
  { valor: 'auto', texto: 'Auto' },
  { valor: 'camioneta', texto: 'Camioneta' },
  { valor: 'moto', texto: 'Moto' },
  { valor: 'bicicleta', texto: 'Bicicleta' },
  { valor: 'camion', texto: 'Camión' },
  { valor: 'bus', texto: 'Bus' },
  { valor: 'peatonal', texto: 'Peatonal' },
];

import { aIso, fechaLocal, hoyLocal, textoHorario } from 'src/app/shared/utils/horario';
import { formatearRut, normalizarRut, rutValido } from 'src/app/shared/utils/rut';

@Component({
  selector: 'app-autorizacion-qr',
  standalone: true,
  imports: [CommonModule, FormsModule, IonicModule],
  templateUrl: './autorizacion-qr.component.html',
  styleUrls: ['./autorizacion-qr.component.scss']
})
export class AutorizacionQrComponent {
  @Output() autorizacionCreada = new EventEmitter<void>();

  readonly tiposVisita = TIPOS_VISITA;
  readonly tiposVehiculo = TIPOS_VEHICULO;

  // ── Datos que se piden (los mismos del registro de ingreso del guardia) ──
  /** Vacío = sin especificar (el servidor la registra como "visita"). */
  tipo_visita: TipoVisita | '' = '';
  nombre_visita = '';
  rut = '';
  tipo_vehiculo = '';
  patente = '';
  motivo = '';
  /** Cuándo llega: fecha y hora de inicio obligatorias; la hora límite es opcional. */
  fecha = '';
  hora_desde = '';
  hora_hasta = '';
  readonly hoy = hoyLocal();
  /** Tope de anticipación con la que se puede programar una visita (el servidor lo vuelve a exigir). */
  readonly maxAnticipacionHoras = 24;
  readonly maxFecha = fechaLocal(new Date(Date.now() + 24 * 3_600_000).toISOString());

  get textoHorario(): string {
    return textoHorario(this.autorizacion?.llegada_desde, this.autorizacion?.llegada_hasta);
  }

  // ── Resultado ──
  qrImageUrl = '';
  autorizacion: AutorizacionQR | null = null;
  mensaje = '';
  cargando = false;

  constructor(
    private autorizacionService: AutorizacionQrService,
    private authService: AuthService
  ) {}

  /** La patente solo aplica a vehículos motorizados o con placa. */
  get pedirPatente(): boolean {
    return !!this.tipo_vehiculo && !['peatonal', 'bicicleta'].includes(this.tipo_vehiculo);
  }

  get textoTipoVisita(): string {
    return { visita: 'Visita', delivery: 'Delivery', trabajador: 'Trabajador' }[this.autorizacion?.tipo_visita ?? 'visita'];
  }

  get textoTipoVehiculo(): string {
    return TIPOS_VEHICULO.find((t) => t.valor === this.autorizacion?.tipo_vehiculo)?.texto ?? '';
  }

  /** Formatea mientras se escribe (12.345.678-9) y deja el valor limpio en el campo. */
  onRutInput(ev: any) {
    const formateado = formatearRut(ev?.detail?.value ?? '');
    this.rut = formateado;
    if (ev?.target && ev.target.value !== formateado) ev.target.value = formateado;
  }

  /** Mensaje bajo el campo: solo aparece cuando el RUT ya está completo y es incorrecto. */
  get errorRut(): string {
    const plano = this.rut.replace(/[^0-9kK]/g, '');
    if (plano.length < 8) return '';
    return rutValido(this.rut) ? '' : 'El RUT no es válido: revisa el dígito verificador.';
  }

  get rutCorrecto(): boolean {
    return rutValido(this.rut);
  }

  // ── Otras personas que llegan con la misma visita (mismo QR, motivo, destino y hora) ──
  readonly maxAcompanantes = 10;
  acompanantes: { nombre: string; rut: string }[] = [];

  agregarAcompanante() {
    if (this.acompanantes.length >= this.maxAcompanantes) return;
    this.acompanantes.push({ nombre: '', rut: '' });
  }

  quitarAcompanante(i: number) {
    this.acompanantes.splice(i, 1);
  }

  onRutAcompanante(i: number, ev: any) {
    const formateado = formatearRut(ev?.detail?.value ?? '');
    this.acompanantes[i].rut = formateado;
    if (ev?.target && ev.target.value !== formateado) ev.target.value = formateado;
  }

  errorRutAcompanante(i: number): string {
    const r = this.acompanantes[i]?.rut ?? '';
    if (r.replace(/[^0-9kK]/g, '').length < 8) return '';
    return rutValido(r) ? '' : 'RUT no válido: revisa el dígito verificador.';
  }

  trackIndice(i: number) {
    return i;
  }

  async generarQR() {
    this.mensaje = '';

    const id_usuario = this.authService.getUserId();
    if (!id_usuario) {
      this.mensaje = 'No se pudo identificar al usuario autenticado.';
      return;
    }
    if (this.nombre_visita.trim().length < 3) {
      this.mensaje = 'Escribe el nombre de la persona (mínimo 3 letras).';
      return;
    }
    if (this.rut.trim() && !rutValido(this.rut)) {
      this.mensaje = 'El RUT no es válido. Revísalo o déjalo en blanco.';
      return;
    }
    if (!this.fecha || !this.hora_desde) {
      this.mensaje = 'Indica la fecha y la hora de llegada de la visita.';
      return;
    }
    const desde = new Date(`${this.fecha}T${this.hora_desde}`);
    const hasta = this.hora_hasta ? new Date(`${this.fecha}T${this.hora_hasta}`) : null;
    if (hasta && hasta <= desde) {
      this.mensaje = 'La hora límite debe ser posterior a la hora de llegada.';
      return;
    }
    if ((hasta ?? new Date(desde.getTime() + 3 * 3_600_000)).getTime() < Date.now()) {
      this.mensaje = 'El horario de llegada ya pasó. Elige una fecha y hora futuras.';
      return;
    }
    if (desde.getTime() > Date.now() + this.maxAnticipacionHoras * 3_600_000) {
      this.mensaje = `Solo puedes programar una visita con hasta ${this.maxAnticipacionHoras} horas de anticipación.`;
      return;
    }
    for (const [i, a] of this.acompanantes.entries()) {
      if (a.nombre.trim().length < 3) {
        this.mensaje = `Escribe el nombre de la visita adicional ${i + 1} (mínimo 3 letras) o quítala.`;
        return;
      }
      if (a.rut.trim() && !rutValido(a.rut)) {
        this.mensaje = `El RUT de ${a.nombre.trim()} no es válido. Revísalo o déjalo en blanco.`;
        return;
      }
    }
    const patente = this.patente.replace(/[^0-9a-zA-Z]/g, '').toUpperCase();
    if (this.pedirPatente && patente && (patente.length < 5 || patente.length > 7)) {
      this.mensaje = 'La patente debe tener entre 5 y 7 caracteres.';
      return;
    }

    // Solo se envían los campos con datos (el servidor genera el código y fija el destino).
    const nueva: AutorizacionQR = {
      nombre_visita: this.nombre_visita.trim(),
      id_usuario,
    };
    if (this.tipo_visita) nueva.tipo_visita = this.tipo_visita;
    if (this.motivo.trim()) nueva.motivo = this.motivo.trim();
    if (this.rut.trim()) nueva.rut = normalizarRut(this.rut);
    if (this.tipo_vehiculo) nueva.tipo_vehiculo = this.tipo_vehiculo;
    if (this.pedirPatente && patente) nueva.patente = patente;
    nueva.llegada_desde = aIso(this.fecha, this.hora_desde);
    if (this.hora_hasta) nueva.llegada_hasta = aIso(this.fecha, this.hora_hasta);
    if (this.acompanantes.length) {
      nueva.acompanantes = this.acompanantes.map((a) => ({
        nombre: a.nombre.trim(),
        ...(a.rut.trim() ? { rut: normalizarRut(a.rut) } : {}),
      }));
    }

    this.cargando = true;
    this.autorizacionService.crearAutorizacion(nueva).subscribe({
      next: async (res) => {
        this.autorizacion = res;
        // El QR lleva solo el código: los datos quedan guardados en el servidor y el guardia los ve al escanear.
        this.qrImageUrl = await QRCode.toDataURL(res.codigo_qr, { margin: 1, width: 360 });
        this.autorizacionCreada.emit();
      },
      error: (err) => {
        console.error('Error al crear autorización:', err);
        const detalle = err?.error?.message;
        this.mensaje = Array.isArray(detalle) ? detalle.join(' ') : (detalle || 'No se pudo crear la autorización.');
        this.cargando = false;
      },
      complete: () => (this.cargando = false),
    });
  }

  nuevaVisita() {
    this.tipo_visita = '';
    this.nombre_visita = '';
    this.rut = '';
    this.tipo_vehiculo = '';
    this.patente = '';
    this.motivo = '';
    this.acompanantes = [];
    this.fecha = this.hora_desde = this.hora_hasta = '';
    this.qrImageUrl = '';
    this.autorizacion = null;
    this.mensaje = '';
  }

  /** Descargar la imagen QR generada */
  descargarQR() {
    if (!this.qrImageUrl || !this.autorizacion) return;
    const enlace = document.createElement('a');
    enlace.href = this.qrImageUrl;
    enlace.download = `${this.autorizacion.codigo_qr}.png`;
    enlace.click();
  }
}
