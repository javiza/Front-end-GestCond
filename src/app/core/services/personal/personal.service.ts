import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

//  interfaz EXACTA según backend (Swagger + entidad)
export interface EmpresaContratista {
  id: number;
  nombre_empresa: string;
  nombre_encargado: string;
}

export interface Personal {
  id: number;
  nombre: string;
  rut: string;
  cargo: string;
  telefono?: string | null;
  activo: boolean;
  empresa_contratista?: EmpresaContratista | null; // 
}


//  DTOs alineados con backend
export interface CreatePersonalDto {
  nombre: string;
  rut: string;
  cargo: string;
  telefono?: string;
  id_empresa_contratista?: number;
  activo?: boolean;
}

export interface UpdatePersonalDto {
  nombre?: string;
  rut?: string;
  cargo?: string;
  telefono?: string;
  id_empresa_contratista?: number;
  activo?: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class PersonalService {
  private apiUrl = `${environment.apiUrl}/personal-interno`;

  constructor(private http: HttpClient) {}


  findAll(): Observable<Personal[]> {
    return this.http.get<Personal[]>(this.apiUrl);
  }

  findOne(id: number): Observable<Personal> {
    return this.http.get<Personal>(`${this.apiUrl}/${id}`);
  }

  create(dto: CreatePersonalDto): Observable<Personal> {
    return this.http.post<Personal>(this.apiUrl, dto);
  }

  update(id: number, dto: UpdatePersonalDto): Observable<Personal> {
    return this.http.put<Personal>(`${this.apiUrl}/${id}`, dto);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
