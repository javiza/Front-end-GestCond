import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface Residente {
  id: number;
  nombre: string;
  rut: string;
  email: string;
  telefono?: string;
  rol: 'locatario';
  activo: boolean;
  es_dueno: boolean;
  fecha_creacion: string;
  casa?: {
    id: number;
    direccion: string;
  };
}

export interface CreateResidenteDto {
  nombre: string;
  rut: string;
  email: string;
  telefono?: string;
  id_casa: number;
  id_usuario?: number;
  activo?: boolean;
  es_dueno?: boolean;
}

export interface UpdateResidenteDto {
  nombre?: string;
  rut?: string;
  email?: string;
  telefono?: string | null; // null borra el teléfono
  id_casa?: number;
  activo?: boolean;
  es_dueno?: boolean;
}
export interface VehiculoIntegrante {
  id: number;
  patente: string;
  tipo_vehiculo: string | null;
  marca: string | null;
  modelo: string | null;
  color: string | null;
  /** A nombre de quién está; null si su dueño ya no figura en la casa. */
  dueno_tipo: 'residente' | 'familiar' | null;
  dueno_id: number | null;
}

export interface Integrante {
  tipo: 'residente' | 'familiar';
  id: number;
  nombre: string;
  rut: string | null;
  email: string | null;
  telefono: string | null;
  es_dueno: boolean;
  es_yo: boolean;
  /** El dueño puede editarlo y eliminarlo desde su sesión. */
  editable: boolean;
  parentesco: string | null;
  familiar_de: string | null;
  vehiculos: VehiculoIntegrante[];
}

export interface ResidenteMiCasaDto {
  nombre: string;
  rut: string;
  email: string;
  telefono?: string | null; // en edición, null/'' borra el teléfono
}

/** Familiar que el dueño carga en su casa; sin id_residente queda asociado al dueño. */
export interface FamiliarMiCasaDto {
  nombre: string;
  rut?: string | null;
  parentesco?: string | null;
  telefono?: string | null;
  email?: string | null;
  id_residente?: number;
}

export interface VehiculoMiCasaDto {
  patente: string;
  tipo_vehiculo: string;
  marca?: string | null;
  modelo?: string | null;
  color?: string | null;
  dueno_tipo?: 'residente' | 'familiar';
  dueno_id?: number;
}

export interface MiCasa {
  casa: { id: number; direccion: string };
  integrantes: Integrante[];
  otros_vehiculos: VehiculoIntegrante[];
}

@Injectable({
  providedIn: 'root'
})
export class ResidentesService {
 private apiUrl = `${environment.apiUrl}/residentes`;

  constructor(private http: HttpClient) {}

  /** Sesión de locatario: indica si puede ver a los integrantes (solo el dueño). */
  permisoMiCasa(): Observable<{ puede_ver_integrantes: boolean }> {
    return this.http.get<{ puede_ver_integrantes: boolean }>(`${this.apiUrl}/mi-casa/permiso`);
  }

  /** Sesión de locatario: integrantes de su casa, con sus datos y vehículos. */
  miCasa(): Observable<MiCasa> {
    return this.http.get<MiCasa>(`${this.apiUrl}/mi-casa`);
  }

  /** Sesión de locatario (dueño): registra un residente en su casa. */
  crearResidenteMiCasa(dto: ResidenteMiCasaDto): Observable<{ id: number }> {
    return this.http.post<{ id: number }>(`${this.apiUrl}/mi-casa/residentes`, dto);
  }

  actualizarResidenteMiCasa(id: number, dto: Partial<ResidenteMiCasaDto>): Observable<{ id: number }> {
    return this.http.put<{ id: number }>(`${this.apiUrl}/mi-casa/residentes/${id}`, dto);
  }

  eliminarResidenteMiCasa(id: number): Observable<{ ok: true }> {
    return this.http.delete<{ ok: true }>(`${this.apiUrl}/mi-casa/residentes/${id}`);
  }

  crearFamiliarMiCasa(dto: FamiliarMiCasaDto): Observable<{ id: number }> {
    return this.http.post<{ id: number }>(`${this.apiUrl}/mi-casa/familiares`, dto);
  }

  actualizarFamiliarMiCasa(id: number, dto: Partial<FamiliarMiCasaDto>): Observable<{ id: number }> {
    return this.http.put<{ id: number }>(`${this.apiUrl}/mi-casa/familiares/${id}`, dto);
  }

  eliminarFamiliarMiCasa(id: number): Observable<{ ok: true }> {
    return this.http.delete<{ ok: true }>(`${this.apiUrl}/mi-casa/familiares/${id}`);
  }

  crearVehiculoMiCasa(dto: VehiculoMiCasaDto): Observable<{ id: number }> {
    return this.http.post<{ id: number }>(`${this.apiUrl}/mi-casa/vehiculos`, dto);
  }

  actualizarVehiculoMiCasa(id: number, dto: Partial<VehiculoMiCasaDto>): Observable<{ id: number }> {
    return this.http.put<{ id: number }>(`${this.apiUrl}/mi-casa/vehiculos/${id}`, dto);
  }

  eliminarVehiculoMiCasa(id: number): Observable<{ ok: true }> {
    return this.http.delete<{ ok: true }>(`${this.apiUrl}/mi-casa/vehiculos/${id}`);
  }

 findAll(): Observable<Residente[]> {
    return this.http.get<Residente[]>(this.apiUrl);
  }

  findOne(id: number): Observable<Residente> {
    return this.http.get<Residente>(`${this.apiUrl}/${id}`);
  }

  create(dto: CreateResidenteDto): Observable<Residente> {
    return this.http.post<Residente>(this.apiUrl, dto);
  }
update(id:number,dto:UpdateResidenteDto) {
  return this.http.put<Residente>(
    `${this.apiUrl}/${id}`,
    dto
  );
}

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
