import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IonIcon, IonSpinner } from '@ionic/angular/standalone';
import { AceptacionDatosComponent } from 'src/app/shared/components/aceptacion-datos/aceptacion-datos.component';
import { addIcons } from 'ionicons';
import {
  businessOutline,
  cardOutline,
  eyeOffOutline,
  eyeOutline,
  homeOutline,
  lockClosedOutline,
  mailOutline,
  personOutline,
} from 'ionicons/icons';
import {
  AuthService,
  RegistroCondominioPayload,
} from 'src/app/core/services/auth/auth.service';
import { conIva } from 'src/app/shared/utils/iva';

/** Valida RUT chileno (módulo 11). Acepta con o sin puntos. */
function rutValido(valor: string): boolean {
  const limpio = (valor || '').replace(/[.\s]/g, '').toUpperCase();
  if (!/^\d{7,8}-[0-9K]$/.test(limpio)) return false;
  const [cuerpo, dv] = limpio.split('-');
  let suma = 0;
  let mult = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += parseInt(cuerpo[i], 10) * mult;
    mult = mult < 7 ? mult + 1 : 2;
  }
  const r = 11 - (suma % 11);
  const esperado = r === 11 ? '0' : r === 10 ? 'K' : String(r);
  return esperado === dv;
}

/** Normaliza lo que se va tipeando a 12345678-5 (sin puntos, K mayúscula). */
function normalizarRut(valor: string): string {
  const s = (valor || '').replace(/[^0-9kK]/g, '').toUpperCase();
  if (s.length <= 1) return s;
  return `${s.slice(0, -1)}-${s.slice(-1)}`;
}

