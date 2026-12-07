import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IonButton } from '@ionic/angular/standalone';

/**
 * Botones del final de un formulario del administrador: «Cancelar edición» (solo al editar)
 * y el botón principal «Registrar» / «Actualizar». Va dentro del <form>, así que el botón
 * de envío sigue disparando (ngSubmit) del formulario.
 */
@Component({
  selector: 'app-form-acciones',
  standalone: true,
  imports: [CommonModule, IonButton],
  template: `
    <div class="rv-acciones">
      <ion-button
        *ngIf="editando"
        type="button"
        fill="outline"
        color="medium"
        size="small"
        (click)="cancelar.emit()"
      >
        Cancelar edición
      </ion-button>
      <ion-button type="submit" color="primary" [disabled]="deshabilitado">
        <svg slot="start" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
        {{ editando ? 'Actualizar' : 'Registrar' }}
      </ion-button>
    </div>
  `,
  styles: [':host { display: block; flex: 1 1 100%; margin-top: 2px; }'],
})
export class FormAccionesComponent {
  /** true cuando se está editando un registro existente. */
  @Input() editando = false;
  /** Bloquea el botón principal (p. ej. mientras se guarda). */
  @Input() deshabilitado = false;
  @Output() cancelar = new EventEmitter<void>();
}
