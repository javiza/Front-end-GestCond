import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IonButton, IonIcon, IonInput, IonItem } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { closeCircleOutline, downloadOutline, searchOutline } from 'ionicons/icons';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';

/**
 * Buscador de las listas. El botón "Descargar Excel" solo aparece en la sesión del administrador
 * (el backend también exige ese rol) y baja únicamente lo que coincide con lo buscado.
 */
@Component({
  selector: 'app-buscador-lista',
  standalone: true,
  imports: [CommonModule, IonItem, IonInput, IonIcon, IonButton, UnidadPipe],
  template: `
    <div class="w-full mb-4">
      <ion-item>
        <ion-icon name="search-outline" slot="start" color="primary"></ion-icon>
        <ion-input
          [value]="texto"
          [placeholder]="placeholder | unidad"
          (ionInput)="alEscribir($event)"
        ></ion-input>
        <ion-button *ngIf="texto" slot="end" fill="clear" color="medium" size="small" (click)="limpiar()" aria-label="Limpiar búsqueda">
          <ion-icon slot="icon-only" name="close-circle-outline"></ion-icon>
        </ion-button>
      </ion-item>

      <div class="flex flex-wrap items-center justify-between gap-2 mt-2 px-1">
        <span class="text-xs text-gray-500">
          <ng-container *ngIf="total !== null">
            {{ texto.trim() ? resultados + ' de ' + total + ' resultados' : total + ' registros' }}
          </ng-container>
        </span>
        <ion-button
          *ngIf="descargable && esAdmin"
          fill="outline" color="medium" size="small"
          [disabled]="descargando || resultados === 0"
          (click)="descargar.emit()"
        >
          <ion-icon slot="start" name="download-outline"></ion-icon>
          {{ descargando ? 'Generando…' : texto.trim() ? 'Descargar búsqueda en Excel' : 'Descargar Excel' }}
        </ion-button>
      </div>
    </div>
  `,
})
export class BuscadorListaComponent {
  @Input() placeholder = 'Buscar nombre, casa o vehículo';
  @Input() texto = '';
  /** Cantidad de filas que coinciden con la búsqueda y total de la lista (para el contador). */
  @Input() resultados = 0;
  @Input() total: number | null = null;
  /** Muestra el botón de Excel (solo se ve si la sesión es de administrador). */
  @Input() descargable = false;
  @Input() descargando = false;

  @Output() textoChange = new EventEmitter<string>();
  @Output() descargar = new EventEmitter<void>();

  constructor(private auth: AuthService) {
    addIcons({ searchOutline, closeCircleOutline, downloadOutline });
  }

  get esAdmin(): boolean {
    return this.auth.getUser()?.rol === 'administrador';
  }

  alEscribir(ev: Event) {
    const valor = (ev as CustomEvent).detail?.value ?? '';
    this.textoChange.emit(String(valor));
  }

  limpiar() {
    this.textoChange.emit('');
  }
}
