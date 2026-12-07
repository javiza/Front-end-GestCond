/** Descarga un archivo (Blob) en el navegador con el nombre indicado. */
export function descargarBlob(blob: Blob, nombre: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

/** Nombre de archivo con la fecha de hoy, por ejemplo "residentes-2026-11-27.xlsx". */
export function nombreExcel(base: string): string {
  return `${base}-${new Date().toISOString().slice(0, 10)}.xlsx`;
}
