import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { Destino, TerrenoService } from 'src/app/core/services/terreno/terreno.service';

const CADA_MS = 30_000;

/** Envío de la ubicación GPS del guardia: puntual, o recorrido en vivo mientras él lo mantenga activo. */
@Injectable({ providedIn: 'root' })
export class UbicacionService {
  activo = false;
  ultimoEnvio: Date | null = null;
  error = '';
  /** Quién ve el recorrido en vivo. */
  destino: Destino = { para_todos: false, ids_destinatarios: [] };

  private reloj?: ReturnType<typeof setInterval>;
  private bloqueoPantalla: any = null;

  constructor(private terreno: TerrenoService, auth: AuthService) {
    auth.sesionCambiada$.subscribe(() => {
      if (!auth.isLoggedIn()) this.apagar();
    });
  }

  async enviar(origen: 'envio' | 'seguimiento', destino: Destino): Promise<void> {
    const p = await this.posicion();
    // el guardia pudo apagar el recorrido mientras se obtenía la posición
    if (origen === 'seguimiento' && !this.activo) return;
    await firstValueFrom(
      this.terreno.compartir({
        latitud: p.coords.latitude,
        longitud: p.coords.longitude,
        precision_m: p.coords.accuracy,
        origen,
        ...destino,
      }),
    );
  }

  iniciar(destino: Destino) {
    this.apagar();
    this.destino = destino;
    this.activo = true;
    this.error = '';
    void this.pulso();
    this.reloj = setInterval(() => void this.pulso(), CADA_MS);
    // Con la pantalla apagada el navegador deja de entregar el GPS
    (navigator as any).wakeLock?.request('screen').then(
      (b: any) => (this.activo ? (this.bloqueoPantalla = b) : b.release()),
      () => {},
    );
  }

  detener() {
    if (!this.activo) return;
    this.apagar();
    this.terreno.detenerSeguimiento().subscribe({ error: () => {} });
  }

  mensajeDe(e: any): string {
    if (e?.code === 1) return 'Permite el acceso a la ubicación en el navegador.';
    if (e?.code === 2 || e?.code === 3) return 'No se pudo obtener la señal GPS. Intenta al aire libre.';
    return e?.error?.message || e?.message || 'No se pudo enviar la ubicación.';
  }

  private apagar() {
    this.activo = false;
    this.ultimoEnvio = null;
    clearInterval(this.reloj);
    this.bloqueoPantalla?.release?.();
    this.bloqueoPantalla = null;
  }

  private async pulso() {
    try {
      await this.enviar('seguimiento', this.destino);
      if (this.activo) {
        this.ultimoEnvio = new Date();
        this.error = '';
      }
    } catch (e: any) {
      this.error = this.mensajeDe(e);
      // turno cerrado, permiso negado o destinatario que ya no está: no tiene sentido insistir
      if (e?.code === 1 || e?.status === 403 || e?.status === 400) this.apagar();
    }
  }

  private posicion(): Promise<GeolocationPosition> {
    return new Promise((ok, falla) => {
      if (!navigator.geolocation) return falla(new Error('Este dispositivo no entrega ubicación.'));
      navigator.geolocation.getCurrentPosition(ok, falla, {
        enableHighAccuracy: true,
        timeout: 20_000,
        maximumAge: 5_000,
      });
    });
  }
}
