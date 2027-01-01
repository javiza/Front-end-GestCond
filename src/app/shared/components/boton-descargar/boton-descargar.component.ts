import { Component, inject } from '@angular/core';
import { InstalarService } from 'src/app/core/services/instalar/instalar.service';

@Component({
  selector: 'app-boton-descargar',
  standalone: true,
  template: `
    @if (servicio.disponible) {
      <button type="button" (click)="descargar()">⬇ Descargar app</button>
      @if (ayuda) { <p role="status">{{ ayuda }}</p> }
    }
  `,
  styles: [
    ':host{display:block;text-align:center;margin:.75rem 0}',
    'button{min-height:2.75rem;padding:0 1.25rem;border:0;border-radius:.6rem;background:#2456f6;color:#fff;font:inherit;font-weight:600;cursor:pointer}',
    'p{margin:.5rem auto 0;max-width:26rem;font-size:.9rem}',
  ],
})
export class BotonDescargarComponent {
  readonly servicio = inject(InstalarService);
  ayuda = '';

  async descargar(): Promise<void> {
    this.ayuda = await this.servicio.instalar();
  }
}
