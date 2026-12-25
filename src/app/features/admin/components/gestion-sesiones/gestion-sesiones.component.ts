import { CommonModule } from '@angular/common';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import { Component, OnInit, inject } from '@angular/core';
import { TerminologiaService } from 'src/app/core/services/terminologia/terminologia.service';
import { FormsModule } from '@angular/forms';
import { AlertController, ToastController } from '@ionic/angular/standalone';
import { BuscadorListaComponent } from 'src/app/shared/components/buscador-lista/buscador-lista.component';
import {
  SesionesService,
  SesionFila,
  TipoSesion,
  PASSWORD_REGEX,
  PASSWORD_MSG,
} from 'src/app/core/services/sesiones/sesiones.service';

@Component({
  selector: 'app-gestion-sesiones',
  standalone: true,
  imports: [CommonModule, FormsModule, BuscadorListaComponent],
  templateUrl: './gestion-sesiones.component.html',
})
export class GestionSesionesComponent implements OnInit {
  tipo: TipoSesion = 'locatario';
  filas: SesionFila[] = [];
  busqueda = '';
  cargando = false;

  private readonly terminos = inject(TerminologiaService);
  /** En una empresa no hay sesiones de locatario. */
  get esEmpresa(): boolean {
    return this.terminos.tipo() === 'empresa';
  }

  constructor(
    private sesiones: SesionesService,
    private alert: AlertController,
    private toast: ToastController,
    private alertas: AlertasService,
  ) {}

  ngOnInit() {
    if (this.esEmpresa) this.tipo = 'guardia';
    this.cargar();
  }

  cambiarTipo(t: TipoSesion) {
    this.tipo = t;
    this.busqueda = '';
    this.cargar();
  }

  cargar() {
    this.cargando = true;
    this.sesiones.listar(this.tipo).subscribe({
      next: (d) => { this.filas = d; this.cargando = false; },
      error: (e) => { this.cargando = false; this.aviso(this.sesiones.mensajeError(e, 'No se pudo cargar la lista.')); },
    });
  }

  get filtradas() {
    const t = this.busqueda.toLowerCase().trim();
    if (!t) return this.filas;
    return this.filas.filter((f) =>
      `${f.nombre} ${f.rut} ${f.email ?? ''}`.toLowerCase().includes(t));
  }

  estado(f: SesionFila): 'sin' | 'activa' | 'desactivada' {
    if (!f.tiene_sesion) return 'sin';
    return f.sesion_activa ? 'activa' : 'desactivada';
  }

  // ───── acciones ─────
  async habilitar(f: SesionFila) {
    const pedirEmail = !f.email;
    const a = await this.alert.create({
      header: 'Habilitar sesión',
      subHeader: f.nombre,
      message: pedirEmail
        ? 'No tiene correo registrado: será su usuario de inicio de sesión.'
        : `Su usuario será ${f.email}.`,
      inputs: [
        ...(pedirEmail ? [{ name: 'email', type: 'email' as const, placeholder: 'Correo' }] : []),
        { name: 'password', type: 'password' as const, placeholder: 'Contraseña' },
      ],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Habilitar',
          handler: (v) => {
            if (pedirEmail && !v.email?.trim()) { this.aviso('Indica el correo.'); return false; }
            if (!PASSWORD_REGEX.test(v.password ?? '')) { this.aviso(PASSWORD_MSG); return false; }
            this.sesiones
              .crear({
                tipo: this.tipo,
                ...(this.tipo === 'locatario' ? { id_residente: f.id } : { id_guardia: f.id }),
                password: v.password,
                email: pedirEmail ? v.email.trim() : undefined,
              })
              .subscribe({
                next: () => { this.aviso('Sesión habilitada.'); this.cargar(); },
                error: (e) => this.aviso(this.sesiones.mensajeError(e, 'No se pudo habilitar la sesión.')),
              });
            return true;
          },
        },
      ],
    });
    await a.present();
  }

  async cambiarPassword(f: SesionFila) {
    const a = await this.alert.create({
      header: 'Cambiar contraseña',
      subHeader: f.nombre,
      inputs: [{ name: 'password', type: 'password', placeholder: 'Nueva contraseña' }],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Guardar',
          handler: (v) => {
            if (!PASSWORD_REGEX.test(v.password ?? '')) { this.aviso(PASSWORD_MSG); return false; }
            this.sesiones.cambiarPassword(this.tipo, f.id, v.password).subscribe({
              next: () => this.aviso('Contraseña actualizada.'),
              error: (e) => this.aviso(this.sesiones.mensajeError(e, 'No se pudo cambiar la contraseña.')),
            });
            return true;
          },
        },
      ],
    });
    await a.present();
  }

  async alternarEstado(f: SesionFila) {
    const activar = !f.sesion_activa;
    if (
      !activar &&
      !(await this.alertas.confirmar(
        'Desactivar sesión',
        `¿Desactivar la sesión de ${f.nombre}? No podrá iniciar sesión.`,
        'Desactivar',
      ))
    )
      return;
    this.sesiones.cambiarEstado(this.tipo, f.id, activar).subscribe({
      next: (r) => { this.aviso(r.message); this.cargar(); },
      error: (e) => this.aviso(this.sesiones.mensajeError(e, 'No se pudo cambiar el estado.')),
    });
  }

  private async aviso(msg: string) {
    const t = await this.toast.create({ message: msg, duration: 2800, position: 'bottom' });
    await t.present();
  }
}
