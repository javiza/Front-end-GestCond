import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IonButton } from '@ionic/angular/standalone';

/** Paginación «Anterior · Página X de Y · Siguiente». Solo se ve si hay más de una página. */
@Component({
  selector: 'app-paginacion',
  standalone: true,
  imports: [CommonModule, IonButton],
  template: `
    <nav *ngIf="totalPaginas > 1" class="flex items-center justify-center gap-4 mt-6" aria-label="Paginación">
      <ion-button fill="outline" color="medium" size="small" [disabled]="pagina <= 1" (click)="anterior.emit()">
        Anterior
      </ion-button>
      <span>Página {{ pagina }} de {{ totalPaginas }}</span>
      <ion-button fill="outline" color="medium" size="small" [disabled]="pagina >= totalPaginas" (click)="siguiente.emit()">
        Siguiente
      </ion-button>
    </nav>
  `,
  styles: [':host { display: block; width: 100%; }'],
})
export class PaginacionComponent {
  @Input() pagina = 1;
  @Input() totalPaginas = 1;
  @Output() anterior = new EventEmitter<void>();
  @Output() siguiente = new EventEmitter<void>();
}
