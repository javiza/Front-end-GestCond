import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular/standalone';
import {
  DerechosAdminService,
  ETIQUETA_DERECHO,
  SolicitudAdmin,
  TipoDerecho,
} from 'src/app/core/services/cuenta/cuenta.service';

/** Bandeja de la administración: solicitudes de acceso, rectificación, supresión, etc. (plazo legal: 30 días). */
@Component({
  selector: 'app-derechos-datos',
  standalone: true,
  imports: [CommonModule, FormsModule, IonContent],
  templateUrl: './derechos-datos.page.html',
  styleUrls: ['./derechos-datos.page.scss'],
})
export class DerechosDatosPage implements OnInit {
  etiqueta = ETIQUETA_DERECHO;
  tipos = Object.keys(ETIQUETA_DERECHO) as TipoDerecho[];
  solicitudes: SolicitudAdmin[] = [];
  cargando = false;
  mensaje = '';
  abierta: SolicitudAdmin | null = null;
  respuesta = '';
  nueva = { tipo: 'acceso' as TipoDerecho, titular_rut: '', titular_nombre: '', titular_email: '', detalle: '' };
  mostrarNueva = false;

  constructor(private api: DerechosAdminService, private router: Router) {}

  ngOnInit() {
    this.cargar();
  }

  volver() {
    this.router.navigate(['/gestion-locatarios']);
  }

  cargar() {
    this.cargando = true;
    this.api.listar().subscribe({
      next: (r) => ((this.solicitudes = r), (this.cargando = false)),
      error: (e) => this.fallo(e),
    });
  }

  abrir(s: SolicitudAdmin) {
    this.abierta = this.abierta === s ? null : s;
    this.respuesta = '';
  }

  abierta_(s: SolicitudAdmin) {
    return s.estado === 'pendiente' || s.estado === 'en_proceso';
  }

  diasRestantes(s: SolicitudAdmin) {
    return Math.ceil((new Date(s.vence_en).getTime() - Date.now()) / 86_400_000);
  }

  accion(s: SolicitudAdmin, dto: { estado?: string; prorrogar?: boolean }) {
    this.api.gestionar(s, { ...dto, respuesta: this.respuesta || undefined }).subscribe({
      next: () => this.listo('Solicitud actualizada.'),
      error: (e) => this.fallo(e),
    });
  }

  suprimir(s: SolicitudAdmin) {
    if (!confirm('Se anonimizarán los datos identificables de esta persona en tu condominio. Esta acción no se puede deshacer. ¿Continuar?')) return;
    this.api.suprimir(s).subscribe({
      next: () => this.listo('Supresión ejecutada.'),
      error: (e) => this.fallo(e),
    });
  }

  registrar() {
    const d = this.nueva;
    this.api
      .registrar({ tipo: d.tipo, titular_rut: d.titular_rut, titular_nombre: d.titular_nombre || undefined, titular_email: d.titular_email || undefined, detalle: d.detalle || undefined })
      .subscribe({
        next: () => {
          this.mostrarNueva = false;
          this.nueva = { tipo: 'acceso', titular_rut: '', titular_nombre: '', titular_email: '', detalle: '' };
          this.listo('Solicitud registrada. Plazo de respuesta: 30 días corridos.');
        },
        error: (e) => this.fallo(e),
      });
  }

  private listo(m: string) {
    this.mensaje = m;
    this.abierta = null;
    this.cargar();
  }

  private fallo(e: any) {
    this.cargando = false;
    const m = e?.error?.message;
    this.mensaje = Array.isArray(m) ? m.join(' ') : m || 'No se pudo completar la acción.';
  }
}
