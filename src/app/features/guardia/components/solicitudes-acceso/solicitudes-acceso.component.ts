import { mensajeError } from 'src/app/shared/utils/errores';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AlertController, IonicModule, ToastController } from '@ionic/angular';
import {
  AccesoService,
  ConfigAccesoGuardia,
  CrearSolicitud,
  TipoVisita,
  VistaGuardia,
} from 'src/app/core/services/acceso/acceso.service';
import { CasasService, Casa } from 'src/app/core/services/casas/casas.service';
import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';

import { normalizarRut } from 'src/app/shared/utils/rut';
const ESTADO_TEXTO: Record<string, string> = {
  PENDIENTE: 'Esperando respuesta',
  AUTORIZADA: 'Autorizada',
  EXCEPCION: 'Autorizada por excepción',
  SIN_RESPUESTA: 'Sin respuesta',
  RECHAZADA: 'Rechazada',
  DENEGADA: 'Denegada',
  INGRESADA: 'Ingresó',
  CANCELADA: 'Cancelada',
};
const NOTIF_TEXTO: Record<string, string> = {
  GENERADA: 'Generada',
  ENVIADA: 'Enviada',
  ENTREGADA: 'Entregada',
  FALLIDA: 'Falló el envío',
  RESPONDIDA: 'Respondida',
};

interface FormLlamada {
  contacto: 'PRINCIPAL' | 'SEGUNDO';
  resultado: 'AUTORIZO' | 'RECHAZO' | 'NO_CONTESTO' | 'NUMERO_INVALIDO';
  observacion: string;
}

