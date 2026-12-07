import { Component } from '@angular/core';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonFooter,
  IonIcon,
} from '@ionic/angular/standalone';
import { InicioSesionComponent } from '../../../auth/components/inicio-sesion/inicio-sesion.component';
import { RouterModule } from '@angular/router';
import { addIcons } from 'ionicons';
import { settingsOutline } from 'ionicons/icons';
import { InfoBannerComponent } from "src/app/shared/components/info-banner/info-banner.component";
import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: true,
  imports: [
    UnidadPipe,
    RouterModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    InicioSesionComponent,
    IonFooter,
    IonIcon,
    InfoBannerComponent
],
})
export class HomePage {
  constructor() {
    addIcons({
      settingsOutline,
    });
  }
}
