import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';
import { io, Socket } from 'socket.io-client';
import { environment } from 'src/environments/environment';
import { AuthService } from './auth/auth.service';

@Injectable({ providedIn: 'root' })
export class SocketService {
  private socket: Socket;
  private cortado = false;
  private readonly reconexion = new Subject<void>();
  /** Avisa cuando el socket vuelve tras un corte: lo ocurrido entremedio no llega solo. */
  readonly reconectado$ = this.reconexion.asObservable();

  constructor(private authService: AuthService) {
    // El backend exige sesión en el handshake: cookie httpOnly (web) o token (app nativa), vigente en cada (re)conexión.
    this.socket = io(environment.apiUrl, {
      transports: ['websocket'],
      withCredentials: true, // web: el navegador adjunta la cookie de sesión
      auth: (cb) => cb({ token: this.authService.getToken() }),
    });
    this.socket.on('disconnect', () => (this.cortado = true));
    this.socket.on('connect_error', () => (this.cortado = true));
    this.socket.on('connect', () => {
      if (!this.cortado) return;
      this.cortado = false;
      this.reconexion.next();
    });
  }

  onRegistroActualizado(callback: (data: any) => void) {
    this.socket.on('actualizarRegistros', callback);
  }

  /** Alertas de delivery largo. Devuelve un objeto para cancelar la suscripción. */
  onAlertaDelivery(callback: (data: any) => void) {
    this.socket.on('alerta-delivery', callback);
    return { unsubscribe: () => this.socket.off('alerta-delivery', callback) };
  }

  /** Quita un listener registrado con onRegistroActualizado (evita duplicados al destruir el componente). */
  offRegistroActualizado(callback: (data: any) => void) {
    this.socket.off('actualizarRegistros', callback);
  }
}
