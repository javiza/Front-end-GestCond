import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Subscription, timer } from 'rxjs';
import { catchError, of, switchMap } from 'rxjs';
import { QrValidacionService, VisitaEsperada } from 'src/app/core/services/qr-validacion/qr-validacion.service';

/** Visitas con QR esperadas hoy; se actualiza sola cada minuto mientras alguien la use. */
@Injectable({ providedIn: 'root' })
export class VisitasEsperadasService implements OnDestroy {
  private lista = new BehaviorSubject<VisitaEsperada[]>([]);
  readonly lista$ = this.lista.asObservable();
  private sub: Subscription | null = null;
  private usuarios = 0;

  constructor(private qr: QrValidacionService) {}

  /** Empieza a consultar (cada pantalla que lo necesita llama a iniciar/detener). */
  iniciar() {
    this.usuarios++;
    if (this.sub) return;
    this.sub = timer(0, 60_000)
      .pipe(switchMap(() => this.qr.programadasHoy().pipe(catchError(() => of(null)))))
      .subscribe((datos) => {
        if (datos) this.lista.next(datos);
      });
  }

  detener() {
    this.usuarios = Math.max(0, this.usuarios - 1);
    if (!this.usuarios) {
      this.sub?.unsubscribe();
      this.sub = null;
    }
  }

  /** Pide los datos ya (por ejemplo, justo después de confirmar un ingreso). */
  refrescar() {
    this.qr.programadasHoy().subscribe({
      next: (d) => this.lista.next(d),
      error: () => {},
    });
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
  }
}