@Component({
  selector: 'app-solicitudes-acceso',
  standalone: true,
  imports: [
    UnidadPipe,CommonModule, FormsModule, IonicModule],
  template: `
    <h2>Autorización de ingreso</h2>

    <div class="instrucciones" *ngIf="cfg?.instrucciones_guardia">
      <strong>{{ 'Instrucciones del condominio:' | unidad }}</strong> {{ cfg?.instrucciones_guardia }}
    </div>

    <!-- 1. NUEVA VISITA -->
    <form class="panel" (ngSubmit)="solicitar()">
      <h3>1. Registrar visita y solicitar autorización</h3>
      <div class="fila">
        <label>{{ 'Vivienda de destino' | unidad }}
          <select [(ngModel)]="form.id_casa" name="casa" required>
            <option [ngValue]="null">Selecciona…</option>
            <option *ngFor="let c of casas" [ngValue]="c.id">{{ c.direccion }}</option>
          </select></label>
        <label>Tipo
          <select [(ngModel)]="form.tipo_visita" name="tipo">
            <option value="visita">Visita</option>
            <option value="delivery">{{ 'Delivery' | unidad }}</option>
            <option value="trabajador">Trabajador</option>
          </select></label>
        <label>Nombre del visitante
          <input [(ngModel)]="form.nombre_visita" name="nom" maxlength="100" /></label>
        <label>RUT (opcional)
          <input [(ngModel)]="form.rut" name="rut" placeholder="12345678-5" /></label>
        <label>Patente (opcional)
          <input [(ngModel)]="form.patente" name="pat" maxlength="10" /></label>
        <label>Código QR de autorización anticipada (opcional)
          <input [(ngModel)]="form.codigo_qr" name="qr" /></label>
      </div>
      <ng-container *ngIf="cfg?.emergencia_habilitada">
        <label class="check"><input type="checkbox" [(ngModel)]="form.es_emergencia" name="emer" /> Es una emergencia</label>
        <label *ngIf="form.es_emergencia">Motivo de la emergencia (mín. 10 caracteres)
          <textarea rows="2" [(ngModel)]="form.motivo_emergencia" name="memer" maxlength="500"></textarea></label>
        <div class="instrucciones" *ngIf="form.es_emergencia && cfg?.emergencia_instrucciones">
          <strong>Protocolo de emergencia:</strong> {{ cfg?.emergencia_instrucciones }}
          <div *ngFor="let c of cfg?.emergencia_contactos">
            {{ c.nombre }}: <a [href]="'tel:' + c.telefono">{{ c.telefono }}</a>
          </div>
        </div>
      </ng-container>
      <ion-button type="submit" [disabled]="enviando || !form.id_casa">Solicitar autorización</ion-button>
    </form>

    <!-- 2 y 3. SOLICITUDES EN CURSO -->
    <h3>2. Solicitudes en curso</h3>
    <p class="muted" *ngIf="!lista.length">No hay solicitudes en curso.</p>

    <div class="tarjeta" *ngFor="let s of lista; trackBy: porId" [ngClass]="'est-' + s.estado">
      <div class="cabecera">
        <strong>{{ s.visitante.nombre || 'Visita sin nombre' }}</strong>
        <span class="chip">{{ textoEstado(s.estado) }}</span>
        <span class="chip emer" *ngIf="s.es_emergencia">EMERGENCIA</span>
      </div>
      <div class="muted">
        {{ s.visitante.tipo_visita | unidad }}
        <span *ngIf="s.visitante.rut"> · RUT {{ s.visitante.rut }}</span>
        <span *ngIf="s.visitante.patente"> · {{ s.visitante.patente }}</span>
      </div>
      <div>{{ 'Vivienda:' | unidad }} <strong>{{ s.vivienda.descripcion }}</strong></div>
      <div *ngIf="s.responsable_principal">
        Responsable principal: {{ s.responsable_principal.nombre }} ·
        <a [href]="'tel:' + s.responsable_principal.telefono">{{ s.responsable_principal.telefono }}</a>
      </div>
      <div *ngIf="!s.responsable_principal" class="aviso">{{ 'Esta vivienda no tiene responsable con teléfono válido.' | unidad }}</div>
      <div *ngIf="s.segundo_responsable">
        Segundo responsable: {{ s.segundo_responsable.nombre }} ·
        <a [href]="'tel:' + s.segundo_responsable.telefono">{{ s.segundo_responsable.telefono }}</a>
      </div>
      <div>
        Notificación:
        <span *ngIf="!s.estado_notificacion.length">sin envíos</span>
        <span *ngFor="let n of s.estado_notificacion" class="chip" [class.mal]="n.estado === 'FALLIDA'">
          {{ n.destinatario === 'PRINCIPAL' ? 'Principal' : 'Segundo' }}: {{ textoNotif(n.estado) }}
        </span>
      </div>
      <div>
        Autorización: {{ textoEstado(s.estado_autorizacion.estado) }}
        <span *ngIf="s.estado_autorizacion.autorizado_por"> · {{ s.estado_autorizacion.autorizado_por }}</span>
      </div>
      <div class="muted">
        Tiempo desde la solicitud: {{ minutos(s.tiempo_transcurrido_seg) }}
        <span *ngIf="s.segundos_restantes_paso !== null"> · próximo paso en {{ max0(s.segundos_restantes_paso) }} s</span>
      </div>

      <div class="proxima" [class.ok]="s.proxima_accion.codigo === 'CONFIRMAR_INGRESO'"
           [class.stop]="s.proxima_accion.codigo === 'NO_PERMITIR' || s.proxima_accion.codigo === 'ESPERAR_ADMIN'">
        <strong>Próxima acción:</strong> {{ s.proxima_accion.texto }}
      </div>
      <div class="instrucciones" *ngIf="s.protocolo_emergencia && s.es_emergencia">
        {{ s.protocolo_emergencia.instrucciones }}
      </div>

      <!-- llamada -->
      <div class="llamada" *ngIf="s.acciones_permitidas.includes('REGISTRAR_LLAMADA')">
        <strong>Registrar llamada</strong>
        <div class="fila">
          <select [(ngModel)]="llamada(s.id).contacto" [name]="'c' + s.id">
            <option value="PRINCIPAL">Responsable principal</option>
            <option value="SEGUNDO" *ngIf="s.segundo_responsable">Segundo responsable</option>
          </select>
          <select [(ngModel)]="llamada(s.id).resultado" [name]="'r' + s.id">
            <option value="AUTORIZO">Autorizó el ingreso</option>
            <option value="RECHAZO">Rechazó el ingreso</option>
            <option value="NO_CONTESTO">No contestó</option>
            <option value="NUMERO_INVALIDO">Número inválido</option>
          </select>
          <input [(ngModel)]="llamada(s.id).observacion" [name]="'o' + s.id" placeholder="Observación (opcional)" maxlength="300" />
          <ion-button size="small" (click)="registrarLlamada(s)">Guardar resultado</ion-button>
        </div>
      </div>

      <div class="acciones">
        <ion-button size="small" fill="outline" *ngIf="s.acciones_permitidas.includes('REENVIAR_WHATSAPP')" (click)="reenviar(s)">Reenviar WhatsApp</ion-button>
        <ion-button size="small" color="warning" *ngIf="s.acciones_permitidas.includes('APLICAR_EXCEPCION')" (click)="excepcion(s)">Aplicar excepción</ion-button>
        <ion-button size="small" color="success" *ngIf="s.acciones_permitidas.includes('CONFIRMAR_INGRESO')" (click)="confirmar(s)">Registrar ingreso</ion-button>
        <ion-button size="small" color="danger" fill="outline" *ngIf="s.acciones_permitidas.includes('DENEGAR')" (click)="pedirDenegar(s)">Denegar</ion-button>
        <ion-button size="small" fill="clear" *ngIf="s.acciones_permitidas.includes('CANCELAR')" (click)="pedirCancelar(s)">Cancelar</ion-button>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .muted { color: #6b7280; font-size: 0.9rem; }
    .panel, .tarjeta { border: 1px solid #e5e7eb; border-radius: 12px; padding: 12px 14px; margin: 12px 0; }
    .fila { display: flex; flex-wrap: wrap; gap: 12px; align-items: end; margin: 8px 0; }
    label { display: flex; flex-direction: column; gap: 4px; font-size: 0.9rem; }
    label.check { flex-direction: row; align-items: center; gap: 8px; }
    input, select, textarea { padding: 8px; border: 1px solid #cbd5e1; border-radius: 8px; font: inherit; max-width: 100%; }
    input[type='checkbox'] { width: auto; }
    .cabecera { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 4px; }
    .chip { background: #eef2ff; border-radius: 999px; padding: 2px 10px; font-size: 0.8rem; margin-right: 6px; }
    .chip.mal, .chip.emer { background: #fee2e2; color: #991b1b; }
    .instrucciones { background: #eff6ff; border-radius: 10px; padding: 8px 10px; margin: 8px 0; }
    .aviso { background: #fff7ed; border-radius: 8px; padding: 6px 10px; margin: 6px 0; }
    .proxima { background: #f1f5f9; border-radius: 10px; padding: 8px 10px; margin: 10px 0; }
    .proxima.ok { background: #dcfce7; }
    .proxima.stop { background: #fee2e2; }
    .llamada { border-top: 1px dashed #cbd5e1; padding-top: 8px; margin-top: 8px; }
    .acciones { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .est-AUTORIZADA, .est-EXCEPCION { border-color: #86efac; }
    .est-SIN_RESPUESTA, .est-RECHAZADA, .est-DENEGADA { border-color: #fca5a5; }
  `],
})
export class SolicitudesAccesoComponent implements OnInit, OnDestroy {
  cfg: ConfigAccesoGuardia | null = null;
  casas: Casa[] = [];
  lista: VistaGuardia[] = [];
  enviando = false;
  private temporizador: ReturnType<typeof setInterval> | null = null;
  private llamadas = new Map<number, FormLlamada>();

