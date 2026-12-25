import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable, Subscription, map } from 'rxjs';
import { RegistroVisitasService } from 'src/app/core/services/registro-visitas/registro-visitas.service';

/** Minutos desde los que un delivery se considera demasiado largo (el backend usa el mismo valor). */
export const UMBRAL_DELIVERY_MIN = 20;
/** Desde estos minutos la alerta pasa de amarilla a roja. */
export const UMBRAL_CRITICO_MIN = 40;

export type Gravedad = 'aviso' | 'critico' | 'cerrado';

/**
 * Deliveries con más de 20 minutos: carga inicial + avisos en tiempo real (socket).
 * Vive aparte del componente para que el contador también se vea en el menú del guardia.
 */
@Injectable({ providedIn: 'root' })
export class DeliveryAlertasService implements OnDestroy {
  private readonly _alertas$ = new BehaviorSubject<any[]>([]);
  readonly alertas$ = this._alertas$.asObservable();
  /** Cuántos delivery siguen dentro del conjunto (los que importan al guardia). */
  readonly dentro$: Observable<number> = this.alertas$.pipe(map((l) => l.filter((a) => !this.salida(a)).length));
  /** Último aviso nuevo recibido por socket (para animar la campana). */
  readonly nueva$ = new BehaviorSubject<number>(0);

  private socketSub?: { unsubscribe: () => void };
  private iniciado = false;
  private subReconexion?: Subscription;

  constructor(private visitas: RegistroVisitasService) {}

  iniciar() {
    if (this.iniciado) return;
    this.iniciado = true;
    this.recargar();
    this.socketSub = this.visitas.onAlertaDelivery((r) => this.alRecibir(r));
    this.subReconexion = this.visitas.reconectado$?.subscribe(() => this.recargar());
  }

  detener() {
    this.socketSub?.unsubscribe();
    this.socketSub = undefined;
    this.subReconexion?.unsubscribe();
    this.iniciado = false;
  }

  ngOnDestroy() {
    this.detener();
  }

  recargar() {
    this.visitas.getDeliveriesLargos().subscribe({
      next: (data) => this._alertas$.next(this.ordenar((data ?? []).filter((v) => !v.alertaLeida && !v.alerta_leida))),
      error: () => {
        /* se mantiene lo que ya había; el socket sigue avisando */
      },
    });
  }

  /** El backend emite este evento al pasar los 20 min y también al registrar cualquier salida. */
  private alRecibir(r: any) {
    if (!r || (r.tipoVisita !== 'delivery' && r.tipo_visita !== 'delivery')) return;
    const actuales = this._alertas$.value;
    const idx = actuales.findIndex((a) => a.id === r.id);
    const califica = !!(r.alertaDelivery ?? r.alerta_delivery) && !(r.alertaLeida ?? r.alerta_leida);

    if (!califica) {
      // salió antes de los 20 min (o ya estaba leída): no corresponde mostrarla
      if (idx !== -1) this._alertas$.next(actuales.filter((a) => a.id !== r.id));
      return;
    }
    if (idx !== -1) {
      const copia = [...actuales];
      copia[idx] = { ...copia[idx], ...r };
      this._alertas$.next(this.ordenar(copia));
    } else {
      this._alertas$.next(this.ordenar([r, ...actuales]));
      this.nueva$.next(Date.now());
    }
  }

  marcarLeida(id: number, alFinalizar?: (ok: boolean) => void) {
    this.visitas.marcarLeida(id).subscribe({
      next: () => {
        this.quitar(id);
        alFinalizar?.(true);
      },
      error: () => alFinalizar?.(false),
    });
  }

  /** Registra la salida del delivery; sigue en la lista (con su tiempo final) hasta marcarla como leída. */
  registrarSalida(id: number, alFinalizar?: (ok: boolean) => void) {
    this.visitas.marcarSalida(id).subscribe({
      next: (res) => {
        const lista = this._alertas$.value.map((a) =>
          a.id === id ? { ...a, fechaHoraSalida: res?.fechaHoraSalida ?? new Date().toISOString() } : a,
        );
        this._alertas$.next(this.ordenar(lista));
        alFinalizar?.(true);
      },
      error: () => alFinalizar?.(false),
    });
  }

  private quitar(id: number) {
    this._alertas$.next(this._alertas$.value.filter((a) => a.id !== id));
  }

  // ───────── Utilidades de tiempo ─────────
  ingreso(a: any): string | null {
    return a.fechaHoraIngreso ?? a.fecha_hora_ingreso ?? null;
  }

  salida(a: any): string | null {
    return a.fechaHoraSalida ?? a.fecha_hora_salida ?? null;
  }

  minutos(a: any, ahora = Date.now()): number {
    const ini = this.ingreso(a);
    if (!ini) return 0;
    const fin = this.salida(a) ? new Date(this.salida(a)!).getTime() : ahora;
    return Math.max(0, Math.floor((fin - new Date(ini).getTime()) / 60000));
  }

  gravedad(a: any, ahora = Date.now()): Gravedad {
    if (this.salida(a)) return 'cerrado';
    return this.minutos(a, ahora) >= UMBRAL_CRITICO_MIN ? 'critico' : 'aviso';
  }

  /** Los que siguen dentro primero y, entre ellos, el que lleva más tiempo. */
  private ordenar(lista: any[]): any[] {
    return [...lista].sort((a, b) => {
      const da = this.salida(a) ? 1 : 0;
      const db = this.salida(b) ? 1 : 0;
      if (da !== db) return da - db;
      return new Date(this.ingreso(a) ?? 0).getTime() - new Date(this.ingreso(b) ?? 0).getTime();
    });
  }
}
