/** Une una fecha ("2026-12-05") y una hora ("18:30") locales en un instante ISO (UTC). */
export function aIso(fecha: string, hora: string): string {
  return new Date(`${fecha}T${hora}`).toISOString();
}

const dos = (n: number) => String(n).padStart(2, '0');

/** "2026-12-05" en hora local, para un <input type="date">. */
export function fechaLocal(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

/** "18:30" en hora local, para un <input type="time">. */
export function horaLocal(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  return `${dos(d.getHours())}:${dos(d.getMinutes())}`;
}

/** Hoy como "YYYY-MM-DD" (mínimo de un selector de fecha). */
export function hoyLocal(): string {
  return fechaLocal(new Date().toISOString());
}

const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];

/** "sáb 05/12 · 18:00 a 21:00" (si cruza de día, muestra ambas fechas). */
export function textoHorario(desde?: string | null, hasta?: string | null): string {
  if (!desde) return '';
  const d = new Date(desde);
  const dia = (x: Date) => `${DIAS[x.getDay()]} ${dos(x.getDate())}/${dos(x.getMonth() + 1)}`;
  const hora = (x: Date) => `${dos(x.getHours())}:${dos(x.getMinutes())}`;
  if (!hasta) return `${dia(d)} · ${hora(d)}`;
  const h = new Date(hasta);
  return d.toDateString() === h.toDateString()
    ? `${dia(d)} · ${hora(d)} a ${hora(h)}`
    : `${dia(d)} ${hora(d)} a ${dia(h)} ${hora(h)}`;
}
