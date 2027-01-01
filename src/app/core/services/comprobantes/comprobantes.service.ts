import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from 'src/environments/environment';

export interface DatosFacturacion {
  tipo_documento: 'BOLETA' | 'FACTURA';
  rut: string;
  razon_social: string;
  giro: string;
  direccion: string;
  comuna: string;
  email: string;
}

export interface Comprobante {
  id: number;
  cliente_id: number;
  tipo: 'BOLETA' | 'FACTURA' | 'NOTA_CREDITO';
  folio: string;
  monto: number;
  razon_social: string;
  email: string;
  estado: 'PENDIENTE' | 'ENVIANDO' | 'ENVIADO' | 'FALLIDO';
  error: string | null;
  creado_en: string;
}

export const DATOS_VACIOS: DatosFacturacion = {
  tipo_documento: 'BOLETA', rut: '', razon_social: '', giro: '', direccion: '', comuna: '', email: '',
};

@Injectable({ providedIn: 'root' })
export class ComprobantesService {
  private readonly http = inject(HttpClient);
  private readonly cliente = `${environment.apiUrl}/facturacion`;
  private readonly plataforma = `${environment.apiUrl}/plataforma/comprobantes`;

  misDatos() {
    return this.http.get<{ datos: DatosFacturacion | null }>(`${this.cliente}/datos`);
  }
  guardarDatos(datos: DatosFacturacion) {
    return this.http.put<DatosFacturacion>(`${this.cliente}/datos`, datos);
  }
  misDocumentos() {
    return this.http.get<Comprobante[]>(`${this.cliente}/documentos`);
  }
  miPdf(id: number) {
    return this.http.get(`${this.cliente}/documentos/${id}/pdf`, { responseType: 'blob' });
  }

  listar() {
    return this.http.get<Comprobante[]>(this.plataforma);
  }
  datosDe(clienteId: number) {
    return this.http.get<{ datos: DatosFacturacion | null }>(`${this.plataforma}/datos/${clienteId}`);
  }
  subir(formulario: FormData) {
    return this.http.post<Comprobante>(this.plataforma, formulario);
  }
  enviar(id: number) {
    return this.http.post<Comprobante>(`${this.plataforma}/${id}/enviar`, {});
  }
  pdf(id: number) {
    return this.http.get(`${this.plataforma}/${id}/pdf`, { responseType: 'blob' });
  }
}
