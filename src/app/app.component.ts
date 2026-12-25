import { Component, CUSTOM_ELEMENTS_SCHEMA, NgZone, OnDestroy } from '@angular/core';
import { IonApp, IonRouterOutlet, AlertController, ToastController } from '@ionic/angular/standalone';
import { AlertController as AlertControllerModulo, ToastController as ToastControllerModulo } from '@ionic/angular';
import { Subscription } from 'rxjs';
import { AuthService } from './core/services/auth/auth.service';
import { AyudaComponent } from './shared/components/ayuda/ayuda.component';
import { AvisoConexionComponent } from './shared/components/aviso-conexion/aviso-conexion.component';
import { ColaIngresosService } from './core/services/registro-visitas/cola-ingresos.service';
import { TerminologiaService } from './core/services/terminologia/terminologia.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  standalone: true,
  imports: [IonApp, IonRouterOutlet, AyudaComponent, AvisoConexionComponent],
  schemas: [CUSTOM_ELEMENTS_SCHEMA]
})
export class AppComponent implements OnDestroy {
  private observer?: MutationObserver;
  private pending = false;
  private suscripcionSesion?: Subscription;

  constructor(
    zone: NgZone,
    private auth: AuthService,
    private terminologia: TerminologiaService,
    toast: ToastController,
    alert: AlertController,
    toastModulo: ToastControllerModulo,
    alertModulo: AlertControllerModulo,
    // se crea al abrir la app para enviar los ingresos pendientes desde cualquier pantalla
    _cola: ColaIngresosService,
  ) {
    // Los avisos y alertas de toda la app muestran el nombre que eligió el administrador.
    // Ionic tiene dos versiones de estos controladores (standalone y módulo): se cubren ambas.
    terminologia.instalarTraduccionEnAvisos(toast, alert);
    terminologia.instalarTraduccionEnAvisos(toastModulo, alertModulo);
    this.cargarTerminologia();
    this.suscripcionSesion = auth.sesionCambiada$.subscribe(() => this.cargarTerminologia());

    // Las tablas se vuelven fichas en pantallas angostas: cada celda necesita el nombre de su columna.
    // Se observa el DOM fuera de la zona de Angular para no disparar detección de cambios.
    zone.runOutsideAngular(() => {
      this.observer = new MutationObserver(() => this.scheduleLabeling());
      this.observer.observe(document.body, { childList: true, subtree: true });
      this.scheduleLabeling();
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.suscripcionSesion?.unsubscribe();
  }

  /** Trae cómo llama el condominio a sus unidades (o lo olvida al cerrar sesión). */
  private cargarTerminologia(): void {
    const rol = this.auth.getUser()?.rol;
    if (!this.auth.isLoggedIn() || rol === 'super_admin') {
      this.terminologia.limpiar();
      return;
    }
    this.terminologia.cargar().subscribe({ error: () => {} });
  }

  private scheduleLabeling(): void {
    if (this.pending) return;
    this.pending = true;
    requestAnimationFrame(() => {
      this.pending = false;
      document.querySelectorAll('table').forEach((table) => this.labelTable(table));
    });
  }

  private labelTable(table: HTMLTableElement): void {
    const headers = Array.from(table.querySelectorAll('thead th')).map((th) =>
      (th.textContent || '').trim()
    );
    if (!headers.length) return;
    table.classList.add('is-stackable');

    table.querySelectorAll('tbody tr').forEach((row) => {
      const cells = Array.from(row.children) as HTMLElement[];
      // Filas con celdas combinadas (p. ej. "sin resultados") se dejan como están.
      if (cells.some((c) => c.hasAttribute('colspan'))) return;
      cells.forEach((cell, i) => {
        const label = headers[i] ?? '';
        if (cell.getAttribute('data-label') !== label) cell.setAttribute('data-label', label);
      });
    });
  }
}
