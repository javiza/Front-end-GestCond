import { mensajeError } from 'src/app/shared/utils/errores';
import { Injectable, inject } from '@angular/core';
import { AlertController, ToastController } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { checkmarkCircleOutline } from 'ionicons/icons';

addIcons({ checkmarkCircleOutline });

/** Alertas reutilizables y traducción de los errores del backend a mensajes claros. */
@Injectable({
  providedIn: 'root',
})
export class AlertasService {
  private alertCtrl = inject(AlertController);
  private toastCtrl = inject(ToastController);

  /** Último aviso de carga mostrado (para no repetir el mismo error varias veces seguidas). */
  private ultimoErrorCarga = { texto: '', en: 0 };

  /**
   * Confirma que una operación salió bien (registrar, actualizar, eliminar...).
   * Es un aviso verde que se cierra solo: no obliga a pulsar «Aceptar» al cargar varios registros seguidos.
   */
  async exito(mensaje: string): Promise<void> {
    const toast = await this.toastCtrl.create({
      message: mensaje,
      duration: 3200,
      color: 'success',
      position: 'top',
      icon: 'checkmark-circle-outline',
      buttons: [{ text: 'OK', role: 'cancel' }],
    });
    await toast.present();
  }

  /**
   * Para fallos al CARGAR datos (listas, selectores). Es un aviso rojo que no bloquea la pantalla.
   * No avisa si la sesión expiró o la suscripción venció (401/402): en esos casos la app ya redirige.
   */
  async errorCarga(titulo: string, err: unknown): Promise<void> {
    console.error(`${titulo}:`, err);
    const status = (err as { status?: unknown } | null | undefined)?.status;
    if (status === 401 || status === 402) return;

    const texto = `${titulo}. ${this.mensajeDeError(err)}`;
    const ahora = Date.now();
    if (texto === this.ultimoErrorCarga.texto && ahora - this.ultimoErrorCarga.en < 4000) return;
    this.ultimoErrorCarga = { texto, en: ahora };

    const toast = await this.toastCtrl.create({
      message: texto,
      duration: 5000,
      color: 'danger',
      position: 'top',
      buttons: [{ text: 'Cerrar', role: 'cancel' }],
    });
    await toast.present();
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

  mensajeDeError(err: unknown, porDefecto?: string): string {
    const status = (err as { status?: unknown } | null | undefined)?.status;
    const generico =
      typeof status === 'number' ? `No se pudo completar la operación (error ${status}).` : undefined;
    return mensajeError(err, porDefecto ?? generico);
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
