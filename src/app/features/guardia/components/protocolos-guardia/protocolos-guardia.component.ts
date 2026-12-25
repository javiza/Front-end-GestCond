import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { AccesoService, ConfigAccesoGuardia } from 'src/app/core/services/acceso/acceso.service';

/** Vista de solo lectura: los protocolos del conjunto habitacional que cargó el administrador. */
@Component({
  selector: 'app-protocolos-guardia',
  standalone: true,
  imports: [UnidadPipe, 
    CommonModule, IonicModule],
  template: `
    <h2>{{ 'Protocolos del conjunto habitacional' | unidad }}</h2>
    <p class="muted" *ngIf="!cfg && !error">Cargando…</p>
    <p class="muted" *ngIf="error">No se pudieron cargar los protocolos. Intenta de nuevo más tarde.</p>

    <ng-container *ngIf="cfg">
      <section class="tarjeta" *ngIf="cfg.instrucciones_guardia">
        <h3>Instrucciones generales</h3>
        <p class="texto">{{ cfg.instrucciones_guardia }}</p>
      </section>

      <section class="tarjeta emergencia" *ngIf="cfg.emergencia_habilitada">
        <h3>Emergencias</h3>
        <p class="texto" *ngIf="cfg.emergencia_instrucciones">{{ cfg.emergencia_instrucciones }}</p>
        <div *ngFor="let c of cfg.emergencia_contactos" class="contacto">
          <strong>{{ c.nombre }}</strong>
          <a [href]="'tel:' + c.telefono">📞 {{ c.telefono }}</a>
        </div>
        <p class="muted" *ngIf="!cfg.emergencia_instrucciones && !cfg.emergencia_contactos.length">El administrador aún no cargó instrucciones ni contactos de emergencia.</p>
      </section>

      <p class="muted" *ngIf="!cfg.instrucciones_guardia && !cfg.emergencia_habilitada">
        {{ 'El administrador aún no cargó protocolos para el conjunto habitacional.' | unidad }}
      </p>
    </ng-container>
  `,
  styles: [`
    :host { display: block; }
    .muted { color: #6b7280; font-size: 0.9rem; }
    .tarjeta { border: 1px solid #e5e7eb; border-radius: 12px; padding: 12px 16px; margin: 12px 0; }
    .tarjeta h3 { margin: 0 0 6px; font-size: 1rem; }
    .tarjeta p { margin: 4px 0 10px; }
    .texto { white-space: pre-line; }
    .emergencia { background: #fef2f2; border-color: #fca5a5; }
    .contacto { display: flex; justify-content: space-between; gap: 8px; padding: 6px 0; border-top: 1px solid #fecaca; }
  `],
})
export class ProtocolosGuardiaComponent implements OnInit {
  cfg: ConfigAccesoGuardia | null = null;
  error = false;

  constructor(private acceso: AccesoService) {}

  ngOnInit() {
    this.acceso.configGuardia().subscribe({
      next: (c) => (this.cfg = c),
      error: () => (this.error = true),
    });
  }
}
