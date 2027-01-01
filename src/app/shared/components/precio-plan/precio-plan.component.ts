import { Component, Input } from '@angular/core';
import { conIva } from 'src/app/shared/utils/iva';

/** Total a pagar (con IVA) destacado y, más pequeño, el neto y el IVA. Recibe el precio neto. */
@Component({
  selector: 'app-precio-plan',
  standalone: true,
  template: `
    <strong>{{ pesos(p.total) }} <small>/ mes, IVA incluido</small></strong>
    <span>Neto {{ pesos(p.neto) }} + IVA (19%) {{ pesos(p.iva) }}</span>
  `,
  styles: [':host{display:block} strong{display:block} span{display:block;font-size:.85em;opacity:.8}'],
})
export class PrecioPlanComponent {
  p = conIva(0);
  @Input() set neto(v: number | null | undefined) {
    this.p = conIva(Number(v) || 0);
  }
  pesos(v: number): string {
    return `$${v.toLocaleString('es-CL')}`;
  }
}
