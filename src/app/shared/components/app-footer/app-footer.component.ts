import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  NOMBRE_SISTEMA,
  SOPORTE_EMAIL,
  TITULAR_SISTEMA,
} from '../../constants/legal';
import { BotonDescargarComponent } from 'src/app/shared/components/boton-descargar/boton-descargar.component';

/** Pie de página común de las vistas autenticadas: soporte, contacto y aviso de privacidad. */
@Component({
  selector: 'app-footer-registeria',
  standalone: true,
  imports: [RouterLink, BotonDescargarComponent],
  templateUrl: './app-footer.component.html',
  styleUrls: ['./app-footer.component.scss'],
})
export class AppFooterComponent {
  readonly anio = new Date().getFullYear();
  readonly soporteEmail = SOPORTE_EMAIL;
  readonly titular = TITULAR_SISTEMA;
  readonly sistema = NOMBRE_SISTEMA;
}
