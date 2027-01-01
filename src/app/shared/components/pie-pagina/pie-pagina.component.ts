import { Component } from '@angular/core';
import { BotonDescargarComponent } from 'src/app/shared/components/boton-descargar/boton-descargar.component';

/**
 * Pie de página institucional de REGISTERIA. Se usa al final de las pantallas de administrador,
 * guardia y locatario. El año se calcula solo, así que no hay que editarlo cada enero.
 */
@Component({
  selector: 'app-pie-pagina',
  standalone: true,
  imports: [BotonDescargarComponent],
  templateUrl: './pie-pagina.component.html',
  styleUrls: ['./pie-pagina.component.scss'],
})
export class PiePaginaComponent {
  readonly anio = new Date().getFullYear();
  readonly version = '1.0';
  readonly correoSoporte = 'soporte@registeria.cl';
  readonly enlaceSoporte = `mailto:${this.correoSoporte}?subject=${encodeURIComponent('Soporte REGISTERIA')}`;
}
