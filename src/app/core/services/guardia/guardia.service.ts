import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface EmpresaContratista {
  id: number;
  nombre_empresa: string;
}

export interface Guardia {
  id: number;
  nombre: string;
  rut: string;
  telefono?: string;
  email?: string;
  activo: boolean;
  puede_autorizar_excepciones?: boolean;
  id_porteria?: number | null;
  usuario?: any;
  empresaContratista?: EmpresaContratista | null;
}

export interface CreateGuardiaDto {
  nombre: string;
  rut: string;
  telefono?: string | null; // null borra el dato al editar
  email?: string | null;
  id_usuario?: number;
  id_empresa_contratista?: number;
  activo?: boolean;
}

export interface UpdateGuardiaDto extends Partial<CreateGuardiaDto> {
  puede_autorizar_excepciones?: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class GuardiasService {
  private apiUrl = `${environment.apiUrl}/guardias`;

  constructor(private http: HttpClient) {}


  findAll(): Observable<Guardia[]> {
    return this.http.get<Guardia[]>(this.apiUrl);
  }

  findOne(id: number): Observable<Guardia> {
    return this.http.get<Guardia>(`${this.apiUrl}/${id}`);
  }

  create(dto: CreateGuardiaDto): Observable<Guardia> {
    return this.http.post<Guardia>(this.apiUrl, dto);
  }

  update(id: number, dto: UpdateGuardiaDto): Observable<Guardia> {
    return this.http.put<Guardia>(`${this.apiUrl}/${id}`, dto);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
