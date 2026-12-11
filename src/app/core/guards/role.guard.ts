import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, Router } from '@angular/router';
import { AuthService } from '../services/auth/auth.service';

/**
 * Orienta la navegación según el rol guardado al iniciar sesión. El token ya no es legible desde la
 * página (cookie httpOnly), y no hace falta: la seguridad real la aplica el servidor en cada petición.
 */
@Injectable({
  providedIn: 'root',
})
export class RoleGuard implements CanActivate {
  constructor(private authService: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    const expectedRoles: string[] = route.data['roles'] ?? [];

    // isLoggedIn() también descarta la sesión vencida
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/home']);
      return false;
    }

    const rol = this.authService.getRol();
    if (!rol || !expectedRoles.includes(rol)) {
      this.router.navigate(['/home']);
      return false;
    }

    return true;
  }
}
