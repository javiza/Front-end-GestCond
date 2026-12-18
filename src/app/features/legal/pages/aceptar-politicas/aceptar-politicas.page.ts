import { Component, OnInit } from '@angular/core';
import { NgIf } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { IonContent } from '@ionic/angular/standalone';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { EstadoPolitica, PoliticaService } from 'src/app/core/services/politica/politica.service';
import { NOMBRE_SISTEMA, POLITICA_DATOS_FECHA } from 'src/app/shared/constants/legal';

const INICIO_POR_ROL: Record<string, string> = {
  administrador: '/gestion-locatarios',
  guardia: '/registros-guardia',
  locatario: '/locatario',
  super_admin: '/super-admin',
};

/**
 * Pantalla de aceptación obligatoria: todos los roles deben aceptar los Términos de uso y la Política
 * de privacidad vigentes antes de usar la aplicación (y de nuevo si cambia la versión).
 */
@Component({
  selector: 'app-aceptar-politicas',
  standalone: true,
  imports: [IonContent, NgIf, RouterLink],
  templateUrl: './aceptar-politicas.page.html',
  styleUrls: ['./aceptar-politicas.page.scss'],
})
export class AceptarPoliticasPage implements OnInit {
  readonly sistema = NOMBRE_SISTEMA;
  readonly fecha = POLITICA_DATOS_FECHA;
  estado: EstadoPolitica | null = null;
  acepto = false;
  cargando = true;
  enviando = false;
  error = '';

  constructor(
    private politica: PoliticaService,
    private auth: AuthService,
    private router: Router,
  ) {}

  get nombre(): string {
    return this.auth.getUser()?.nombre ?? '';
  }

  ionViewWillEnter() {
    this.ngOnInit();
  }

  ngOnInit() {
    this.cargando = true;
    this.error = '';
    this.politica.estado().subscribe({
      next: (e) => {
        this.estado = e;
        this.cargando = false;
        if (e.aceptada) this.continuar();
      },
      error: () => {
        this.cargando = false;
        this.error = 'No pudimos comprobar tus términos. Revisa tu conexión e inténtalo de nuevo.';
      },
    });
  }

  aceptar() {
    if (!this.acepto || !this.estado || this.enviando) return;
    this.enviando = true;
    this.error = '';
    this.politica.aceptar(this.estado.version_vigente).subscribe({
      next: () => this.continuar(),
      error: (e) => {
        this.enviando = false;
        this.error =
          e?.error?.message && typeof e.error.message === 'string'
            ? e.error.message
            : 'No pudimos registrar tu aceptación. Inténtalo de nuevo.';
      },
    });
  }

  salir() {
    this.auth.logout();
    this.router.navigate(['/home'], { replaceUrl: true });
  }

  private continuar() {
    const destino = INICIO_POR_ROL[this.auth.getRol() ?? ''] ?? '/home';
    this.router.navigate([destino], { replaceUrl: true });
  }
}
