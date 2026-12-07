import { Pipe, PipeTransform, inject } from '@angular/core';
import { TerminologiaService } from 'src/app/core/services/terminologia/terminologia.service';

/**
 * Cambia "casa(s)" por el nombre que eligió el administrador (departamentos, habitaciones…).
 * Uso: {{ 'Gestión Casas' | unidad }}. Es impuro a propósito: así se actualiza solo cuando
 * llega la elección desde el servidor, sin recargar la pantalla.
 */
@Pipe({ name: 'unidad', standalone: true, pure: false })
export class UnidadPipe implements PipeTransform {
  private terminologia = inject(TerminologiaService);
  private ultimoTexto: string | null | undefined;
  private ultimoTipo: string | null | undefined;
  private ultimoResultado = '';

  transform(texto: string | null | undefined): string {
    const tipo = this.terminologia.tipo();
    if (texto === this.ultimoTexto && tipo === this.ultimoTipo) return this.ultimoResultado;
    this.ultimoTexto = texto;
    this.ultimoTipo = tipo;
    this.ultimoResultado = this.terminologia.t(texto);
    return this.ultimoResultado;
  }
}
