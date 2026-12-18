import { APP_INITIALIZER, enableProdMode, isDevMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { RouteReuseStrategy, provideRouter } from '@angular/router';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular/standalone';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { defineCustomElements } from '@ionic/pwa-elements/loader';
import { routes } from './app/app.routes';
import { AppComponent } from './app/app.component';
import { environment } from './environments/environment';
import { authInterceptor } from './app/core/interceptors/auth.interceptor';
import { AuthService } from './app/core/services/auth/auth.service';

import { addIcons } from 'ionicons';
import {
  createOutline, trashOutline, eyeOutline, eyeOffOutline,
  peopleOutline, homeOutline, peopleCircleOutline, carOutline, documentTextOutline,
  briefcaseOutline, clipboardOutline, folderOpenOutline, personOutline, personAddOutline,
  shieldCheckmarkOutline, businessOutline, constructOutline, readerOutline, searchOutline,
  timeOutline, menuOutline, logOutOutline, chevronDownOutline, mailOutline, lockClosedOutline,
  checkmarkCircleOutline, qrCodeOutline, chatbubblesOutline, personCircleOutline, arrowBackOutline, bookOutline, settingsOutline,
  listOutline, addCircleOutline, keyOutline, pricetagOutline, analyticsOutline, walkOutline, bedOutline, phonePortraitOutline, logInOutline, notificationsOutline
} from 'ionicons/icons';

import { provideServiceWorker } from '@angular/service-worker';

// Componentes de Ionic que la app usa desde plantillas con `IonicModule` (y desde los controladores
// de toast/alert). Con `bootstrapApplication` + `provideIonicAngular` NADIE los registra: solo quedan
// definidos los que algún componente "standalone" importa por casualidad. Sin esto, en el build de
// producción `<ion-modal>` es un elemento HTML inerte y nunca abre la ficha de información completa
// (en `ionic serve` se ve bien porque allí sí quedan registrados). `defineCustomElement` es idempotente.
import { defineCustomElement as defineIonModal } from '@ionic/core/components/ion-modal.js';
import { defineCustomElement as defineIonBackdrop } from '@ionic/core/components/ion-backdrop.js';
import { defineCustomElement as defineIonToast } from '@ionic/core/components/ion-toast.js';
import { defineCustomElement as defineIonAlert } from '@ionic/core/components/ion-alert.js';
import { defineCustomElement as defineIonPopover } from '@ionic/core/components/ion-popover.js';
import { defineCustomElement as defineIonLoading } from '@ionic/core/components/ion-loading.js';
import { defineCustomElement as defineIonActionSheet } from '@ionic/core/components/ion-action-sheet.js';
import { defineCustomElement as defineIonToggle } from '@ionic/core/components/ion-toggle.js';
import { defineCustomElement as defineIonSegment } from '@ionic/core/components/ion-segment.js';
import { defineCustomElement as defineIonSegmentButton } from '@ionic/core/components/ion-segment-button.js';
import { defineCustomElement as defineIonRadio } from '@ionic/core/components/ion-radio.js';
import { defineCustomElement as defineIonRadioGroup } from '@ionic/core/components/ion-radio-group.js';
import { defineCustomElement as defineIonCheckbox } from '@ionic/core/components/ion-checkbox.js';
import { defineCustomElement as defineIonTextarea } from '@ionic/core/components/ion-textarea.js';
import { defineCustomElement as defineIonSpinner } from '@ionic/core/components/ion-spinner.js';

[
  defineIonModal, defineIonBackdrop, defineIonToast, defineIonAlert, defineIonPopover, defineIonLoading,
  defineIonActionSheet, defineIonToggle, defineIonSegment, defineIonSegmentButton, defineIonRadio,
  defineIonRadioGroup, defineIonCheckbox, defineIonTextarea, defineIonSpinner,
].forEach((definir) => definir());


// Activar modo producción si corresponde
if (environment.production) {
  enableProdMode();
}

// Registrar iconos Ionicons
addIcons({
  createOutline, trashOutline, eyeOutline, eyeOffOutline,
  peopleOutline, homeOutline, peopleCircleOutline, carOutline, documentTextOutline,
  briefcaseOutline, clipboardOutline, folderOpenOutline, personOutline, personAddOutline,
  shieldCheckmarkOutline, businessOutline, constructOutline, readerOutline, searchOutline,
  timeOutline, menuOutline, logOutOutline, chevronDownOutline, mailOutline, lockClosedOutline,
  checkmarkCircleOutline, qrCodeOutline, chatbubblesOutline, personCircleOutline, arrowBackOutline, bookOutline, settingsOutline,
  listOutline, addCircleOutline, keyOutline, pricetagOutline, analyticsOutline, walkOutline, bedOutline, phonePortraitOutline, logInOutline, notificationsOutline
});

// Registrar componentes PWA (cámara, micrófono, etc.)
defineCustomElements(window);

// Bootstrap principal
bootstrapApplication(AppComponent, {
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    provideHttpClient(withInterceptors([authInterceptor])),
    provideIonicAngular(),
    provideRouter(routes),
    {
      provide: APP_INITIALIZER,
      multi: true,
      deps: [AuthService],
      useFactory: (auth: AuthService) => () => auth.inicializar(),
    },

    // Service Worker
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000'
    }),
  ],
}).catch(err => console.error(err));
