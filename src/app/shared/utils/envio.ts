import { uuid } from './uuid';

/** Espera máxima al registrar antes de devolver el control al guardia. */
export const ESPERA_REGISTRO_MS = 20_000;

/** true si no hubo respuesta: no se sabe si el servidor alcanzó a guardar. */
export function sinRespuesta(err: any): boolean {
  return err?.name === 'TimeoutError' || [0, 502, 503, 504].includes(err?.status);
}

/** Entrega la misma clave mientras se repitan los mismos datos, para que un reintento no duplique. */
export class ClavesDeEnvio {
  private claves = new Map<string, string>();

  para(datos: unknown): string {
    const k = JSON.stringify(datos);
    if (!this.claves.has(k)) this.claves.set(k, uuid());
    return this.claves.get(k)!;
  }

  olvidar(datos: unknown): void {
    this.claves.delete(JSON.stringify(datos));
  }
}
