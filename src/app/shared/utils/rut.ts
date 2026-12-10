/** "12.345.678-5" o "123456789" → "12345678-5". */
export function normalizarRut(r: string): string {
  const limpio = (r ?? '').replace(/[^0-9kK]/g, '').toUpperCase();
  return limpio.length > 1 ? `${limpio.slice(0, -1)}-${limpio.slice(-1)}` : limpio;
}

/** RUT chileno con dígito verificador correcto (7 u 8 dígitos). */
export function rutValido(r: string): boolean {
  const [cuerpo, dv] = normalizarRut(r).split('-');
  if (!cuerpo || !dv || cuerpo.length < 7 || cuerpo.length > 8) return false;
  let suma = 0;
  let multiplo = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += parseInt(cuerpo.charAt(i), 10) * multiplo;
    multiplo = multiplo < 7 ? multiplo + 1 : 2;
  }
  const esperado = 11 - (suma % 11);
  return dv === (esperado === 11 ? '0' : esperado === 10 ? 'K' : String(esperado));
}

/** Da formato mientras se escribe: "123456789" → "12.345.678-9" (máx. 8 dígitos + verificador). */
export function formatearRut(r: string): string {
  const limpio = (r ?? '').replace(/[^0-9kK]/g, '').toUpperCase().slice(0, 9);
  if (limpio.length <= 1) return limpio;
  const cuerpo = limpio.slice(0, -1).replace(/K/g, '');
  const dv = limpio.slice(-1);
  return `${cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}-${dv}`;
}
