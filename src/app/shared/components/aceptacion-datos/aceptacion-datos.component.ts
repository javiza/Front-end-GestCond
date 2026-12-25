import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NgIf } from '@angular/common';
import { RouterLink } from '@angular/router';

/**
 * Casilla de aceptación del tratamiento de datos personales (normativa chilena de protección
 * de datos: Ley N° 19.628 y Ley N° 21.719).
 *  - 'titular': la persona registra sus propios datos (alta de condominio / administrador).
 *  - 'tercero': el administrador registra datos de otras personas (residentes, guardias, etc.).
 * No usa ngModel: se puede poner dentro de cualquier <form> sin alterar sus validaciones.
 */
@Component({
  selector: 'app-aceptacion-datos',
  standalone: true,
  imports: [UnidadPipe, NgIf, RouterLink],
  templateUrl: './aceptacion-datos.component.html',
  styleUrls: ['./aceptacion-datos.component.scss'],
})
export class AceptacionDatosComponent {
  private static contador = 0;
  readonly uid = `acepta-datos-${++AceptacionDatosComponent.contador}`;

  @Input() aceptado = false;
  @Input() variante: 'titular' | 'tercero' = 'titular';
  /** Resalta la casilla en rojo (p. ej. tras intentar enviar sin aceptar). */
  @Input() invalido = false;
  @Output() aceptadoChange = new EventEmitter<boolean>();

  cambiar(ev: Event) {
    this.aceptado = (ev.target as HTMLInputElement).checked;
    this.aceptadoChange.emit(this.aceptado);
  }
}
