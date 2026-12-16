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

/** Política de privacidad y tratamiento de datos personales (pública, sin sesión). */
@Component({
  selector: 'app-privacidad',
  standalone: true,
  imports: [IonContent, RouterLink],
  templateUrl: './privacidad.page.html',
  styleUrls: ['./privacidad.page.scss'],
})
export class PrivacidadPage {
  readonly soporteEmail = SOPORTE_EMAIL;
  readonly titular = TITULAR_SISTEMA;
  readonly sistema = NOMBRE_SISTEMA;
  readonly version = POLITICA_DATOS_VERSION;
  readonly fecha = POLITICA_DATOS_FECHA;
}
