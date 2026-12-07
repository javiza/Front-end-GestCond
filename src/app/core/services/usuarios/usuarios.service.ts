import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { environment } from 'src/environments/environment';

export interface Usuario {
  id: number;
  nombre: string;
  rut: string;                // agregar rut
  email: string;
  password: string;
  rol: 'administrador' | 'guardia' | 'locatario'; // agregar locatario
  fecha_creacion?: string;  
}
export interface CreateUsuario {
  nombre: string;
  rut: string;
  email: string;
  password: string;
  rol: 'administrador' | 'guardia' | 'locatario';
}

@Injectable({
  providedIn: 'root'
})
export class UsuariosService {
  private apiUrl = `${environment.apiUrl}/usuarios`;

  constructor(private http: HttpClient, private authService: AuthService) {}


  findAll(): Observable<Usuario[]> {
    return this.http.get<Usuario[]>(this.apiUrl);
  }

  findOne(id: string): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.apiUrl}/${id}`);
  }

 create(usuario: CreateUsuario): Observable<Usuario> {
  return this.http.post<Usuario>(this.apiUrl, usuario);
}


  update(id: number, usuario: Partial<Usuario>): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.apiUrl}/${id}`, usuario);
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
