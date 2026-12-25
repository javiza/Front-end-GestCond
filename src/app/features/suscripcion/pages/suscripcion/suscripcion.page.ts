import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';
import { mensajeError } from 'src/app/shared/utils/errores';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { IonContent, IonIcon, IonSpinner } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  alertCircleOutline,
  cardOutline,
  checkmarkCircleOutline,
  lockClosedOutline,
  timeOutline,
} from 'ionicons/icons';
import { PUEDE_COMPRAR } from 'src/app/core/compras';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import {
  PagoSuscripcion,
  SuscripcionEstado,
  SuscripcionService,
} from 'src/app/core/services/suscripcion/suscripcion.service';

type Aviso = { tipo: 'ok' | 'error' | 'info'; texto: string };

@Component({
  selector: 'app-suscripcion',
  templateUrl: './suscripcion.page.html',
  styleUrls: ['./suscripcion.page.scss'],
  standalone: true,
  imports: [UnidadPipe, CommonModule, IonContent, IonIcon, IonSpinner],
})
export class SuscripcionPage implements OnInit {
  readonly puedeComprar = inject(PUEDE_COMPRAR);
  est: SuscripcionEstado | null = null;
  pagos: PagoSuscripcion[] = [];
  cargando = true;
  trabajando = false;
  aviso: Aviso | null = null;
  /** Elección en pantalla cuando aún no hay tarjeta: false = prueba gratis, true = pagar ahora. */
  pagarAhoraElegido = false;

  private readonly moneda = new Intl.NumberFormat('es-CL');

  constructor(
    private suscripcion: SuscripcionService,
    private auth: AuthService,
    private router: Router,
    private route: ActivatedRoute,
    private alertas: AlertasService,
  ) {
    addIcons({
      alertCircleOutline,
      cardOutline,
      checkmarkCircleOutline,
      lockClosedOutline,
      timeOutline,
    });
  }

  ngOnInit() {
    const res = this.route.snapshot.queryParamMap.get('res');
    if (res) {
      this.aviso = this.avisoDeRetorno(res);
      // limpia ?res= para que un refresco no repita el aviso
      this.router.navigate([], { queryParams: {}, replaceUrl: true });
    }
    this.cargar();
  }

  private avisoDeRetorno(res: string): Aviso {
    switch (res) {
      case 'ok':
        return { tipo: 'ok', texto: 'Tarjeta registrada correctamente.' };
      case 'pago_rechazado':
        return {
          tipo: 'error',
          texto:
            'Registramos tu tarjeta, pero el banco rechazó el pago. Puedes reintentar o usar otra tarjeta.',
        };
      case 'tarjeta_rechazada':
        return {
          tipo: 'error',
          texto: 'No se pudo registrar la tarjeta. Intenta nuevamente con otra.',
        };
      default:
        return {
          tipo: 'error',
          texto: 'No pudimos confirmar el registro de la tarjeta. Intenta nuevamente.',
        };
    }
  }

  cargar() {
    this.cargando = true;
    this.suscripcion.estado().subscribe({
      next: (e) => {
        this.est = e;
        this.pagarAhoraElegido = e.modalidad === 'PAGAR_AHORA';
        this.cargando = false;
        if (this.puedeComprar) this.suscripcion.pagos().subscribe({
          next: (p) => (this.pagos = p),
          error: () => (this.pagos = []),
        });
        // Sin cobros configurados el sistema funciona libre: no se retiene al usuario aquí.
        if (!e.pasarela_configurada && !e.acceso_bloqueado && !this.aviso) {
          this.irAlPanel();
        }
      },
      error: (err) => {
        this.cargando = false;
        this.aviso = { tipo: 'error', texto: mensajeError(err, 'No se pudo cargar tu suscripción.') };
      },
    });
  }

  // ---------- Presentación ----------
  get precio(): string {
    const p = this.est?.plan.precio_mensual;
    return p ? `$${this.moneda.format(p)}` : '';
  }

