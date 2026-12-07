import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { environment } from 'src/environments/environment';
import { AuthService } from './auth/auth.service';

@Injectable({ providedIn: 'root' })
export class SocketService {
  private socket: Socket;

  constructor(private authService: AuthService) {
    // El backend exige JWT en el handshake; el callback lee el token vigente en cada (re)conexión.
    this.socket = io(environment.apiUrl, {
      auth: (cb) => cb({ token: this.authService.getToken() }),
    });
  }

  onRegistroActualizado(callback: (data: any) => void) {
    this.socket.on('actualizarRegistros', callback);
  }

  /** Quita un listener registrado con onRegistroActualizado (evita duplicados al destruir el componente). */
  offRegistroActualizado(callback: (data: any) => void) {
    this.socket.off('actualizarRegistros', callback);
  }
}
