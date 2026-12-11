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
