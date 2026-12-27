import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonContent, IonIcon, NavController } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { arrowBackOutline } from 'ionicons/icons';
import {
  AYUDA_PASSWORD,
  CambiosCuenta,
  Cuenta,
  CuentaService,
  ETIQUETA_DERECHO,
  SolicitudDerecho,
  TipoDerecho,
  passwordSegura,
} from 'src/app/core/services/cuenta/cuenta.service';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { descargarBlob } from 'src/app/shared/utils/descargar-archivo';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import { VerPasswordDirective } from 'src/app/shared/directives/ver-password.directive';

const INICIO: Record<string, string> = {
  administrador: '/gestion-locatarios',
  guardia: '/registros-guardia',
  locatario: '/locatario',
  super_admin: '/super-admin',
};

interface Aviso {
  tipo: 'ok' | 'error';
  texto: string;
}

/** Datos y contraseña de la propia cuenta. */
@Component({
  selector: 'app-mi-cuenta',
  standalone: true,
  imports: [UnidadPipe, CommonModule, FormsModule, IonContent, IonIcon, RouterLink, VerPasswordDirective],
  templateUrl: './mi-cuenta.page.html',
  styleUrls: ['./mi-cuenta.page.scss'],
})
export class MiCuentaPage {
  readonly ayuda = AYUDA_PASSWORD;
  cuenta: Cuenta | null = null;
  cargando = false;
  errorCarga = '';

  datos = { nombre: '', email: '', telefono: '', password_actual: '' };
  guardandoDatos = false;
  avisoDatos: Aviso | null = null;

  readonly tiposDerecho = Object.entries(ETIQUETA_DERECHO) as [TipoDerecho, string][];
  readonly etiquetaDerecho = ETIQUETA_DERECHO;
  derecho: { tipo: TipoDerecho; detalle: string } = { tipo: 'rectificacion', detalle: '' };
  solicitudes: SolicitudDerecho[] = [];
  enviandoDerecho = false;
  descargando = false;
  avisoDerechos: Aviso | null = null;

  baja = { password: '', confirmacion: '' };
  dandoDeBaja = false;
  avisoBaja: Aviso | null = null;

  clave = { actual: '', nueva: '', repetir: '' };
  guardandoClave = false;
  avisoClave: Aviso | null = null;

  constructor(
    private servicio: CuentaService,
    private auth: AuthService,
    private alertas: AlertasService,
    private nav: NavController,
    private router: Router,
  ) {
    addIcons({ arrowBackOutline });
  }

  // Ionic conserva las páginas: se recarga en cada entrada (puede haber otra sesión)
  ionViewWillEnter(): void {
    this.limpiar();
    this.cargar();
    this.cargarSolicitudes();
  }

  ionViewDidLeave(): void {
    this.limpiar();
  }

  cargar(): void {
    this.cargando = true;
    this.errorCarga = '';
    this.servicio.ver().subscribe({
      next: (c) => {
        this.cargando = false;
        this.mostrar(c);
      },
      error: (e) => {
        this.cargando = false;
        this.errorCarga = this.alertas.mensajeDeError(e);
      },
    });
  }

  get cambiaCorreo(): boolean {
    return !!this.cuenta && this.datos.email.trim().toLowerCase() !== this.cuenta.email.toLowerCase();
  }

  guardarDatos(): void {
    if (!this.cuenta) return;
    const nombre = this.datos.nombre.trim();
    const email = this.datos.email.trim();
    if (!nombre || !email) {
      this.avisoDatos = { tipo: 'error', texto: 'El nombre y el correo son obligatorios.' };
      return;
    }
    if (this.cambiaCorreo && !this.datos.password_actual) {
      this.avisoDatos = { tipo: 'error', texto: 'Para cambiar el correo escribe tu contraseña actual.' };
      return;
    }
    const cambios: CambiosCuenta = { nombre };
    if (this.cambiaCorreo) {
      cambios.email = email;
      cambios.password_actual = this.datos.password_actual;
    }
    if (this.cuenta.tiene_telefono) cambios.telefono = this.datos.telefono.trim();

    this.guardandoDatos = true;
    this.avisoDatos = null;
    this.servicio.actualizar(cambios).subscribe({
      next: (r) => {
        this.guardandoDatos = false;
        this.mostrar(r.cuenta);
        this.avisoDatos = { tipo: 'ok', texto: r.message };
      },
      error: (e) => {
        this.guardandoDatos = false;
        this.avisoDatos = { tipo: 'error', texto: this.alertas.mensajeDeError(e) };
      },
    });
  }