@Component({
  selector: 'app-registro-condominio',
  templateUrl: './registro-condominio.component.html',
  styleUrls: ['./registro-condominio.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, IonIcon, IonSpinner, AceptacionDatosComponent],
})
export class RegistroCondominioComponent {
  readonly tiposVia = ['Calle', 'Avenida', 'Pasaje', 'Camino', 'Otro'];

  readonly paises = [
    { codigo: 'CL', nombre: 'Chile' },
    { codigo: 'AR', nombre: 'Argentina' },
    { codigo: 'BO', nombre: 'Bolivia' },
    { codigo: 'CO', nombre: 'Colombia' },
    { codigo: 'EC', nombre: 'Ecuador' },
    { codigo: 'MX', nombre: 'México' },
    { codigo: 'PE', nombre: 'Perú' },
    { codigo: 'UY', nombre: 'Uruguay' },
  ];

  readonly regionesChile = [
    'Arica y Parinacota',
    'Tarapacá',
    'Antofagasta',
    'Atacama',
    'Coquimbo',
    'Valparaíso',
    'Metropolitana de Santiago',
    "Libertador General Bernardo O'Higgins",
    'Maule',
    'Ñuble',
    'Biobío',
    'La Araucanía',
    'Los Ríos',
    'Los Lagos',
    'Aysén del General Carlos Ibáñez del Campo',
    'Magallanes y de la Antártica Chilena',
  ];

  // Condominio
  nombre = '';
  rut = '';
  correo = '';

  // Dirección
  tipoVia = 'Calle';
  calle = '';
  numero = '';
  comuna = '';
  ciudad = '';
  region = '';
  pais = 'CL';

  // Administrador
  adminNombre = '';
  adminRut = '';
  adminEmail = '';
  adminPassword = '';
  adminPassword2 = '';

  // Plan: prueba gratis (por defecto) o pagar de inmediato
  modalidad: 'TRIAL' | 'PAGAR_AHORA' = 'TRIAL';
  readonly precioMensual = `$${conIva(39990).total.toLocaleString('es-CL')} (IVA incluido: neto $39.990 + 19%)`;

  aceptaDatos = false;
  showPassword = false;
  showPassword2 = false;
  loading = false;
  errorMessage = '';
  intentado = false;

  constructor(private authService: AuthService, private router: Router) {
    addIcons({
      businessOutline,
      cardOutline,
      eyeOffOutline,
      eyeOutline,
      homeOutline,
      lockClosedOutline,
      mailOutline,
      personOutline,
    });
  }

  get esChile(): boolean {
    return this.pais === 'CL';
  }

  onPaisChange() {
    this.region = '';
  }

  onRut(campo: 'rut' | 'adminRut', valor: string) {
    this[campo] = normalizarRut(valor);
  }

  // ---------- Validaciones ----------
  get rutOk() { return rutValido(this.rut); }
  get adminRutOk() { return rutValido(this.adminRut); }
  get correoOk() { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.correo.trim()); }
  get adminEmailOk() { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.adminEmail.trim()); }

  get passwordRequisitos() {
    const p = this.adminPassword;
    return {
      largo: p.length >= 8,
      mayuscula: /[A-Z]/.test(p),
      minuscula: /[a-z]/.test(p),
      numero: /\d/.test(p),
      simbolo: /[\W_]/.test(p),
    };
  }
  get passwordOk(): boolean {
    return Object.values(this.passwordRequisitos).every(Boolean);
  }
  get passwordsCoinciden(): boolean {
    return this.adminPassword === this.adminPassword2 && this.adminPassword2.length > 0;
  }

  get formularioValido(): boolean {
    return (
      !!this.nombre.trim() &&
      this.rutOk &&
      this.correoOk &&
      !!this.calle.trim() &&
      !!this.numero.trim() &&
      !!this.comuna.trim() &&
      !!this.ciudad.trim() &&
      !!this.region.trim() &&
      !!this.pais &&
      !!this.adminNombre.trim() &&
      this.adminRutOk &&
      this.adminEmailOk &&
      this.passwordOk &&
      this.passwordsCoinciden &&
      this.aceptaDatos
    );
  }

  // ---------- Envío ----------
  registrar() {
    this.intentado = true;
    this.errorMessage = '';
    if (!this.formularioValido) {
      this.errorMessage = this.aceptaDatos
        ? 'Revisa los campos marcados en rojo.'
        : 'Revisa los campos marcados en rojo y acepta el tratamiento de datos personales.';
      return;
    }

    const data: RegistroCondominioPayload = {
      nombre: this.nombre.trim(),
      rut: this.rut,
      correo: this.correo.trim().toLowerCase(),
      tipo_via: this.tipoVia,
      calle: this.calle.trim(),
      numero: this.numero.trim(),
      comuna: this.comuna.trim(),
      ciudad: this.ciudad.trim(),
      region: this.region.trim(),
      pais: this.pais,
      admin_nombre: this.adminNombre.trim(),
      admin_rut: this.adminRut,
      admin_email: this.adminEmail.trim().toLowerCase(),
      admin_password: this.adminPassword,
      modalidad: this.modalidad,
      acepta_tratamiento_datos: true,
    };

    this.loading = true;
    // Si quedó una sesión anterior en el navegador, se descarta antes de crear la nueva.
    this.authService.logout();

    this.authService.registrarCondominio(data).subscribe({
      next: (res) => {
        this.authService.saveSession(res);
        this.loading = false;
        // Con cobros activos el siguiente paso es obligatorio: registrar la tarjeta
        const destino = res.suscripcion?.requiere_tarjeta ? '/suscripcion' : '/gestion-locatarios';
        this.router.navigate([destino], { replaceUrl: true });
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.error?.message;
        if (err?.status === 0) {
          this.errorMessage = 'No se pudo conectar con el servidor. Intenta nuevamente.';
        } else if (err?.status === 429) {
          this.errorMessage = 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.';
        } else if (Array.isArray(msg)) {
          this.errorMessage = msg.join(' · ');
        } else {
          this.errorMessage = msg || 'No se pudo completar el registro.';
        }
      },
    });
  }
}
