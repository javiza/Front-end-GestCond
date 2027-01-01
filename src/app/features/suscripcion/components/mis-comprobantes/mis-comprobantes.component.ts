import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Comprobante,
  ComprobantesService,
  DATOS_VACIOS,
  DatosFacturacion,
} from 'src/app/core/services/comprobantes/comprobantes.service';
import { descargarBlob } from 'src/app/shared/utils/descargar-archivo';
import { mensajeError } from 'src/app/shared/utils/errores';

/** Datos de facturación de la comunidad y sus boletas o facturas. */
@Component({
  selector: 'app-mis-comprobantes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './mis-comprobantes.component.html',
  styleUrls: ['./mis-comprobantes.component.scss'],
})
export class MisComprobantesComponent implements OnInit {
  private readonly api = inject(ComprobantesService);
  datos: DatosFacturacion = { ...DATOS_VACIOS };
  documentos: Comprobante[] = [];
  cargando = true;
  guardando = false;
  error = '';
  aviso = '';

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    this.api.misDatos().subscribe({
      next: ({ datos }) => {
        if (datos) this.datos = { ...datos };
        this.cargando = false;
      },
      error: (e) => this.fallo(e),
    });
    this.api.misDocumentos().subscribe({
      next: (d) => (this.documentos = d),
      error: (e) => this.fallo(e),
    });
  }

  guardar(): void {
    this.guardando = true;
    this.error = this.aviso = '';
    this.api.guardarDatos(this.datos).subscribe({
      next: (d) => {
        this.datos = { ...d };
        this.guardando = false;
        this.aviso = 'Datos de facturación guardados.';
      },
      error: (e) => this.fallo(e),
    });
  }

  descargar(c: Comprobante): void {
    this.error = '';
    this.api.miPdf(c.id).subscribe({
      next: (b) => descargarBlob(b, `${c.tipo.toLowerCase()}-${c.folio}.pdf`),
      error: (e) => this.fallo(e),
    });
  }

  private fallo(e: unknown): void {
    this.cargando = this.guardando = false;
    this.error = mensajeError(e);
  }
}
