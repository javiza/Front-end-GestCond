import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import {
  OPCIONES_UNIDAD,
  TerminologiaService,
  TipoUnidad,
} from 'src/app/core/services/terminologia/terminologia.service';

/**
 * Configuración del administrador: qué tipo de organización es y cómo se llaman sus unidades.
 * Después de la primera elección solo se puede cambiar 2 veces; al cambiar, la app se recarga
 * para que todos los textos queden actualizados de inmediato.
 */
@Component({
  selector: 'app-tipo-unidad',
  standalone: true,
  imports: [CommonModule, IonicModule],
  template: `
    <section class="rv" style="max-width: 560px">
      <header class="rv-head">
        <h3>Tipo de organización</h3>
        <p>Es el nombre que se usa en toda la aplicación (menús, títulos, botones, avisos y mensajes).</p>
      </header>

      <ng-container *ngIf="estado() as e; else cargando">
        <p class="text-sm">
          Elección actual:
          <strong>{{ etiquetaActual() }}</strong>
        </p>

        <div
          class="rounded-md border p-3 text-sm"
          [ngClass]="e.cambios_restantes > 0 ? 'border-amber-400 bg-amber-50 text-amber-900' : 'border-red-400 bg-red-50 text-red-800'"
        >
          <ng-container *ngIf="e.cambios_restantes > 0; else sinCambios">
            ⚠️ Esta elección solo se puede cambiar <strong>{{ e.max_cambios }} veces</strong>.
            Te {{ e.cambios_restantes === 1 ? 'queda' : 'quedan' }}
            <strong>{{ e.cambios_restantes }}</strong>
            {{ e.cambios_restantes === 1 ? 'oportunidad' : 'oportunidades' }}.
          </ng-container>
          <ng-template #sinCambios>
            Ya usaste los {{ e.max_cambios }} cambios permitidos. La elección ya no se puede modificar.
          </ng-template>
        </div>

        <ion-radio-group
          [value]="seleccion"
          (ionChange)="seleccion = $event.detail.value"
        >
          <ion-item *ngFor="let o of opciones">
            <ion-radio
              [value]="o.valor"
              [disabled]="e.cambios_restantes === 0 || guardando"
              justify="start"
              labelPlacement="end"
              >{{ o.etiqueta }}</ion-radio
            >
          </ion-item>
        </ion-radio-group>

        <div class="rv-acciones">
          <ion-button
            (click)="cambiar()"
            [disabled]="guardando || e.cambios_restantes === 0 || !seleccion || seleccion === e.tipo"
          >
            {{ guardando ? 'Guardando…' : 'Cambiar elección' }}
          </ion-button>
        </div>
      </ng-container>

      <ng-template #cargando>
        <p class="text-sm text-gray-500">{{ errorCarga || 'Cargando…' }}</p>
      </ng-template>
    </section>
  `,
})
export class TipoUnidadComponent implements OnInit {
  private terminologia = inject(TerminologiaService);
  private alertas = inject(AlertasService);

  readonly opciones = OPCIONES_UNIDAD;
  readonly estado = this.terminologia.estado;

  seleccion: TipoUnidad | null = null;
  guardando = false;
  errorCarga = '';

  ngOnInit(): void {
    this.terminologia.cargar().subscribe({
      next: (e) => (this.seleccion = e.tipo),
      error: (err) => (this.errorCarga = this.alertas.mensajeDeError(err)),
    });
  }

  etiquetaActual(): string {
    const tipo = this.estado()?.tipo;
    return this.opciones.find((o) => o.valor === tipo)?.etiqueta ?? 'Sin elegir';
  }

  async cambiar(): Promise<void> {
    const e = this.estado();
    if (!e || !this.seleccion || this.seleccion === e.tipo || e.cambios_restantes === 0) return;

    const nombre = this.terminologia.protegido(
      this.opciones.find((o) => o.valor === this.seleccion)?.etiqueta ?? '',
    );
    const quedaran = e.cambios_restantes - 1;
    const ok = await this.alertas.confirmar(
      'Cambiar tipo de organización',
      `Vas a usar "${nombre}" en toda la aplicación. Este cambio solo se puede hacer ${e.max_cambios} veces ` +
        `y te ${e.cambios_restantes === 1 ? 'queda 1 oportunidad' : `quedan ${e.cambios_restantes} oportunidades`}. ` +
        (quedaran === 0
          ? 'Después de este cambio ya no podrás modificarlo.'
          : `Después de este cambio te ${quedaran === 1 ? 'quedará 1' : `quedarán ${quedaran}`}.`) +
        ' La aplicación se recargará para aplicarlo.',
      'Sí, cambiar',
    );
    if (!ok) return;

    this.guardando = true;
    this.terminologia.guardar(this.seleccion).subscribe({
      next: () => this.terminologia.recargarApp(),
      error: async (err) => {
        this.guardando = false;
        await this.alertas.error('No se pudo cambiar', err);
        this.terminologia.cargar().subscribe({ error: () => {} });
      },
    });
  }
}
