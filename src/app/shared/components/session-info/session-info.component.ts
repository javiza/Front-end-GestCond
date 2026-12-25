import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { businessOutline } from 'ionicons/icons';
import { AuthService } from 'src/app/core/services/auth/auth.service';

const ROLES: Record<string, string> = {
  administrador: 'Administrador',
  guardia: 'Guardia',
  locatario: 'Locatario',
  super_admin: 'Super administrador',
};

/**
 * Muestra en la barra superior el condominio y el usuario con la sesión iniciada.
 * Se usa dentro de la .topbar de cada panel (admin, guardia, locatario).
 */
@Component({
  selector: 'app-session-info',
  standalone: true,
  imports: [UnidadPipe, CommonModule, IonicModule],
  templateUrl: './session-info.component.html',
  styleUrls: ['./session-info.component.scss'],
})
export class SessionInfoComponent implements OnInit, OnDestroy {
  private suscripcion?: Subscription;
  condominio = '';
  nombre = '';
  rol = '';
  iniciales = '';
  condominioId: number | null = null;
  condominios: { id: number; nombre: string }[] = [];
  cambiando = false;

  constructor(private auth: AuthService) {
    addIcons({ businessOutline });
  }

  ngOnInit(): void {
    this.cargar();
    this.suscripcion = this.auth.sesionCambiada$.subscribe(() => this.cargar());

    // Sesiones abiertas antes de que el login trajera el nombre del condominio.
    if (!this.condominio && this.auth.getUser()?.condominio_id) {
      this.auth.refreshPerfil().subscribe({
        next: () => this.cargar(),
        error: () => {}, // el encabezado sigue mostrando al usuario aunque falle
      });
    }
  }

  ngOnDestroy(): void {
    this.suscripcion?.unsubscribe();
  }

  /** Personas con casa en varios condominios: cambia de condominio y recarga con sus datos. */
  cambiarCondominio(valor: string): void {
    const id = Number(valor);
    if (!id || id === this.condominioId || this.cambiando) return;
    this.cambiando = true;
    this.auth.cambiarCondominio(id).subscribe({
      next: () => window.location.reload(),
      error: () => {
        this.cambiando = false;
        this.cargar(); // vuelve a mostrar el condominio actual
      },
    });
  }

  private cargar(): void {
    const user = this.auth.getUser();
    this.condominio = user?.condominio_nombre || '';
    this.condominioId = user?.condominio_id ?? null;
    this.condominios = user?.condominios ?? [];
    this.nombre = user?.nombre || '';
    this.rol = ROLES[user?.rol] || '';
    this.iniciales = this.nombre
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p: string) => p[0].toUpperCase())
      .join('');
  }
}