  descargarMisDatos(): void {
    this.descargando = true;
    this.avisoDerechos = null;
    this.servicio.misDatos().subscribe({
      next: (d) => {
        this.descargando = false;
        descargarBlob(
          new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }),
          'mis-datos-registeria.json',
        );
      },
      error: () => {
        this.descargando = false;
        this.avisoDerechos = { tipo: 'error', texto: 'No se pudo generar la descarga. Intenta de nuevo.' };
      },
    });
  }

  cargarSolicitudes(): void {
    this.servicio.solicitudesDerechos().subscribe({
      next: (r) => (this.solicitudes = r),
      error: () => {},
    });
  }

  enviarDerecho(): void {
    this.enviandoDerecho = true;
    this.avisoDerechos = null;
    this.servicio.solicitarDerecho(this.derecho.tipo, this.derecho.detalle.trim()).subscribe({
      next: (r) => {
        this.enviandoDerecho = false;
        this.derecho.detalle = '';
        this.avisoDerechos = {
          tipo: 'ok',
          texto: `Solicitud registrada. La responderemos antes del ${new Date(r.vence_en).toLocaleDateString('es-CL')}.`,
        };
        this.cargarSolicitudes();
      },
      error: () => {
        this.enviandoDerecho = false;
        this.avisoDerechos = { tipo: 'error', texto: 'No se pudo registrar la solicitud.' };
      },
    });
  }

  cambiarClave(): void {
    let error = '';
    if (!this.clave.actual) error = 'Escribe tu contraseña actual.';
    else if (!passwordSegura(this.clave.nueva)) error = this.ayuda;
    else if (this.clave.nueva !== this.clave.repetir) error = 'Las contraseñas no coinciden.';
    if (error) {
      this.avisoClave = { tipo: 'error', texto: error };
      return;
    }
    this.guardandoClave = true;
    this.avisoClave = null;
    this.servicio.cambiarPassword(this.clave.actual, this.clave.nueva).subscribe({
      next: (r) => {
        this.guardandoClave = false;
        this.clave = { actual: '', nueva: '', repetir: '' };
        this.avisoClave = { tipo: 'ok', texto: r.message };
      },
      error: (e) => {
        this.guardandoClave = false;
        this.avisoClave = { tipo: 'error', texto: this.alertas.mensajeDeError(e) };
      },
    });
  }

  volver(): void {
    this.nav.navigateBack(INICIO[this.auth.getUser()?.rol] ?? '/home');
  }

  get esAdministrador(): boolean {
    return this.cuenta?.rol === 'administrador';
  }

  eliminarCuenta(): void {
    if (this.dandoDeBaja) return;
    this.dandoDeBaja = true;
    this.avisoBaja = null;
    this.servicio.eliminarCuenta(this.baja.password, this.baja.confirmacion).subscribe({
      next: () => {
        this.dandoDeBaja = false;
        this.auth.logout();
        this.router.navigate(['/home']);
      },
      error: (e) => {
        this.dandoDeBaja = false;
        const m = e?.error?.message;
        this.avisoBaja = { tipo: 'error', texto: Array.isArray(m) ? m.join(' ') : m || 'No se pudo eliminar la cuenta.' };
      },
    });
  }

  salir(): void {
    this.auth.logout();
    this.router.navigate(['/home'], { replaceUrl: true });
  }

  private mostrar(c: Cuenta): void {
    this.cuenta = c;
    this.datos = { nombre: c.nombre, email: c.email, telefono: c.telefono ?? '', password_actual: '' };
  }

  private limpiar(): void {
    this.cuenta = null;
    this.datos = { nombre: '', email: '', telefono: '', password_actual: '' };
    this.clave = { actual: '', nueva: '', repetir: '' };
    this.avisoDatos = this.avisoClave = null;
    this.guardandoDatos = this.guardandoClave = false;
  }
}
