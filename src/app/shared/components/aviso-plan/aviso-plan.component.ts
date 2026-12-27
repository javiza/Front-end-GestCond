import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { closeOutline, warningOutline } from 'ionicons/icons';
import {
  SuscripcionEstado,
  SuscripcionService,
} from 'src/app/core/services/suscripcion/suscripcion.service';
import { PUEDE_COMPRAR } from 'src/app/core/compras';
import { AuthService } from 'src/app/core/services/auth/auth.service';

/** Cada cuánto se vuelve a consultar si la pantalla queda abierta. */
const REVISAR_CADA_MS = 30 * 60 * 1000;
const PREFIJO = 'sentri.aviso-plan.';

/**
 * Advertencia de plan por terminar. Al cerrarla no vuelve a aparecer en este navegador hasta el
 * siguiente aviso (se cierra el de "2 días" y al día siguiente aparece el de "mañana").
 */
@Component({
  selector: 'app-aviso-plan',
  templateUrl: './aviso-plan.component.html',
  styleUrls: ['./aviso-plan.component.scss'],
  standalone: true,
  imports: [CommonModule, IonIcon],
})
export class AvisoPlanComponent implements OnInit, OnDestroy {
  readonly puedeComprar = inject(PUEDE_COMPRAR);
  est: SuscripcionEstado | null = null;
  private temporizador?: ReturnType<typeof setInterval>;
  /** Respaldo si el navegador no permite guardar datos. */
  private readonly cerrados = new Set<string>();

  private readonly alVolver = () => {
    if (document.visibilityState === 'visible') this.revisar();
  };

  constructor(
    private suscripcion: SuscripcionService,
    private auth: AuthService,
    private router: Router,
  ) {
    addIcons({ closeOutline, warningOutline });
  }

  ngOnInit() {
    this.revisar();
    this.temporizador = setInterval(() => this.revisar(), REVISAR_CADA_MS);
    document.addEventListener('visibilitychange', this.alVolver);
  }

  ngOnDestroy() {
    clearInterval(this.temporizador);
    document.removeEventListener('visibilitychange', this.alVolver);
  }

  revisar() {
    // sin sesión no se consulta (la pantalla puede seguir en memoria tras cerrar sesión)
    if (!this.auth.isLoggedIn()) {
      this.est = null;
      return;
    }
    this.suscripcion.estado().subscribe({
      next: (e) => {
        const a = e.aviso_termino;
        this.est = a && !this.estaCerrado(a.clave) ? e : null;
      },
      // es solo un aviso: si falla la consulta no se molesta al usuario
      error: () => (this.est = null),
    });
  }

  get titulo(): string {
    const a = this.est!.aviso_termino!;
    const que = a.tipo === 'PRUEBA' ? 'Tu prueba gratuita' : 'Tu plan';
    if (a.tipo === 'GRACIA') {
      return a.dias_restantes <= 1
        ? 'Pago pendiente: el servicio se corta ' + (a.dias_restantes ? 'mañana' : 'hoy')
        : `Pago pendiente: el servicio se corta en ${a.dias_restantes} días`;
    }
    if (a.dias_restantes === 0) return `${que} termina hoy`;
    return a.dias_restantes === 1
      ? `${que} termina mañana`
      : `${que} termina en ${a.dias_restantes} días`;
  }

  get fecha(): string {
    return new Date(this.est!.aviso_termino!.fecha_termino).toLocaleDateString('es-CL', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      timeZone: 'America/Santiago',
    });
  }

  get detalle(): string {
    const e = this.est!;
    if (!this.puedeComprar) return '';
    switch (e.aviso_termino!.renovacion) {
      case 'AUTOMATICA': {
        const p = e.plan.precio_mensual;
        const monto = p ? ` de $${new Intl.NumberFormat('es-CL').format(p)}` : '';
        return `Ese día Mercado Pago hará el cobro${monto}. Verifica que tu tarjeta esté vigente y con cupo.`;
      }
      case 'NO_RENUEVA':
        return 'La suscripción está cancelada y no se renovará: el acceso de la comunidad quedará pausado.';
      default:
        return 'Revisa tu suscripción para evitar interrupciones del servicio.';
    }
  }

  cerrar() {
    const clave = this.est?.aviso_termino?.clave;
    if (clave) {
      this.cerrados.add(clave);
      try {
        localStorage.setItem(PREFIJO + clave, '1');
      } catch {
        // sin almacenamiento: queda cerrado hasta recargar la página
      }
    }
    this.est = null;
  }

  verPlan() {
    this.router.navigate(['/suscripcion']);
  }

  private estaCerrado(clave: string): boolean {
    if (this.cerrados.has(clave)) return true;
    try {
      return localStorage.getItem(PREFIJO + clave) === '1';
    } catch {
      return false;
    }
  }
}
