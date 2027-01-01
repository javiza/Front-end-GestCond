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
import { MisComprobantesComponent } from '../../components/mis-comprobantes/mis-comprobantes.component';
import { conIva } from 'src/app/shared/utils/iva';
import { PrecioPlanComponent } from 'src/app/shared/components/precio-plan/precio-plan.component';

type Aviso = { tipo: 'ok' | 'error' | 'info'; texto: string };

@Component({
  selector: 'app-suscripcion',
  templateUrl: './suscripcion.page.html',
  styleUrls: ['./suscripcion.page.scss'],
  standalone: true,
  imports: [UnidadPipe, CommonModule, IonContent, IonIcon, IonSpinner, MisComprobantesComponent, PrecioPlanComponent],
})
export class SuscripcionPage implements OnInit {
  readonly puedeComprar = inject(PUEDE_COMPRAR);
  est: SuscripcionEstado | null = null;
  pagos: PagoSuscripcion[] = [];
  cargando = true;
  trabajando = false;
  aviso: Aviso | null = null;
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
      // limpia ?res= para que un refresco no repita la consulta
      this.router.navigate([], { queryParams: {}, replaceUrl: true });
      this.verificar();
    } else {
      this.cargar();
    }
  }

  /** Al volver de Mercado Pago (o con "Actualizar estado"). */
  verificar() {
    this.trabajando = true;
    this.suscripcion.verificar().subscribe({
      next: () => {
        this.trabajando = false;
        this.aviso = {
          tipo: 'info',
          texto: 'Estado actualizado. Un pago recién hecho puede tardar unos minutos en aparecer.',
        };
        this.cargar();
      },
      error: (err) => {
        this.trabajando = false;
        this.aviso = { tipo: 'error', texto: mensajeError(err, 'No pudimos consultar tu pago.') };
        this.cargar();
      },
    });
  }

  cargar() {
    this.cargando = true;
    this.suscripcion.estado().subscribe({
      next: (e) => {
        this.est = e;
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
    return p ? `$${this.moneda.format(conIva(p).total)}` : ''; // con IVA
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
        return 'Prueba gratuita activa';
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

  get puedeActivar(): boolean {
    const e = this.est;
    return !!e && e.pasarela_configurada && (e.requiere_tarjeta || e.estado === 'PAST_DUE');
  }

  get puedeCancelar(): boolean {
    return (
      !!this.est &&
      !!this.est.tarjeta &&
      ['TRIAL', 'ACTIVE', 'PAST_DUE'].includes(this.est.estado) &&
      !this.est.cancelar_al_fin_periodo
    );
  }

  estadoPago(e: string): string {
    return (
      { PAGADO: 'Pagado', FALLIDO: 'Rechazado', PENDIENTE: 'Pendiente', ANULADO: 'Anulado', REEMBOLSADO: 'Reembolsado' } as Record<string, string>
    )[e] ?? e;
  }

  // ---------- Acciones ----------
  activarPago() {
    if (this.trabajando) return;
    this.trabajando = true;
    this.aviso = null;
    this.suscripcion.iniciarPago().subscribe({
      // La tarjeta se ingresa en Mercado Pago; este sistema nunca la ve
      next: (r) => (window.location.href = r.url),
      error: (err) => {
        this.trabajando = false;
        this.aviso = { tipo: 'error', texto: mensajeError(err, 'No se pudo iniciar el pago.') };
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

  irAlPanel() {
    this.router.navigate(['/gestion-locatarios'], { replaceUrl: true });
  }

  cerrarSesion() {
    this.auth.logout();
    this.router.navigate(['/home'], { replaceUrl: true });
  }
}
