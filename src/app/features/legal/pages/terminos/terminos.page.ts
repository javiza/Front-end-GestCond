import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent } from '@ionic/angular/standalone';
import {
  NOMBRE_SISTEMA,
  POLITICA_DATOS_FECHA,
  POLITICA_DATOS_VERSION,
  SOPORTE_EMAIL,
  TITULAR_SISTEMA,
} from 'src/app/shared/constants/legal';

/** Términos de uso de la plataforma (públicos, sin sesión). Se aceptan junto con la política de privacidad. */
@Component({
  selector: 'app-terminos',
  standalone: true,
  imports: [IonContent, RouterLink],
  templateUrl: './terminos.page.html',
  styleUrls: ['./terminos.page.scss'],
})
export class TerminosPage {
  readonly soporteEmail = SOPORTE_EMAIL;
  readonly titular = TITULAR_SISTEMA;
  readonly sistema = NOMBRE_SISTEMA;
  readonly version = POLITICA_DATOS_VERSION;
  readonly fecha = POLITICA_DATOS_FECHA;
}
