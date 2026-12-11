/**
 * Traduce un error HTTP del backend a un texto claro para el usuario.
 * Es una función pura (no necesita inyección), así que se puede usar en cualquier componente.
 *
 * El backend responde { statusCode, message: string | string[], error }.
 * `porDefecto` solo se usa cuando el servidor no entregó ningún detalle.
 */
export function mensajeError(
  err: unknown,
  porDefecto = 'Ocurrió un error inesperado. Intenta nuevamente.',
): string {
  const e = err as { status?: unknown; error?: { message?: unknown } } | null | undefined;
  const status = typeof e?.status === 'number' ? e.status : undefined;
  if (status === undefined) return porDefecto;

  if (status === 0) {
    return 'No se pudo conectar con el servidor. Revisa tu conexión y que el backend esté encendido.';
  }
  if (status === 429) return 'Demasiados intentos. Espera un minuto y vuelve a probar.';

  const m = e?.error?.message;
  const detalle = Array.isArray(m)
    ? m.filter((x): x is string => typeof x === 'string' && !!x.trim()).join('. ')
    : typeof m === 'string'
      ? m.trim()
      : '';

  if (status === 401) {
    // Un 401 con motivo propio (p. ej. "contraseña actual incorrecta") se muestra tal cual;
    // si es de sesión/token, se explica que hay que volver a entrar.
    return detalle && !/token|sesi[oó]n|expir|unauthorized/i.test(detalle)
      ? detalle
      : 'Tu sesión expiró. Inicia sesión nuevamente.';
  }

  if (status >= 500) {
    return detalle && !/^internal server error$/i.test(detalle)
      ? `${detalle} (problema del servidor, intenta nuevamente en unos minutos)`
      : 'El servidor tuvo un problema. Intenta nuevamente en unos minutos.';
  }

  if (detalle) return detalle;

  switch (status) {
    case 403:
      return 'No tienes permiso para realizar esta acción.';
    case 404:
      return 'No se encontró el registro (puede haber sido eliminado).';
    case 409:
      return 'Ya existe un registro con esos datos.';
    default:
      return porDefecto;
  }
}
