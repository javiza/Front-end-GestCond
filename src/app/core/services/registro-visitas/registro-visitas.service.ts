import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { SocketService } from '../socket.service';

@Injectable({ providedIn: 'root' })
export class RegistroVisitasService {
  private apiUrl = `${environment.apiUrl}/registros-ingresos`;

  // Una sola conexión WebSocket para toda la app: la administra SocketService.
  constructor(private http: HttpClient, private socketService: SocketService) {}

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

  /** Suma a una persona que llegó en el mismo vehículo de un ingreso ya registrado (nombre y RUT opcional). */
  agregarAcompanante(id: number, data: { nombre: string; rut?: string; clave_envio?: string }): Observable<any> {
    return this.http.post(`${this.apiUrl}/${id}/acompanantes`, data);
  }

  marcarSalida(id: number): Observable<any> {
    return this.http.patch(`${this.apiUrl}/${id}/salida`, {});
  }

  getDeliveriesLargos() {
    return this.http.get<any[]>(`${this.apiUrl}/deliveries-largos`);
  }

  /** Emite al recuperar la conexión en tiempo real. */
  get reconectado$() {
    return this.socketService.reconectado$;
  }

  // ESCUCHAR ALERTAS DESDE EL BACKEND
  onAlertaDelivery(callback: (data: any) => void) {
    return this.socketService.onAlertaDelivery(callback);
  }

  marcarLeida(id: number) {
    return this.http.patch(`${this.apiUrl}/${id}/alerta-leida`, {});
  }
}
