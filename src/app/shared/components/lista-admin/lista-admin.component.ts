import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { BuscadorListaComponent } from '../buscador-lista/buscador-lista.component';
import { PaginacionComponent } from '../paginacion/paginacion.component';

/**
 * Sección de lista del administrador: título + buscador (con «Descargar Excel» opcional)
 * + tabla + mensaje de lista vacía + paginación.
 *
 * Uso:
 *   <app-lista-admin titulo="Lista de Empresas" placeholder="Buscar empresa o RUT"
 *     [texto]="busqueda" [resultados]="filtradas.length" [total]="todas.length"
 *     [hayFilas]="paginadas.length > 0" mensajeVacio="No hay empresas registradas."
 *     [pagina]="currentPage" [totalPaginas]="totalPages"
 *     (textoChange)="alBuscar($event)" (anterior)="prevPage()" (siguiente)="nextPage()">
 *     <table class="tabla-lista">…</table>
 *   </app-lista-admin>
 *
 * Lo que va entre las etiquetas (la <table>) se proyecta dentro del contenedor con scroll horizontal.
 * El contenido marcado con ngProjectAs="[antesTabla]" aparece entre el buscador y la tabla (p. ej. chips de filtro).
 */
@Component({
  selector: 'app-lista-admin',
  standalone: true,
  imports: [CommonModule, BuscadorListaComponent, PaginacionComponent],
  template: `
    <div class="lista w-full flex flex-col items-center mt-8">
      <h3 class="text-lg font-semibold text-center">{{ titulo }}</h3>

      <app-buscador-lista
        [placeholder]="placeholder"
        [texto]="texto"
        [resultados]="resultados"
        [total]="total"
        [descargable]="descargable"
        [descargando]="descargando"
        (textoChange)="textoChange.emit($event)"
        (descargar)="descargar.emit()"
      ></app-buscador-lista>

      <ng-content select="[antesTabla]"></ng-content>

      <div *ngIf="hayFilas; else vacio" class="w-full overflow-x-auto" [ngClass]="anchoMax">
        <ng-content></ng-content>
      </div>
      <ng-template #vacio>
        <p class="text-center text-gray-500 mt-4">{{ mensajeVacio }}</p>
      </ng-template>

      <app-paginacion
        [pagina]="pagina"
        [totalPaginas]="totalPaginas"
        (anterior)="anterior.emit()"
        (siguiente)="siguiente.emit()"
      ></app-paginacion>
    </div>
  `,
  styles: [':host { display: block; width: 100%; }'],
})
export class ListaAdminComponent {
  @Input() titulo = '';
  @Input() placeholder = 'Buscar...';
  @Input() texto = '';
  @Input() resultados = 0;
  @Input() total: number | null = null;
  @Input() descargable = false;
  @Input() descargando = false;
  /** false → se muestra `mensajeVacio` en lugar de la tabla. */
  @Input() hayFilas = false;
  @Input() mensajeVacio = '';
  /** Clase de ancho máximo de la tabla (la lista del administrador usa 4xl o 6xl). */
  @Input() anchoMax: 'max-w-4xl' | 'max-w-6xl' = 'max-w-4xl';
  @Input() pagina = 1;
  @Input() totalPaginas = 1;

  @Output() textoChange = new EventEmitter<string>();
  @Output() descargar = new EventEmitter<void>();
  @Output() anterior = new EventEmitter<void>();
  @Output() siguiente = new EventEmitter<void>();
}
