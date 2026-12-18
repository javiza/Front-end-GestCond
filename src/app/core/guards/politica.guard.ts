import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';
import { Observable, catchError, map, of } from 'rxjs';
import { AuthService } from '../services/auth/auth.service';
import { PoliticaService } from '../services/politica/politica.service';

/**
 * Nadie usa la aplicación sin haber aceptado los Términos de uso y la Política de privacidad
 * vigentes. Va DESPUÉS de RoleGuard. Si no hay conexión con el servidor no se bloquea la operación
 * del condominio (la constancia legal vive en el servidor y se pedirá en el siguiente ingreso).
 */
@Injectable({ providedIn: 'root' })
export class PoliticaGuard implements CanActivate {
  constructor(private auth: AuthService, private politica: PoliticaService, private router: Router) {}

  canActivate(): Observable<boolean | UrlTree> {
    if (!this.auth.isLoggedIn() || this.politica.yaAceptada()) return of(true);
    return this.politica.estado().pipe(
      map((e) => (e.aceptada ? true : this.router.createUrlTree(['/aceptar-politicas']))),
      catchError(() => of(true)),
    );
  }
}
