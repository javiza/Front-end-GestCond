import { Inject, Injectable, InjectionToken } from '@angular/core';
import { KeychainAccess, SecureStorage } from '@aparajita/capacitor-secure-storage';

/** Dónde queda el token en el teléfono. Es una interfaz para poder reemplazarlo en las pruebas. */
export interface AlmacenSeguro {
  leer(): Promise<string | null>;
  guardar(token: string): Promise<void>;
  borrar(): Promise<void>;
}

const CLAVE = 'sentri_token';

/** iOS: Keychain (no viaja a otro equipo). Android: cifrado con una clave del Keystore. */
export const ALMACEN_SEGURO = new InjectionToken<AlmacenSeguro>('ALMACEN_SEGURO', {
  providedIn: 'root',
  factory: () => ({
    leer: () => SecureStorage.getItem(CLAVE),
    guardar: async (token: string) => {
      await SecureStorage.setDefaultKeychainAccess(KeychainAccess.whenUnlockedThisDeviceOnly);
      await SecureStorage.setItem(CLAVE, token);
    },
    borrar: () => SecureStorage.removeItem(CLAVE),
  }),
});

/** Espera máxima al arrancar: si el almacén no responde, se pide iniciar sesión de nuevo. */
export const ESPERA_ALMACEN_MS = 5000;

/**
 * Token de la app nativa. Se mantiene en memoria (el interceptor y el socket lo necesitan al
 * instante) y se guarda en el almacén seguro. Nunca se escribe en localStorage.
 */
@Injectable({ providedIn: 'root' })
export class TokenNativoService {
  private token: string | null = null;
  /** Sube con cada cambio: una lectura lenta no pisa un inicio o cierre de sesión posterior. */
  private version = 0;
  /** Escrituras en fila, para que cerrar e iniciar sesión seguidos queden en orden. */
  private cola: Promise<void> = Promise.resolve();

  constructor(@Inject(ALMACEN_SEGURO) private almacen: AlmacenSeguro) {}

  obtener(): string | null {
    return this.token;
  }

  guardar(token: string): Promise<void> {
    this.version++;
    this.token = token;
    return this.encolar(() => this.almacen.guardar(token));
  }

  borrar(): Promise<void> {
    this.version++;
    this.token = null;
    return this.encolar(() => this.almacen.borrar());
  }

  /**
   * Al abrir la app. `haySesion` = quedan datos de usuario guardados; si no, cualquier token que
   * sobreviva se descarta (en iOS el Keychain no se borra al desinstalar).
   */
  async cargar(haySesion: boolean): Promise<void> {
    // versiones anteriores guardaban el token en localStorage: se traslada y se borra de ahí
    const antiguo = localStorage.getItem('token');
    localStorage.removeItem('token');

    if (!haySesion) return this.conPlazo(this.borrar());
    if (antiguo) return this.conPlazo(this.guardar(antiguo));

    const version = this.version;
    await this.conPlazo(
      this.almacen.leer().then(
        (guardado) => {
          if (version === this.version) this.token = guardado;
        },
        // dato ilegible (p. ej. copia restaurada en otro equipo): se vuelve a iniciar sesión
        (e) => console.warn('No se pudo leer la sesión guardada', e),
      ),
    );
  }

  private encolar(operacion: () => Promise<void>): Promise<void> {
    this.cola = this.cola
      .then(operacion)
      // si falla, la sesión dura mientras la app esté abierta; no se cae a localStorage
      .catch((e) => console.warn('No se pudo actualizar el almacén seguro', e));
    return this.cola;
  }

  private conPlazo(tarea: Promise<void>): Promise<void> {
    let limite: ReturnType<typeof setTimeout>;
    const plazo = new Promise<void>((resolver) => {
      limite = setTimeout(() => {
        this.version++; // una respuesta tardía ya no se usa
        resolver();
      }, ESPERA_ALMACEN_MS);
    });
    return Promise.race([tarea, plazo]).finally(() => clearTimeout(limite));
  }
}
