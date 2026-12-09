import { Injectable, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { AlertController } from '@ionic/angular/standalone';

/** Alertas reutilizables y traducción de los errores del backend a mensajes claros. */
@Injectable({
  providedIn: 'root',
})
export class AlertasService {
  private alertCtrl = inject(AlertController);

  exito(mensaje: string): Promise<void> {
    return this.mostrar('Listo', mensaje);
  }

  advertencia(mensaje: string): Promise<void> {
    return this.mostrar('Revisa los datos', mensaje);
  }

  /** Para usar dentro de un catch. También deja el detalle en la consola. */
  error(titulo: string, err: unknown): Promise<void> {
    console.error(`${titulo}:`, err);
    return this.mostrar(titulo, this.mensajeDeError(err));
  }

  /** Devuelve true solo si el usuario presiona el botón de confirmar. */
  async confirmar(titulo: string, mensaje: string, textoConfirmar = 'Aceptar'): Promise<boolean> {
    const alerta = await this.alertCtrl.create({
      header: titulo,
      message: mensaje,
      buttons: [
        { text: 'Volver', role: 'cancel' },
        { text: textoConfirmar, role: 'confirm' },
      ],
    });
    await alerta.present();
    const { role } = await alerta.onDidDismiss();
    return role === 'confirm';
  }

  mensajeDeError(err: unknown): string {
    if (!(err instanceof HttpErrorResponse)) {
      return 'Ocurrió un error inesperado. Intenta nuevamente.';
    }
    if (err.status === 0) {
      return 'No se pudo conectar con el servidor. Revisa tu conexión y que el backend esté encendido.';
    }
    if (err.status === 401) return 'Tu sesión expiró. Inicia sesión nuevamente.';
    if (err.status === 429) return 'Demasiados intentos. Espera un minuto y vuelve a probar.';
    if (err.status >= 500) return 'El servidor tuvo un problema. Intenta nuevamente en unos minutos.';

    // El backend responde { message: string | string[] }
    const detalle = err.error?.message;
    if (Array.isArray(detalle)) return detalle.join('. ');
    return detalle || `No se pudo completar la operación (error ${err.status}).`;
  }

  private async mostrar(titulo: string, mensaje: string): Promise<void> {
    const alerta = await this.alertCtrl.create({
      header: titulo,
      message: mensaje,
      buttons: ['Aceptar'],
    });
    await alerta.present();
  }
}
