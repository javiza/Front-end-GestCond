import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { io, Socket } from 'socket.io-client';
import { AuthService } from '../auth/auth.service';

@Injectable({ providedIn: 'root' })
export class RegistroVisitasService {
  private apiUrl = `${environment.apiUrl}/registros-ingresos`;

  private socket: Socket;

  constructor(private http: HttpClient, private authService: AuthService) {
    // Conecta automáticamente al backend WebSocket
    this.socket = io(environment.apiUrl, {
      transports: ['websocket'],   // Fuerza WebSocket
      autoConnect: true,
      reconnection: true,
      // El backend exige JWT en el handshake
      auth: (cb) => cb({ token: this.authService.getToken() }),
    });
  }

  crearRegistro(data: any): Observable<any> {
    return this.http.post(this.apiUrl, data);
  }

  /** El responsable autorizó de palabra o por teléfono: registra el ingreso real (con bitácora). */
  registrarConAutorizacionVerbal(data: any): Observable<any> {
    return this.http.post(
      `${environment.apiUrl}/acceso/guardia/solicitudes/autorizacion-verbal`,
      data,
    );
  }

  /** Con `limite` trae solo los ingresos más recientes. */
  obtenerRegistros(limite?: number): Observable<any[]> {
    return this.http.get<any[]>(limite ? `${this.apiUrl}?limite=${limite}` : this.apiUrl);
  }

  obtenerTodasLasVisitas(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/todas`);
  }

  marcarSalida(id: number): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${id}/salida`, {});
  }

  getDeliveriesLargos() {
    return this.http.get<any[]>(`${this.apiUrl}/deliveries-largos`);
  }

  // ESCUCHAR ALERTAS DESDE EL BACKEND
  onAlertaDelivery(callback: (data: any) => void) {
  this.socket.on('alerta-delivery', callback);

  // devolver función para off()
  return {
    unsubscribe: () => this.socket.off('alerta-delivery', callback)
  };
}


  marcarLeida(id: number) {
    return this.http.patch(`${this.apiUrl}/${id}/alerta-leida`, {});
  }
}
