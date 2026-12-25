import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';
import { mensajeError } from 'src/app/shared/utils/errores';
import { Component, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { timeout } from 'rxjs';
import { ClavesDeEnvio, ESPERA_REGISTRO_MS, sinRespuesta } from 'src/app/shared/utils/envio';
import { addIcons } from 'ionicons';
import { qrCodeOutline } from 'ionicons/icons';
import { BrowserMultiFormatReader, IScannerControls } from '@zxing/browser';
import {
  ConsultaQr,
  QrValidacionService,
} from 'src/app/core/services/qr-validacion/qr-validacion.service';
import { textoHorario } from 'src/app/shared/utils/horario';
import { VisitasEsperadasService } from '../visitas-esperadas/visitas-esperadas.service';

@Component({
  selector: 'app-lector-qr',
  standalone: true,
  imports: [UnidadPipe, CommonModule, IonicModule],
  templateUrl: './lector-qr.component.html',
  styleUrls: ['./lector-qr.component.scss'],
})
export class LectorQrComponent implements OnDestroy {
  private codeReader = new BrowserMultiFormatReader();
  private claves = new ClavesDeEnvio();
  private controls: IScannerControls | null = null;

  mensaje = 'Presione el botón para iniciar el escáner.';
  /** Último código leído. */
  resultado = '';
  camaraActiva = false;

  /** Paso 1: lo que dice el QR, todavía sin registrar nada. */
  visita: ConsultaQr | null = null;
  consultando = false;
  /** Paso 2: el guardia confirmó y el ingreso quedó registrado. */
  confirmando = false;
  ingresado: { nombre: string; personas: number } | null = null;
  error = '';

  constructor(
    private qrService: QrValidacionService,
    private esperadas: VisitasEsperadasService,
  ) {
    addIcons({ qrCodeOutline });
  }

  get horario(): string {
    return textoHorario(this.visita?.llegada_desde, this.visita?.llegada_hasta);
  }

  /** Inicia la cámara al presionar el botón */
  async iniciarCamara() {
    try {
      const devices = await BrowserMultiFormatReader.listVideoInputDevices();
      if (devices.length === 0) {
        this.mensaje = 'No se detectaron cámaras en el dispositivo.';
        return;
      }
      this.limpiar();
      this.camaraActiva = true;
      this.mensaje = 'Apunte la cámara hacia el código QR...';

      // Cámara trasera por defecto (en Android devices[0] suele ser la frontal)
      this.controls = await this.codeReader.decodeFromConstraints(
        { video: { facingMode: { ideal: 'environment' } } },
        'video',
        (result) => {
          if (result) {
            this.resultado = result.getText();
            this.detenerCamara();
            this.consultar(this.resultado);
          }
        },
      );
    } catch (error) {
      console.error('Error al acceder a la cámara:', error);
      this.mensaje = 'Error al acceder a la cámara.';
    }
  }

  /** Muestra la visita y todas las personas que vienen, SIN registrar el ingreso todavía. */
  consultar(codigo: string) {
    this.consultando = true;
    this.error = '';
    this.mensaje = 'Consultando código QR...';
    this.qrService.consultar(codigo).subscribe({
      next: (res) => {
        this.consultando = false;
        this.visita = res;
        this.mensaje = res.puede_ingresar
          ? 'Revisa quiénes ingresan y confirma.'
          : 'Este código no puede ingresar ahora.';
      },
      error: (err) => {
        this.consultando = false;
        this.visita = null;
        this.mensaje = '';
        this.error = mensajeError(err, 'Código inválido o no registrado.');
      },
    });
  }

  /** El guardia confirma: recién aquí se usa el código y se registra el ingreso de todos. */
  confirmar() {
    if (!this.visita || !this.visita.puede_ingresar || this.confirmando) return;
    const v = this.visita;
    this.confirmando = true;
    this.error = '';
    this.qrService.validarQR(v.codigo_qr, this.claves.para(v.codigo_qr)).pipe(timeout(ESPERA_REGISTRO_MS)).subscribe({
      next: (res) => {
        this.confirmando = false;
        this.ingresado = {
          nombre: v.nombre_visita,
          personas: res?.ingresos_registrados ?? v.total_personas,
        };
        this.visita = null;
        this.mensaje = '';
        this.esperadas.refrescar();
      },
      error: (err) => {
        this.confirmando = false;
        if (sinRespuesta(err)) {
          // se mantiene la visita en pantalla: reintentar usa la misma clave
          this.error = 'No se pudo confirmar por falta de señal. Vuelve a tocar Confirmar: no se duplicará.';
          return;
        }
        // el estado pudo cambiar (ya usado, fuera de horario): se vuelve a consultar
        this.consultar(v.codigo_qr);
        this.error = mensajeError(err, 'No se pudo registrar el ingreso.');
      },
    });
  }

  /** No ingresa: descarta la lectura (el código sigue sin usar). */
  cancelar() {
    this.limpiar();
    this.mensaje = 'Lectura cancelada. El código sigue sin usar.';
  }

  /** Detiene manualmente la cámara */
  detenerCamara() {
    if (this.controls) {
      this.controls.stop();
      this.controls = null;
    }
    this.camaraActiva = false;
  }

  /** Permite leer otro código */
  reintentar() {
    this.limpiar();
    this.iniciarCamara();
  }

  private limpiar() {
    this.resultado = '';
    this.visita = null;
    this.ingresado = null;
    this.error = '';
  }

  ngOnDestroy() {
    this.detenerCamara();
  }
}