  form: {
    id_casa: number | null;
    tipo_visita: TipoVisita;
    nombre_visita: string;
    rut: string;
    patente: string;
    codigo_qr: string;
    es_emergencia: boolean;
    motivo_emergencia: string;
  } = this.formVacio();

  constructor(
    private acceso: AccesoService,
    private casasSrv: CasasService,
    private toast: ToastController,
    private alert: AlertController,
  ) {}

  ngOnInit() {
    this.acceso.configGuardia().subscribe({ next: (c) => (this.cfg = c), error: () => (this.cfg = null) });
    this.casasSrv.findAll().subscribe((c) => (this.casas = c));
    this.refrescar();
    // El tiempo restante y los vencimientos se calculan en el servidor: solo se consulta.
    this.temporizador = setInterval(() => this.refrescar(), 5000);
  }
  ngOnDestroy() {
    if (this.temporizador) clearInterval(this.temporizador);
  }

  private formVacio() {
    return {
      id_casa: null as number | null,
      tipo_visita: 'visita' as TipoVisita,
      nombre_visita: '',
      rut: '',
      patente: '',
      codigo_qr: '',
      es_emergencia: false,
      motivo_emergencia: '',
    };
  }

  porId = (_: number, s: VistaGuardia) => s.id;
  textoEstado = (e: string) => ESTADO_TEXTO[e] ?? e;
  textoNotif = (e: string) => NOTIF_TEXTO[e] ?? e;
  max0 = (n: number) => Math.max(n, 0);
  minutos(seg: number) {
    const m = Math.floor(seg / 60);
    return m > 0 ? `${m} min ${seg % 60} s` : `${seg} s`;
  }
  llamada(id: number): FormLlamada {
    let f = this.llamadas.get(id);
    if (!f) {
      f = { contacto: 'PRINCIPAL', resultado: 'NO_CONTESTO', observacion: '' };
      this.llamadas.set(id, f);
    }
    return f;
  }