  fecha(iso: string | null | undefined): string {
    return iso
      ? new Date(iso).toLocaleDateString('es-CL', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
      : '';
  }

  monto(m: string): string {
    return `$${this.moneda.format(Number(m))}`;
  }

  get titulo(): string {
    switch (this.est?.estado) {
      case 'TRIAL':
        return this.est.requiere_tarjeta
          ? 'Un último paso: registra tu tarjeta'
          : 'Prueba gratuita activa';
      case 'ACTIVE':
        return 'Plan activo';
      case 'PAST_DUE':
        return 'No pudimos cobrar tu suscripción';
      case 'SUSPENDED':
        return 'Suscripción suspendida';
      case 'EXPIRED':
        return 'Tu prueba terminó';
      case 'CANCELLED':
        return 'Suscripción cancelada';
      default:
        return 'Tu suscripción';
    }
  }

  get puedePagarAhora(): boolean {
    return (
      !!this.est?.tarjeta &&
      ['TRIAL', 'PAST_DUE', 'SUSPENDED', 'EXPIRED', 'CANCELLED'].includes(this.est.estado)
    );
  }

  get puedeCancelar(): boolean {
    return (
      !!this.est &&
      ['TRIAL', 'ACTIVE', 'PAST_DUE'].includes(this.est.estado) &&
      !this.est.cancelar_al_fin_periodo
    );
  }

  /** En estos casos el backend cobra apenas se registra la tarjeta: el botón debe decirlo. */
  get cobraAlRegistrar(): boolean {
    const e = this.est;
    if (!e) return false;
    if (e.estado === 'SUSPENDED' || e.estado === 'EXPIRED') return true;
    return e.estado === 'TRIAL' && !!e.fin_trial && new Date(e.fin_trial).getTime() <= Date.now();
  }

  get textoBotonTarjeta(): string {
    if (this.cobraAlRegistrar) {
      return `${this.est?.tarjeta ? 'Cambiar' : 'Registrar'} tarjeta y pagar ${this.precio}`;
    }
    if (this.est?.tarjeta) return 'Cambiar tarjeta';
    if (this.est?.estado === 'TRIAL') {
      return this.pagarAhoraElegido
        ? `Registrar tarjeta y pagar ${this.precio}`
        : 'Registrar tarjeta y empezar mi prueba gratis';
    }
    return 'Registrar tarjeta';
  }

  estadoPago(e: string): string {
    return (
      { PAGADO: 'Pagado', FALLIDO: 'Rechazado', PENDIENTE: 'Pendiente', ANULADO: 'Anulado', REEMBOLSADO: 'Reembolsado' } as Record<string, string>
    )[e] ?? e;
  }

  // ---------- Acciones ----------
  agregarTarjeta() {
    if (this.trabajando) return;
    this.trabajando = true;
    this.aviso = null;
    // Solo cuenta la elección "pagar ahora" mientras se está en prueba y sin tarjeta
    const pagarAhora = this.est?.estado === 'TRIAL' && !this.est.tarjeta && this.pagarAhoraElegido;
    this.suscripcion.inscribirTarjeta(pagarAhora).subscribe({
      // La tarjeta se ingresa en el sitio seguro de Flow; este sistema nunca la ve
      next: (r) => (window.location.href = r.url),
      error: (err) => {
        this.trabajando = false;
        this.aviso = {
          tipo: 'error',
          texto: mensajeError(err, 'No se pudo iniciar el registro de la tarjeta.'),
        };
      },
    });
  }

  async pagarAhora() {
    if (this.trabajando || !this.est) return;
    const continuar = await this.alertas.confirmar(
      'Confirmar pago',
      `Se cobrarán ${this.precio} a tu tarjeta ${this.est.tarjeta?.marca ?? ''} •••• ${this.est.tarjeta?.ultimos4 ?? ''}. ¿Continuar?`,
      'Pagar',
    );
    if (!continuar || this.trabajando) return;
    this.trabajando = true;
    this.aviso = null;
    this.suscripcion.pagarAhora().subscribe({
      next: (r) => {
        this.trabajando = false;
        if (r.estado === 'PAGADO') {
          this.aviso = { tipo: 'ok', texto: 'Pago recibido. Tu plan está activo.' };
        } else if (r.estado === 'PENDIENTE') {
          this.aviso = { tipo: 'info', texto: 'Tu pago está en proceso. Actualiza en unos minutos.' };
        } else {
          this.aviso = { tipo: 'error', texto: r.mensaje || 'El pago fue rechazado.' };
        }
        this.cargar();
      },
      error: (err) => {
        this.trabajando = false;
        this.aviso = { tipo: 'error', texto: mensajeError(err, 'No se pudo procesar el pago.') };
      },
    });
  }

  async cancelar() {
    const seguro = await this.alertas.confirmar(
      'Cancelar suscripción',
      '¿Cancelar tu suscripción? Podrás seguir usando el sistema hasta que termine el periodo actual.',
      'Sí, cancelar',
    );
    if (!seguro) return;
    this.trabajando = true;
    this.suscripcion.cancelar().subscribe({
      next: (e) => { this.est = e; this.trabajando = false; },
      error: (err) => {
        this.trabajando = false;
        this.aviso = { tipo: 'error', texto: mensajeError(err, 'No se pudo cancelar la suscripción.') };
      },
    });
  }

  reactivar() {
    this.trabajando = true;
    this.suscripcion.reactivar().subscribe({
      next: (e) => { this.est = e; this.trabajando = false; },
      error: (err) => {
        this.trabajando = false;
        this.aviso = { tipo: 'error', texto: mensajeError(err, 'No se pudo reactivar la suscripción.') };
      },
    });
  }

  irAlPanel() {
    this.router.navigate(['/gestion-locatarios'], { replaceUrl: true });
  }

  cerrarSesion() {
    this.auth.logout();
    this.router.navigate(['/home'], { replaceUrl: true });
  }
}
