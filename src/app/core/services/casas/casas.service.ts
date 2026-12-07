import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface Casa {
  id: number;
  /** Dirección de la casa (ej. "Los Lirios 123"): calle, avenida o pasaje + número de la vivienda. */
  direccion: string;
  fecha_creacion?: string;
  residentes?: { id: number; nombre: string; rut: string; email: string; telefono?: string; es_dueno: boolean; activo?: boolean }[];
  vehiculos?: { id: number; patente: string }[];
}

export interface CreateCasaDto {
  direccion: string;
}

export interface UpdateCasaDto {
  direccion?: string;
}

export interface FilaImportada {
  fila: number;
  /** Dirección de la casa */
  casa: string;
  nombre: string;
  rut: string;
  email: string;
  estado: 'creado' | 'error' | 'omitido';
  mensaje: string;
  vehiculos_creados?: number;
  /** Contraseña temporal: solo viene en filas creadas y solo en esta respuesta. */
  password?: string;
}

export interface ResultadoImportacion {
  total: number;
  creados: number;
  con_error: number;
  omitidos: number;
  casas_creadas: number;
  resultados: FilaImportada[];
}

@Injectable({ providedIn: 'root' })
export class CasasService {
  private apiUrl = `${environment.apiUrl}/casas`;

  constructor(private http: HttpClient) {}


 findAll(): Observable<Casa[]> {
    return this.http.get<Casa[]>(this.apiUrl);
  }

  findOne(id: number): Observable<Casa> {
    return this.http.get<Casa>(`${this.apiUrl}/${id}`);
  }

  create(dto: CreateCasaDto): Observable<Casa> {
    return this.http.post<Casa>(this.apiUrl, dto);
  }

  update(id: number, dto: UpdateCasaDto): Observable<Casa> {
    return this.http.put<Casa>(`${this.apiUrl}/${id}`, dto);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  /** Carga masiva: casas + dueños (que quedan con acceso de locatario). */
  importarExcel(archivo: File): Observable<ResultadoImportacion> {
    const form = new FormData();
    form.append('file', archivo, archivo.name);
    return this.http.post<ResultadoImportacion>(`${this.apiUrl}/importar`, form);
  }

  descargarPlantilla(): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/importar/plantilla`, { responseType: 'blob' });
  }
}