  private async aviso(msg: string, color: 'success' | 'danger' | 'warning' = 'success') {
    const t = await this.toast.create({ message: msg, duration: 3500, color, position: 'top' });
    await t.present();
  }
  private errorDe(e: any): string {
    return mensajeError(e, 'No se pudo completar la acción.');
  }

  refrescar() {
    this.acceso.activas().subscribe({ next: (l) => (this.lista = l), error: () => undefined });
  }

  solicitar() {
    if (!this.form.id_casa) return;
    const f = this.form;
    if (f.es_emergencia && (f.motivo_emergencia ?? '').trim().length < 10) {
      this.aviso('Describe el motivo de la emergencia (mínimo 10 caracteres).', 'warning');
      return;
    }
    const dto: CrearSolicitud = {
      id_casa: f.id_casa!,
      tipo_visita: f.tipo_visita,
      nombre_visita: f.nombre_visita.trim() || undefined,
      rut: f.rut.trim() ? normalizarRut(f.rut) : undefined,
      patente: f.patente.trim() || undefined,
      codigo_qr: f.codigo_qr.trim() || undefined,
      es_emergencia: f.es_emergencia || undefined,
      motivo_emergencia: f.es_emergencia ? f.motivo_emergencia.trim() : undefined,
    };
    this.enviando = true;
    this.acceso.crear(dto).subscribe({
      next: (v) => {
        this.enviando = false;
        this.form = this.formVacio();
        this.aviso(v.proxima_accion.texto, v.estado === 'DENEGADA' ? 'warning' : 'success');
        this.refrescar();
      },
      error: (e) => {
        this.enviando = false;
        this.aviso(this.errorDe(e), 'danger');
      },
    });
  }

  private tras<T>(ok: string) {
    return {
      next: () => {
        this.aviso(ok);
        this.refrescar();
      },
      error: (e: any) => {
        this.aviso(this.errorDe(e), 'danger');
        this.refrescar();
      },
    };
  }

  registrarLlamada(s: VistaGuardia) {
    const f = this.llamada(s.id);
    this.acceso
      .registrarLlamada(s.id, { contacto: f.contacto, resultado: f.resultado, observacion: f.observacion.trim() || undefined })
      .subscribe(this.tras('Resultado de la llamada registrado.'));
    this.llamadas.delete(s.id);
  }
  reenviar(s: VistaGuardia) {
    this.acceso.reenviarWhatsapp(s.id).subscribe({
      next: (r) => {
        this.aviso(r.ok ? 'WhatsApp reenviado.' : 'No se pudo enviar el WhatsApp. Continúa con la llamada.', r.ok ? 'success' : 'warning');
        this.refrescar();
      },
      error: (e) => this.aviso(this.errorDe(e), 'danger'),
    });
  }
  pedirDenegar(s: VistaGuardia) {
    this.pedirMotivo('Denegar ingreso', (m) => this.denegar(s, m));
  }
  pedirCancelar(s: VistaGuardia) {
    this.pedirMotivo('Cancelar solicitud', (m) => this.cancelar(s, m));
  }
  denegar(s: VistaGuardia, motivo: string) {
    this.acceso.denegar(s.id, motivo).subscribe(this.tras('Ingreso denegado y registrado.'));
  }
  cancelar(s: VistaGuardia, motivo: string) {
    this.acceso.cancelar(s.id, motivo).subscribe(this.tras('Solicitud cancelada.'));
  }
  excepcion(s: VistaGuardia) {
    this.pedirMotivo('Aplicar excepción', (m) =>
      this.acceso.excepcion(s.id, m).subscribe(this.tras('Excepción registrada a tu nombre.')),
      'Quedará registrada con tu nombre, fecha y motivo, y se avisará al administrador.',
    );
  }
  confirmar(s: VistaGuardia) {
    this.acceso.confirmarIngreso(s.id).subscribe(this.tras('Ingreso registrado.'));
  }

  async pedirMotivo(titulo: string, accion: (motivo: string) => void, mensaje = 'Indica el motivo (mínimo 10 caracteres).') {
    const a = await this.alert.create({
      header: titulo,
      message: mensaje,
      inputs: [{ name: 'motivo', type: 'textarea', placeholder: 'Motivo' }],
      buttons: [
        { text: 'Volver', role: 'cancel' },
        {
          text: 'Confirmar',
          handler: (v) => {
            const m = (v?.motivo ?? '').trim();
            if (m.length < 10) {
              this.aviso('El motivo debe tener al menos 10 caracteres.', 'warning');
              return false;
            }
            accion(m);
            return true;
          },
        },
      ],
    });
    await a.present();
  }
}
