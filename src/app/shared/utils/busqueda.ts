/**
 * Búsqueda de texto de las listas. Misma regla que usa el backend en los Excel filtrados:
 * sin mayúsculas ni tildes, y cada palabra escrita debe aparecer en algún campo de la fila.
 */
export function normalizar(valor: unknown): string {
  if (valor === null || valor === undefined) return '';
  return String(valor)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** true si la búsqueda está vacía o todas sus palabras aparecen en alguno de los campos. */
export function coincide(busqueda: string, campos: unknown[]): boolean {
  const palabras = normalizar(busqueda).split(/\s+/).filter(Boolean);
  if (!palabras.length) return true;
  const texto = campos.map((c) => normalizar(c)).join(' ');
  return palabras.every((p) => texto.includes(p));
}
