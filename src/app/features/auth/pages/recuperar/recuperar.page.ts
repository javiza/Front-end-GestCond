import { Component, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { IonContent } from '@ionic/angular/standalone';
import {
  AYUDA_PASSWORD,
  CuentaService,
  passwordSegura,
} from 'src/app/core/services/cuenta/cuenta.service';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import { VerPasswordDirective } from 'src/app/shared/directives/ver-password.directive';

/** Recuperación de contraseña: 1) pedir el código al correo, 2) definir la clave nueva. */
@Component({
  selector: 'app-recuperar',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, IonContent, VerPasswordDirective],
  templateUrl: './recuperar.page.html',
  styleUrls: ['./recuperar.page.scss'],
})
export class RecuperarPage implements OnDestroy {
  readonly ayuda = AYUDA_PASSWORD;
  paso: 'correo' | 'codigo' | 'listo' = 'correo';
  email = '';
  codigo = '';
  password = '';
  repetir = '';
  cargando = false;
  error = '';
  aviso = '';
  /** Segundos que faltan para poder pedir otro código. */
  espera = 0;
  private reloj?: ReturnType<typeof setInterval>;

  constructor(
    private cuenta: CuentaService,
    private alertas: AlertasService,
    private route: ActivatedRoute,
  ) {}

  // Ionic conserva las páginas: se limpia en cada entrada
  ionViewWillEnter(): void {
    const email = this.route.snapshot.queryParamMap.get('email');
    this.email = email ?? '';
    this.paso = email ? 'codigo' : 'correo';
    this.codigo = this.password = this.repetir = this.error = this.aviso = '';
    this.cargando = false;
  }

  ionViewDidLeave(): void {
    this.password = this.repetir = this.codigo = '';
  }

  ngOnDestroy(): void {
    clearInterval(this.reloj);
  }

  pedirCodigo(): void {
    const email = this.email.trim();
    if (!email) {
      this.error = 'Escribe el correo de tu cuenta.';
      return;
    }
    this.cargando = true;
    this.error = '';
    this.cuenta.solicitarCodigo(email).subscribe({
      next: (r) => {
        this.cargando = false;
        this.aviso = r.message;
        this.paso = 'codigo';
        this.contarEspera();
      },
      error: (e) => this.fallo(e),
    });
  }

  guardar(): void {
    this.error = '';
    if (!/^\d{6}$/.test(this.codigo.trim())) {
      this.error = 'El código son los 6 dígitos que llegaron a tu correo.';
    } else if (!passwordSegura(this.password)) {
      this.error = this.ayuda;
    } else if (this.password !== this.repetir) {
      this.error = 'Las contraseñas no coinciden.';
    }
    if (this.error) return;

    this.cargando = true;
    this.cuenta.restablecer(this.email.trim(), this.codigo.trim(), this.password).subscribe({
      next: (r) => {
        this.cargando = false;
        this.aviso = r.message;
        this.password = this.repetir = this.codigo = '';
        this.paso = 'listo';
      },
      error: (e) => this.fallo(e),
    });
  }

  volverAlCorreo(): void {
    this.paso = 'correo';
    this.codigo = this.password = this.repetir = this.error = this.aviso = '';
  }

  private fallo(e: unknown): void {
    this.cargando = false;
    this.error = this.alertas.mensajeDeError(e);
  }

  private contarEspera(): void {
    clearInterval(this.reloj);
    this.espera = 60;
    this.reloj = setInterval(() => {
      if (--this.espera <= 0) clearInterval(this.reloj);
    }, 1000);
  }
}
