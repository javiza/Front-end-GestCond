import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from 'src/environments/environment';
import { AuthService } from '../auth/auth.service';

export interface EstadoPolitica {
  version_vigente: string;
  aceptada: boolean;
  aceptada_en: string | null;
}

/** Aceptación de los Términos de uso y la Política de privacidad vigentes (todos los roles). */
@Injectable({ providedIn: 'root' })
export class PoliticaService {
  private api = `${environment.apiUrl}/cuenta/politica`;
  /** Usuario que ya aceptó en esta sesión del navegador (evita consultar en cada pantalla). */
  private aceptoUsuarioId: number | null = null;

  constructor(private http: HttpClient, private auth: AuthService) {
    // Al cambiar de usuario o cerrar sesión se vuelve a comprobar.
    this.auth.sesionCambiada$.subscribe(() => {
      if (this.auth.getUser()?.id !== this.aceptoUsuarioId) this.aceptoUsuarioId = null;
    });
  }

  yaAceptada(): boolean {
    const id = this.auth.getUser()?.id;
    return !!id && id === this.aceptoUsuarioId;
  }

  estado(): Observable<EstadoPolitica> {
    return this.http.get<EstadoPolitica>(this.api).pipe(tap((e) => e.aceptada && this.marcar()));
  }

  aceptar(version: string): Observable<EstadoPolitica> {
    return this.http.post<EstadoPolitica>(`${this.api}/aceptar`, { version }).pipe(tap((e) => e.aceptada && this.marcar()));
  }

  private marcar() {
    this.aceptoUsuarioId = this.auth.getUser()?.id ?? null;
  }
}
