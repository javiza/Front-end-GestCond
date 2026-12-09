import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface Familiar {
  id: number;
  nombre: string;
  rut?: string;
  parentesco?: string;
  telefono?: string;
  email?: string;
  activo: boolean;
  fecha_creacion: string;

  residente?: {
    id: number;
    nombre: string;
    rut?: string;
    telefono?: string | null;
    email?: string;

    casa?: {
      id: number;
      direccion: string;
    };
  };
}

export interface CreateFamiliarDto {
  nombre: string;
  rut?: string;
  parentesco?: string;
  telefono?: string;
  email?: string;
  id_residente: number;
}

export interface UpdateFamiliarDto {
  nombre?: string;
  rut?: string;
  parentesco?: string;
  telefono?: string;
  email?: string;
  id_residente?: number;
}

@Injectable({
  providedIn: 'root',
})
export class FamiliaresService {
  private apiUrl = `${environment.apiUrl}/familiares`;

  constructor(private http: HttpClient) {}

  findAll(): Observable<Familiar[]> {
    return this.http.get<Familiar[]>(this.apiUrl);
  }

  findOne(id: number): Observable<Familiar> {
    return this.http.get<Familiar>(`${this.apiUrl}/${id}`);
  }

  create(dto: CreateFamiliarDto): Observable<Familiar> {
    return this.http.post<Familiar>(this.apiUrl, dto);
  }

  update(id: number, dto: UpdateFamiliarDto): Observable<Familiar> {
    return this.http.patch<Familiar>(
      `${this.apiUrl}/${id}`,
      dto
    );
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}