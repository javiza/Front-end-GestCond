import { Component, NgZone, OnDestroy } from '@angular/core';

/** Franja fija que avisa cuando el dispositivo pierde la red y cuando la recupera. */
@Component({
  selector: 'app-aviso-conexion',
  standalone: true,
  template: `
    <div class="contenedor" role="status" aria-live="polite">
      @if (estado === 'sin') {
        <div class="franja sin">Sin conexión. Los cambios no se guardarán hasta que vuelva la señal.</div>
      } @else if (estado === 'volvio') {
        <div class="franja volvio">Conexión recuperada. Actualiza la pantalla para ver datos al día.</div>
      }
    </div>
  `,
  styles: [`
    .contenedor { position: fixed; left: 0; right: 0; bottom: 0; z-index: 100000; pointer-events: none; }
    .franja {
      padding: 8px 12px calc(8px + env(safe-area-inset-bottom, 0px));
      text-align: center; font-size: 14px; color: #fff;
    }
    .sin { background: #b3261e; }
    .volvio { background: #1b6e3a; }
  `],
})
export class AvisoConexionComponent implements OnDestroy {
  estado: 'ok' | 'sin' | 'volvio' = navigator.onLine ? 'ok' : 'sin';
  private temporizador?: ReturnType<typeof setTimeout>;

  private readonly alPerder = () => this.zone.run(() => {
    clearTimeout(this.temporizador);
    this.estado = 'sin';
  });

  private readonly alVolver = () => this.zone.run(() => {
    clearTimeout(this.temporizador);
    this.estado = 'volvio';
    this.temporizador = setTimeout(() => (this.estado = 'ok'), 4000);
  });

  constructor(private zone: NgZone) {
    window.addEventListener('offline', this.alPerder);
    window.addEventListener('online', this.alVolver);
  }

  ngOnDestroy(): void {
    clearTimeout(this.temporizador);
    window.removeEventListener('offline', this.alPerder);
    window.removeEventListener('online', this.alVolver);
  }
}
