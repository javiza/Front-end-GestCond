import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth/auth.service';
import { TerminologiaService } from '../services/terminologia/terminologia.service';
import { environment } from 'src/environments/environment';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const terminologia = inject(TerminologiaService);
  const token = authService.getToken();
  const conSesion = authService.isLoggedIn();
  const esApi = esUrlDeApi(req.url);

  // Web: la cookie httpOnly la envía el navegador (withCredentials). Nativo: Bearer.
  let authReq = req;
  if (esApi) {
    authReq = authService.esNativo()
      ? req.clone({
          setHeaders: {
            'x-auth-mode': 'bearer',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        })
      : req.clone({ withCredentials: true });
  }

  return next(authReq).pipe(
    catchError((err) => {
      // 401 fuera del login: la sesión expiró o el usuario fue desactivado.
      if (err?.status === 401 && conSesion && !req.url.includes('/auth/login') && !req.url.includes('/auth/logout')) {
        authService.logout();
        router.navigate(['/home']);
      }
      // 402: el condominio no tiene suscripción vigente (sin tarjeta, prueba vencida, pago pendiente).
      if (err?.status === 402 && conSesion) {
        if (authService.getUser()?.rol === 'administrador') {
          // el administrador va a regularizarlo; la propia pantalla de suscripción no genera 402
          if (!router.url.startsWith('/suscripcion')) {
            router.navigate(['/suscripcion'], { replaceUrl: true });
          }
        } else {
          sessionStorage.setItem(
            'aviso_login',
            'El servicio de tu condominio está pausado. Contacta al administrador.',
          );
          authService.logout();
          router.navigate(['/home'], { replaceUrl: true });
        }
      }
      return throwError(() => traducirError(err, terminologia));
    }),
  );
};

/** Mismo origen y misma ruta base que la API: un prefijo de texto no basta (api.cl.otro.com). */
function esUrlDeApi(url: string): boolean {
  try {
    const api = new URL(environment.apiUrl, window.location.origin);
    const destino = new URL(url, window.location.origin);
    const base = api.pathname.replace(/\/+$/, '');
    return destino.origin === api.origin && (destino.pathname === base || destino.pathname.startsWith(`${base}/`));
  } catch {
    return false;
  }
}

/** Los mensajes de error del backend hablan de "casas": se muestran con el nombre elegido. */
function traducirError(err: unknown, terminologia: TerminologiaService): unknown {
  if (!(err instanceof HttpErrorResponse)) return err;
  const detalle = err.error?.message;
  if (typeof detalle !== 'string' && !Array.isArray(detalle)) return err;
  const traducido = Array.isArray(detalle)
    ? detalle.map((m) => (typeof m === 'string' ? terminologia.t(m) : m))
    : terminologia.t(detalle);
  return new HttpErrorResponse({
    error: { ...err.error, message: traducido },
    headers: err.headers,
    status: err.status,
    statusText: err.statusText,
    url: err.url ?? undefined,
  });
}
