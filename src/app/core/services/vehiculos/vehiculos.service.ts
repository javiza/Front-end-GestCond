import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from 'src/environments/environment';

export interface Vehiculo {
  id: number;
  /** Nombre del propietario (residente o familiar), armado a partir de la respuesta del back. */
  nombre_dueno: string;
  residente?: { id: number; nombre: string } | null;
  familiar?: { id: number; nombre: string } | null;
  patente: string;
  marca: string;
  modelo: string;
  color: string;
  tipo_vehiculo: string;
  casa?: {
    id: number;
    direccion: string;
  };
}

export interface CreateVehiculoDto {
  /** Se debe indicar UNO: id_residente o id_familiar. */
  id_residente?: number;
  id_familiar?: number;
  patente: string;
  marca: string;
  modelo: string;
  color: string;
  tipo_vehiculo: string;
  id_casa: number;
}

/** Vehículo que registra un locatario: la casa y el residente salen de su sesión. */
export interface CreateMiVehiculoDto {
  patente: string;
  tipo_vehiculo: string;
  marca?: string;
  modelo?: string;
  color?: string;
  /** Si se omite, el vehículo queda a nombre del locatario. */
  id_familiar?: number;
}

export interface UpdateVehiculoDto {
  id_residente?: number;
  id_familiar?: number;
  patente?: string;
  marca?: string;
  modelo?: string;
  color?: string;
  tipo_vehiculo?: string;
  id_casa?: number;
}

@Injectable({
  providedIn: 'root',
})
export class VehiculosService {
  private apiUrl = `${environment.apiUrl}/vehiculos`;

  constructor(private http: HttpClient) {}


  findAll(): Observable<Vehiculo[]> {
    return this.http.get<any[]>(this.apiUrl).pipe(
      map((vehiculos) =>
        vehiculos.map((v) => ({
          ...v,
          nombre_dueno: v.residente?.nombre ?? v.familiar?.nombre ?? '',
        }))
      )
    );
  }

  findOne(id: number): Observable<Vehiculo> {
    return this.http.get<any>(`${this.apiUrl}/${id}`).pipe(
      map((v) => ({
        ...v,
        nombre_dueno: v.residente?.nombre ?? v.familiar?.nombre ?? '',
      }))
    );
  }

  /** Sesión de locatario: vehículos de su casa. */
  misVehiculos(): Observable<Vehiculo[]> {
    return this.http.get<Vehiculo[]>(`${this.apiUrl}/mis-vehiculos`);
  }

  /** Sesión de locatario: sus familiares, para elegir a quién pertenece el vehículo. */
  misFamiliares(): Observable<{ id: number; nombre: string; parentesco?: string }[]> {
    return this.http.get<{ id: number; nombre: string; parentesco?: string }[]>(
      `${this.apiUrl}/mis-familiares`,
    );
  }

  /** Sesión de locatario: registra un vehículo a su nombre o de un familiar. */
  crearMiVehiculo(dto: CreateMiVehiculoDto): Observable<Vehiculo> {
    return this.http.post<Vehiculo>(`${this.apiUrl}/mis-vehiculos`, dto);
  }

  create(dto: CreateVehiculoDto): Observable<Vehiculo> {
    return this.http.post<Vehiculo>(this.apiUrl, dto);
  }

  update(id: number, dto: UpdateVehiculoDto): Observable<Vehiculo> {
    return this.http.put<Vehiculo>(`${this.apiUrl}/${id}`, dto);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
