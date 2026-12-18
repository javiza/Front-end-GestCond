import { Component } from '@angular/core';

/**
 * Pie de página institucional de REGISTERIA. Se usa al final de las pantallas de administrador,
 * guardia y locatario. El año se calcula solo, así que no hay que editarlo cada enero.
 */
@Component({
  selector: 'app-pie-pagina',
  standalone: true,
  templateUrl: './pie-pagina.component.html',
  styleUrls: ['./pie-pagina.component.scss'],
})
export class PiePaginaComponent {
  readonly anio = new Date().getFullYear();
  readonly version = '1.0';
  readonly correoSoporte = 'jonathanbust@gmail.com';
  readonly enlaceSoporte = `mailto:${this.correoSoporte}?subject=${encodeURIComponent('Soporte REGISTERIA')}`;
}
