import { Component } from '@angular/core';
import { IonContent, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  checkmarkCircleOutline,
  lockClosedOutline,
  peopleOutline,
  timeOutline,
} from 'ionicons/icons';
import { RegistroCondominioComponent } from '../../components/registro-condominio/registro-condominio.component';

@Component({
  selector: 'app-registro',
  templateUrl: 'registro.page.html',
  styleUrls: ['registro.page.scss'],
  standalone: true,
  imports: [IonContent, IonIcon, RegistroCondominioComponent],
})
export class RegistroPage {
  constructor() {
    addIcons({ checkmarkCircleOutline, lockClosedOutline, peopleOutline, timeOutline });
  }
}
