import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Observable } from 'rxjs';
import { VisitaEsperada } from 'src/app/core/services/qr-validacion/qr-validacion.service';
import { VisitasEsperadasService } from './visitas-esperadas.service';

/** Aviso al guardia: visitas programadas para hoy, con su hora prevista de llegada. */
@Component({
  selector: 'app-visitas-esperadas',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './visitas-esperadas.component.html',
  styleUrls: ['./visitas-esperadas.component.scss'],
})
export class VisitasEsperadasComponent implements OnInit, OnDestroy {
  lista$: Observable<VisitaEsperada[]>;

  constructor(private service: VisitasEsperadasService) {
    this.lista$ = this.service.lista$;
  }

  ngOnInit() {
    this.service.iniciar();
  }

  ngOnDestroy() {
    this.service.detener();
  }

  actualizar() {
    this.service.refrescar();
  }

  hora(iso?: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  etiqueta(v: VisitaEsperada): string {
    return v.estado_horario === 'dentro'
      ? 'Ahora'
      : v.estado_horario === 'despues'
        ? 'Atrasada'
        : 'Pendiente';
  }

  ahora(lista: VisitaEsperada[]): number {
    return lista.filter((v) => v.estado_horario === 'dentro').length;
  }

  trackId(_: number, v: VisitaEsperada) {
    return v.id;
  }
}
