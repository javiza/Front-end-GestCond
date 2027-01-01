import { Injectable, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';

interface EventoInstalar extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// El navegador avisa una sola vez y muy temprano: se escucha apenas carga el código
let pendiente: EventoInstalar | null = null;
const instalada = signal(false);
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    pendiente = e as EventoInstalar;
  });
  window.addEventListener('appinstalled', () => {
    pendiente = null;
    instalada.set(true);
    // Pide conservar los datos locales (ingresos sin conexión) aunque falte espacio
    navigator.storage?.persist?.().catch(() => undefined);
  });
}

@Injectable({ providedIn: 'root' })
export class InstalarService {
  readonly instalada = instalada;

  /** Solo en la versión web y si no se está usando ya como app instalada. */
  get disponible(): boolean {
    const enApp =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as { standalone?: boolean }).standalone === true;
    return !Capacitor.isNativePlatform() && !enApp && !this.instalada();
  }

  /** Abre el instalador del navegador. Si no lo ofrece, devuelve las instrucciones. */
  async instalar(): Promise<string> {
    if (pendiente) {
      const evento = pendiente;
      pendiente = null;
      await evento.prompt();
      await evento.userChoice;
      return '';
    }
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    return ios
      ? 'En Safari, toca «Compartir» y luego «Añadir a pantalla de inicio».'
      : 'Abre el menú del navegador y elige «Instalar Registeria» o «Añadir a pantalla de inicio».';
  }
}
