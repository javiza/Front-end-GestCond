import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from 'src/environments/environment';

const CLAVE = 'sentri_revocar';
const REINTENTO_MS = 30_000;

interface Pendiente {
  uid: number;
  token: string;
}

/** Cierres de sesión hechos sin señal: se reintentan hasta que el servidor los reciba. */
@Injectable({ providedIn: 'root' })
export class RevocacionService {
  private reloj?: ReturnType<typeof setTimeout>;

  constructor(private http: HttpClient) {
    window.addEventListener('online', () => this.enviar());
    // diferido: el interceptor HTTP usa AuthService, que a su vez usa este servicio
    if (this.leer().length) this.programar(0);
  }

  anotar(p: Pendiente): void {
    this.guardar([...this.leer().filter((x) => x.token !== p.token), p]);
  }

  quitar(token: string): void {
    this.guardar(this.leer().filter((x) => x.token !== token));
  }

  /** La misma persona volvió a entrar: revocar ahora le cerraría la sesión nueva. */
  olvidarUsuario(uid: number): void {
    this.guardar(this.leer().filter((x) => x.uid !== uid));
  }

  enviar(): void {
    for (const { token } of this.leer()) {
      this.http.post(`${environment.apiUrl}/auth/revocar`, { token }).subscribe({
        next: () => this.quitar(token),
        error: (e: HttpErrorResponse) => {
          if (e.status === 400) this.quitar(token);
          else this.programar(REINTENTO_MS);
        },
      });
    }
  }

  programar(ms = REINTENTO_MS): void {
    clearTimeout(this.reloj);
    this.reloj = setTimeout(() => this.enviar(), ms);
  }

  private leer(): Pendiente[] {
    try {
      return JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
    } catch {
      return [];
    }
  }

  private guardar(lista: Pendiente[]): void {
    if (lista.length) localStorage.setItem(CLAVE, JSON.stringify(lista));
    else localStorage.removeItem(CLAVE);
  }
}
