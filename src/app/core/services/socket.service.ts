import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { environment } from 'src/environments/environment';
import { AuthService } from './auth/auth.service';

@Injectable({ providedIn: 'root' })
export class SocketService {
  private socket: Socket;

  constructor(private authService: AuthService) {
    // El backend exige sesión en el handshake: cookie httpOnly (web) o token (app nativa), vigente en cada (re)conexión.
    this.socket = io(environment.apiUrl, {
      transports: ['websocket'],
      withCredentials: true, // web: el navegador adjunta la cookie de sesión
      auth: (cb) => cb({ token: this.authService.getToken() }),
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
