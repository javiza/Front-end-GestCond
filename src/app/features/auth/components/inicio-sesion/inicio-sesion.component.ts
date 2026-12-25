import { PUEDE_COMPRAR } from 'src/app/core/compras';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonItem,
  IonLabel,
  IonInput,
  IonButton,
  IonText,
  IonSpinner,
  IonIcon,
} from '@ionic/angular/standalone';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import { Router, RouterLink } from '@angular/router';


import { addIcons } from 'ionicons';
import {
  mailOutline,
  lockClosedOutline,
  eyeOutline,
  eyeOffOutline,
} from 'ionicons/icons';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-inicio-sesion',
  templateUrl: './inicio-sesion.component.html',
  styleUrls: ['./inicio-sesion.component.scss'],
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    IonIcon,
    FormsModule,
    IonContent,
    IonItem,
    IonLabel,
    IonInput,
    IonButton,
    IonText,
    IonSpinner,
  ],
})
export class InicioSesionComponent implements OnInit {
  readonly puedeComprar = inject(PUEDE_COMPRAR);
  email = '';
  password = '';
  loading = false;
  errorMessage = '';
  showPassword = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private alertas: AlertasService,
  ) {
    //íconos para que funcionen en la plantilla
    addIcons({
      mailOutline,
      lockClosedOutline,
      eyeOutline,
      eyeOffOutline,
    });
  }

  ngOnInit() {
    this.resetForm();
    // aviso dejado por el interceptor (p. ej. suscripción del condominio pausada)
    const aviso = sessionStorage.getItem('aviso_login');
    if (aviso) {
      this.errorMessage = aviso;
      sessionStorage.removeItem('aviso_login');
    }
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  login() {
    this.loading = true;
    this.errorMessage = '';

   this.authService.login(this.email.trim(), this.password).subscribe({
  next: (res) => {
    this.authService.saveSession(res);  
    this.loading = false;
    this.resetForm();

    if (res.user.rol === 'administrador') {
      this.router.navigate(['/gestion-locatarios'], { replaceUrl: true });
    } else if (res.user.rol === 'guardia') {
      this.router.navigate(['/registros-guardia'], { replaceUrl: true });
    } else if (res.user.rol === 'super_admin') {
      this.router.navigate(['/super-admin'], { replaceUrl: true });
    } else if (res.user.rol === 'locatario') {
      this.router.navigate(['/locatario'], { replaceUrl: true });
    } else {
      this.router.navigate(['/home'], { replaceUrl: true });
    }
  },
      error: (err) => {
        console.error('Error en login:', err);
        // 401 = credenciales; otros casos (sin conexión, muchos intentos…) se explican
        this.errorMessage =
          err.status === 401
            ? 'Usuario o contraseña incorrectos'
            : this.alertas.mensajeDeError(err);
        this.loading = false;
      },
    });
  }

  public resetForm() {
    this.email = '';
    this.password = '';
    this.errorMessage = '';
  }
}
