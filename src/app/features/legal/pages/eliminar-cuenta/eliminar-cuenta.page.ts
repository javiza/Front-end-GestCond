import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IonContent } from '@ionic/angular/standalone';
import { CuentaService } from 'src/app/core/services/cuenta/cuenta.service';
import { NOMBRE_SISTEMA, SOPORTE_EMAIL } from 'src/app/shared/constants/legal';

/** Formulario público para iniciar la eliminación de una cuenta individual, sin iniciar sesión. */
@Component({
  selector: 'app-eliminar-cuenta',
  standalone: true,
  imports: [CommonModule, IonContent, RouterLink, FormsModule],
  templateUrl: './eliminar-cuenta.page.html',
  styleUrls: ['./eliminar-cuenta.page.scss'],
})
export class EliminarCuentaPage {
  readonly sistema = NOMBRE_SISTEMA;
  readonly soporteEmail = SOPORTE_EMAIL;
  datos: {
    nombre: string;
    email: string;
    tipo_cuenta: 'residente' | 'guardia' | 'administrador' | 'otro';
    condominio: string;
    detalle: string;
  } = { nombre: '', email: '', tipo_cuenta: 'residente', condominio: '', detalle: '' };
  enviando = false;
  solicitudId: number | null = null;
  codigo = '';
  verificada = false;
  resultado = '';
  verificando = false;
  error = '';

  constructor(private readonly cuenta: CuentaService) {}

  enviar(): void {
    if (this.enviando || !this.datos.nombre.trim() || !this.datos.email.trim()) return;
    this.enviando = true;
    this.error = '';
    this.cuenta.solicitarEliminacionPublica({
      ...this.datos,
      nombre: this.datos.nombre.trim(),
      email: this.datos.email.trim(),
      condominio: this.datos.condominio.trim() || undefined,
      detalle: this.datos.detalle.trim() || undefined,
    }).subscribe({
      next: (r) => { this.enviando = false; this.solicitudId = r.solicitud_id; this.resultado = r.mensaje; },
      error: (e) => {
        this.enviando = false;
        const m = e?.error?.message;
        this.error = Array.isArray(m) ? m.join(' ') : (m || 'No pudimos registrar tu solicitud. Inténtalo nuevamente o escribe a soporte.');
      },
    });
  }

  verificar(): void {
    if (!this.solicitudId || this.verificando || !/^\d{6}$/.test(this.codigo)) return;
    this.verificando = true;
    this.error = '';
    this.cuenta.verificarEliminacionPublica(this.solicitudId, this.datos.email.trim(), this.codigo).subscribe({
      next: (r) => {
        this.verificando = false;
        this.verificada = true;
        this.resultado = r.mensaje;
      },
      error: (e) => {
        this.verificando = false;
        const m = e?.error?.message;
        this.error = Array.isArray(m) ? m.join(' ') : (m || 'No pudimos verificar el código.');
      },
    });
  }
}
