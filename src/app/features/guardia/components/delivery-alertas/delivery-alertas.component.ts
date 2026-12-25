import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule, ToastController } from '@ionic/angular';
import { Subscription } from 'rxjs';
import {
  DeliveryAlertasService,
  Gravedad,
  UMBRAL_CRITICO_MIN,
  UMBRAL_DELIVERY_MIN,
} from 'src/app/features/guardia/services/delivery-alertas.service';

import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';

@Component({
  selector: 'app-delivery-alertas',
  standalone: true,
  imports: [UnidadPipe, CommonModule, IonicModule],
  templateUrl: './delivery-alertas.component.html',
  styleUrls: ['./delivery-alertas.component.scss'],
})
export class DeliveryAlertasComponent implements OnInit, OnDestroy {
  readonly umbral = UMBRAL_DELIVERY_MIN;
  readonly umbralCritico = UMBRAL_CRITICO_MIN;

  alertas: any[] = [];
  abierto = false;
  /** Se activa un instante cuando llega una alerta nueva (campana animada). */
  suena = false;
  /** Hora de referencia para los minutos: se refresca cada 30 s sin pedir nada al servidor. */
  ahora = Date.now();
  procesando = new Set<number>();

  private subs = new Subscription();
  private reloj?: ReturnType<typeof setInterval>;
  private primeraNueva = true;

  constructor(
    private servicio: DeliveryAlertasService,
    private toastCtrl: ToastController,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.servicio.iniciar();
    this.subs.add(this.servicio.alertas$.subscribe((l) => (this.alertas = l)));
    this.subs.add(
      this.servicio.nueva$.subscribe(() => {
        // la primera emisión es el valor inicial, no una alerta
        if (this.primeraNueva) {
          this.primeraNueva = false;
          return;
        }
        this.sonar();
      }),
    );
    this.reloj = setInterval(() => {
      this.ahora = Date.now();
      this.cdr.markForCheck();
    }, 30_000);
  }

  ngOnDestroy() {
    this.subs.unsubscribe();
    if (this.reloj) clearInterval(this.reloj);
  }

  // ───────── Contadores ─────────
  get dentro(): any[] {
    return this.alertas.filter((a) => !this.servicio.salida(a));
  }

  get criticos(): number {
    return this.dentro.filter((a) => this.gravedad(a) === 'critico').length;
  }

  /** Estado general del botón: calma, aviso (amarillo) o crítico (rojo). */
  get nivel(): 'ok' | 'aviso' | 'critico' {
    if (this.criticos > 0) return 'critico';
    return this.dentro.length > 0 ? 'aviso' : 'ok';
  }

  get etiqueta(): string {
    const n = this.dentro.length;
    if (n === 0) return this.alertas.length ? 'Sin deliveries dentro' : 'Sin alertas de delivery';
    return n === 1 ? '1 delivery con demora' : `${n} deliveries con demora`;
  }

  /** Solo se dibujan las primeras: pintar miles de filas congela el teléfono. */
  readonly maxVisibles = 30;
  get visibles(): any[] {
    return this.alertas.slice(0, this.maxVisibles);
  }

  // ───────── Por alerta ─────────
  minutos(a: any): number {
    return this.servicio.minutos(a, this.ahora);
  }

  gravedad(a: any): Gravedad {
    return this.servicio.gravedad(a, this.ahora);
  }

  ingreso(a: any) {
    return this.servicio.ingreso(a);
  }

  salida(a: any) {
    return this.servicio.salida(a);
  }

  /** 95 → "1 h 35 min". */
  duracion(a: any): string {
    const m = this.minutos(a);
    return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`;
  }

  // ───────── Acciones ─────────
  alternar() {
    this.abierto = !this.abierto;
    this.ahora = Date.now();
  }

  registrarSalida(a: any) {
    if (this.procesando.has(a.id)) return;
    this.procesando.add(a.id);
    this.servicio.registrarSalida(a.id, (ok) => {
      this.procesando.delete(a.id);
      this.toast(ok ? 'Salida registrada correctamente.' : 'No se pudo registrar la salida.', ok ? 'success' : 'danger');
    });
  }

  marcarLeida(a: any) {
    if (this.procesando.has(a.id)) return;
    this.procesando.add(a.id);
    this.servicio.marcarLeida(a.id, (ok) => {
      this.procesando.delete(a.id);
      if (!ok) this.toast('No se pudo marcar la alerta como leída. Intenta nuevamente.', 'danger');
    });
  }

  trackPorId(_: number, a: any) {
    return a.id;
  }

  private sonar() {
    this.suena = true;
    setTimeout(() => (this.suena = false), 1600);
  }

  private async toast(message: string, color: string) {
    const t = await this.toastCtrl.create({ message, color, duration: 2000, position: 'top' });
    await t.present();
  }
}
