import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  Comprobante,
  ComprobantesService,
  DatosFacturacion,
} from 'src/app/core/services/comprobantes/comprobantes.service';
import { CondominioPlataforma, PlataformaService } from 'src/app/core/services/plataforma/plataforma.service';
import { descargarBlob } from 'src/app/shared/utils/descargar-archivo';
import { mensajeError } from 'src/app/shared/utils/errores';

/** Sube el PDF emitido en el SII, lo envía por correo y muestra el resultado. */
@Component({
  selector: 'app-comprobantes-plataforma',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './comprobantes.component.html',
  styleUrls: ['../../../suscripcion/components/mis-comprobantes/mis-comprobantes.component.scss'],
})
export class ComprobantesPlataformaComponent implements OnInit {
  private readonly api = inject(ComprobantesService);
  private readonly plataforma = inject(PlataformaService);

  comunidades: CondominioPlataforma[] = [];
  documentos: Comprobante[] = [];
  datos: DatosFacturacion | null = null;
  clienteId: number | null = null;
  tipo = 'BOLETA';
  folio: number | null = null;
  monto: number | null = null;
  archivo: File | null = null;
  enviando = false;
  reenviando: number | null = null;
  error = '';
  aviso = '';

  ngOnInit(): void {
    this.plataforma.dashboard().subscribe({
      next: (d) => (this.comunidades = d.condominios),
      error: (e) => (this.error = mensajeError(e)),
    });
    this.listar();
  }

  listar(): void {
    this.api.listar().subscribe({
      next: (d) => (this.documentos = d),
      error: (e) => (this.error = mensajeError(e)),
    });
  }

  elegirComunidad(): void {
    this.datos = null;
    this.error = this.aviso = '';
    const id = this.clienteId;
    if (!id) return;
    this.api.datosDe(id).subscribe({
      next: ({ datos }) => {
        if (id !== this.clienteId) return;
        this.datos = datos;
        if (datos) this.tipo = datos.tipo_documento;
        if (!datos) this.error = 'Esta comunidad todavía no registra sus datos de facturación.';
      },
      error: (e) => (this.error = mensajeError(e)),
    });
  }

  elegirArchivo(evento: Event): void {
    const f = (evento.target as HTMLInputElement).files?.[0] ?? null;
    this.error = '';
    this.archivo = f;
    if (f && (!f.name.toLowerCase().endsWith('.pdf') || f.size > 2 * 1024 * 1024)) {
      this.archivo = null;
      this.error = 'El archivo debe ser un PDF de hasta 2 MB.';
    }
  }

  subir(formulario: HTMLFormElement): void {
    this.error = this.aviso = '';
    if (!this.clienteId || !this.folio || !this.monto || !this.archivo) {
      this.error = 'Elige la comunidad e indica folio, monto y el PDF.';
      return;
    }
    const f = new FormData();
    f.append('cliente_id', String(this.clienteId));
    f.append('tipo', this.tipo);
    f.append('folio', String(this.folio));
    f.append('monto', String(this.monto));
    f.append('file', this.archivo);
    this.enviando = true;
    this.api.subir(f).subscribe({
      next: (c) => {
        this.enviando = false;
        this.resultado(c);
        this.folio = this.monto = this.archivo = null;
        formulario.querySelector<HTMLInputElement>('input[type=file]')!.value = '';
        this.listar();
      },
      error: (e) => {
        this.enviando = false;
        this.error = mensajeError(e);
        this.listar();
      },
    });
  }

  reenviar(c: Comprobante): void {
    this.error = this.aviso = '';
    this.reenviando = c.id;
    this.api.enviar(c.id).subscribe({
      next: (r) => {
        this.reenviando = null;
        this.resultado(r);
        this.listar();
      },
      error: (e) => {
        this.reenviando = null;
        this.error = mensajeError(e);
        this.listar();
      },
    });
  }

  descargar(c: Comprobante): void {
    this.api.pdf(c.id).subscribe({
      next: (b) => descargarBlob(b, `${c.tipo.toLowerCase()}-${c.folio}.pdf`),
      error: (e) => (this.error = mensajeError(e)),
    });
  }

  private resultado(c: Comprobante): void {
    if (c.estado === 'ENVIADO') this.aviso = `Enviado a ${c.email}.`;
    else this.error = `Guardado, pero no se envió: ${c.error}`;
  }
}
