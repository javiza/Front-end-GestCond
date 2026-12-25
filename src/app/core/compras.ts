import { inject, InjectionToken } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Capacitor } from '@capacitor/core';

/**
 * La app de teléfono es solo de uso: no vende, no muestra precios ni lleva a pagar (las tiendas
 * exigen su propio sistema de cobro para lo que se compra dentro de la app). La contratación y el
 * pago se hacen en la web.
 */
export const PUEDE_COMPRAR = new InjectionToken<boolean>('PUEDE_COMPRAR', {
  providedIn: 'root',
  factory: () => !Capacitor.isNativePlatform(),
});

/** Bloquea en el teléfono las pantallas que terminan en un cobro. */
export const soloWebGuard: CanActivateFn = () => inject(PUEDE_COMPRAR) || inject(Router).parseUrl('/home');
