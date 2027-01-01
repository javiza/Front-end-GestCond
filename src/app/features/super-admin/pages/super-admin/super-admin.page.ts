import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular/standalone';
import { ComprobantesPlataformaComponent } from '../../components/comprobantes/comprobantes.component';
import { AuthService } from 'src/app/core/services/auth/auth.service';

/**
 * Pantalla base del super administrador de la plataforma.
 * El backend aún no expone endpoints de gestión para este rol (solo inicio de sesión);
 * cuando existan (condominios, planes, suscripciones) se agregan aquí.
 */
@Component({
  selector: 'app-super-admin',
  standalone: true,
  imports: [CommonModule, IonContent, ComprobantesPlataformaComponent],
  templateUrl: './super-admin.page.html',
  styleUrls: ['./super-admin.page.scss'],
})
export class SuperAdminPage {
  constructor(
    private router: Router,
    private authService: AuthService,
  ) {}

  get nombre(): string {
    return this.authService.getUserName();
  }

  miCuenta() {
    this.router.navigate(['/mi-cuenta']);
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/home'], { replaceUrl: true });
  }
}
