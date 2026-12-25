import { mensajeError } from 'src/app/shared/utils/errores';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AlertController, IonicModule, ToastController } from '@ionic/angular';
import {
  AccesoService,
  CambioConfig,
  DirectorioCasa,
  PersonaContacto,
  ConfigAcceso,
  ContactoEmergencia,
  SolicitudDetalle,
} from 'src/app/core/services/acceso/acceso.service';
import { CasasService, Casa } from 'src/app/core/services/casas/casas.service';
import { GuardiasService, Guardia } from 'src/app/core/services/guardia/guardia.service';
import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';

type Pestana = 'procedimiento' | 'contactos' | 'guardias' | 'cambios';

const ETIQUETAS_CAMPO: Record<string, string> = {
  usar_whatsapp: 'Usar WhatsApp',
  usar_llamada: 'Usar llamada telefónica',
  espera_whatsapp_seg: 'Espera WhatsApp (s)',
  espera_llamada_seg: 'Espera llamada (s)',
  usa_segundo_responsable: 'Segundo responsable',
  accion_sin_respuesta: 'Si nadie responde',
  tratamiento_rechazo: 'Visita rechazada',
  exigir_autorizacion_previa: 'Exigir autorización previa',
  tipos_exigidos: 'Tipos de visita exigidos',
  emergencia_habilitada: 'Emergencias habilitadas',
  emergencia_ingreso_inmediato: 'Ingreso inmediato en emergencia',
  emergencia_instrucciones: 'Instrucciones de emergencia',
  emergencia_contactos: 'Contactos de emergencia',
  instrucciones_guardia: 'Instrucciones al guardia',
};

@Component({
  selector: 'app-acceso-autorizaciones',
  standalone: true,
  imports: [
    UnidadPipe,CommonModule, FormsModule, IonicModule],
  template: `
    <header class="rv-head">
      <h3>Protocolos de acceso</h3>
      <p>
        {{ 'Define qué debe hacer el guardia cuando el responsable de una vivienda no responde. El guardia ve estas reglas en su sesión, en la sección «Protocolos».' | unidad }}
      </p>
    </header>

    <div class="alertas" *ngIf="alertas.length">
      <strong>Requieren tu atención ({{ alertas.length }})</strong>
      <div *ngFor="let a of alertas" class="alerta-fila">
        #{{ a.id }} · {{ a.nombre_visita || 'Visita' }} → {{ a.lugar_destino }} · {{ a.estado }}
        <button type="button" class="btn-accion" (click)="abrirDetalle(a.id)">Ver</button>
      </div>
    </div>

    <ion-segment [(ngModel)]="pestana" (ionChange)="cambiarPestana()" scrollable="true">
      <ion-segment-button value="procedimiento"><ion-label>Protocolo</ion-label></ion-segment-button>
      <ion-segment-button value="contactos"><ion-label>{{ 'Contactos por casa' | unidad }}</ion-label></ion-segment-button>
      <ion-segment-button value="guardias"><ion-label>Permisos guardias</ion-label></ion-segment-button>
      <ion-segment-button value="cambios"><ion-label>Historial de cambios</ion-label></ion-segment-button>
    </ion-segment>

    <!-- PROCEDIMIENTO -->
    <form *ngIf="pestana === 'procedimiento' && cfg" class="bloque" (ngSubmit)="guardarConfig()">
      <h3>Contacto con el responsable</h3>
      <ion-item><ion-toggle [(ngModel)]="cfg.usar_whatsapp" name="wa">Notificar por WhatsApp</ion-toggle></ion-item>
      <ion-item><ion-toggle [(ngModel)]="cfg.usar_llamada" name="ll">Llamada telefónica del guardia</ion-toggle></ion-item>
      <div class="fila">
        <label>Espera tras WhatsApp (segundos)
          <input type="number" min="15" max="3600" [(ngModel)]="cfg.espera_whatsapp_seg" name="ew" /></label>
        <label>Espera tras llamada (segundos)
          <input type="number" min="15" max="3600" [(ngModel)]="cfg.espera_llamada_seg" name="el" /></label>
      </div>
      <ion-item><ion-toggle [(ngModel)]="cfg.usa_segundo_responsable" name="seg">
        Usar segundo responsable si el principal no responde</ion-toggle></ion-item>

      <h3>Si nadie responde</h3>
      <p class="muted">La falta de respuesta nunca equivale a autorización.</p>
      <select [(ngModel)]="cfg.accion_sin_respuesta" name="asr">
        <option value="DENEGAR">Denegar el ingreso automáticamente</option>
        <option value="ESCALAR_ADMIN">Escalar al administrador (decide solo él)</option>
        <option value="EXCEPCION_GUARDIA">Permitir excepción a guardias autorizados (con motivo)</option>
      </select>

      <h3>Visitas rechazadas</h3>
      <select [(ngModel)]="cfg.tratamiento_rechazo" name="tr">
        <option value="DENEGAR">Denegar el ingreso</option>
        <option value="DENEGAR_NOTIFICAR_ADMIN">Denegar y avisar al administrador</option>
      </select>

      <h3>Autorización previa obligatoria</h3>
      <ion-item><ion-toggle [(ngModel)]="cfg.exigir_autorizacion_previa" name="exi">
        El guardia debe usar el flujo de autorización (no registrar directo)</ion-toggle></ion-item>
      <div class="fila" *ngIf="cfg.exigir_autorizacion_previa">
        <label *ngFor="let t of ['visita','delivery','trabajador']">
          <input type="checkbox" [checked]="cfg.tipos_exigidos.includes(t)" (change)="alternarTipo(t)" [name]="'t'+t" /> {{ t | unidad }}
        </label>
      </div>

      <h3>Emergencias</h3>
      <ion-item><ion-toggle [(ngModel)]="cfg.emergencia_habilitada" name="eh">Habilitar protocolo de emergencia</ion-toggle></ion-item>
      <ng-container *ngIf="cfg.emergencia_habilitada">
        <ion-item><ion-toggle [(ngModel)]="cfg.emergencia_ingreso_inmediato" name="ei">
          Permitir ingreso inmediato (queda registrado con motivo y avisa al administrador)</ion-toggle></ion-item>
        <label>Instrucciones de emergencia para el guardia
          <textarea rows="3" maxlength="2000" [(ngModel)]="cfg.emergencia_instrucciones" name="einst"></textarea></label>
        <div *ngFor="let c of cfg.emergencia_contactos; let i = index" class="fila">
          <input [(ngModel)]="c.nombre" [name]="'cen'+i" placeholder="Nombre" />
          <input [(ngModel)]="c.telefono" [name]="'cet'+i" placeholder="+56912345678" />
          <button type="button" class="btn-accion peligro" (click)="quitarContactoEmergencia(i)">Quitar</button>
        </div>
        <ion-button size="small" fill="outline" color="medium" type="button" (click)="agregarContactoEmergencia()"
          [disabled]="cfg.emergencia_contactos.length >= 10">Agregar contacto de emergencia</ion-button>
      </ng-container>

      <h3>Instrucciones visibles para el guardia</h3>
      <textarea rows="3" maxlength="2000" [(ngModel)]="cfg.instrucciones_guardia" name="ig"
        placeholder="Ej.: Pedir cédula de identidad a toda visita."></textarea>

      <h3>Motivo del cambio (queda en la auditoría)</h3>
      <input [(ngModel)]="motivoCambio" name="mc" minlength="5" maxlength="300" placeholder="Ej.: Ajuste aprobado por el comité" />
      <p class="muted">Versión actual de las reglas: {{ cfg.version }}</p>
      <div class="rv-acciones">
        <ion-button type="submit" [disabled]="guardando || motivoCambio.trim().length < 5">
          <svg slot="start" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>
          Guardar reglas
        </ion-button>
      </div>
    </form>

    <!-- CONTACTOS POR CASA -->
    <div *ngIf="pestana === 'contactos'" class="bloque">
      <label>{{ 'Casa' | unidad }}
        <select [(ngModel)]="casaSel" (ngModelChange)="cargarContactos()" name="casa">
          <option [ngValue]="null">{{ 'Selecciona una casa…' | unidad }}</option>
          <option *ngFor="let c of casas" [ngValue]="c.id">{{ c.direccion }}</option>
        </select>
      </label>

      <ng-container *ngIf="casaSel && directorio">
        <p class="aviso" *ngIf="hayAutomatico()">
          {{ 'Esta casa no tiene un responsable elegido: el sistema usa provisoriamente a' | unidad }}
          <strong>{{ nombreAutomatico() }}</strong>. Elige a quien corresponda con «Hacer principal».
        </p>
        <p class="aviso" *ngIf="!directorio.personas.length">
          {{ 'Esta casa aún no tiene residentes ni familiares registrados.' | unidad }}
        </p>

        <div *ngFor="let p of directorio.personas" class="tarjeta persona" [class.resp]="p.rol_responsable">
          <div class="persona-datos">
            <div>
              <strong>{{ p.nombre }}</strong>
              <span class="chip principal" *ngIf="p.rol_responsable === 'PRINCIPAL'">
                Responsable principal{{ p.automatico ? ' (automático)' : '' }}</span>
              <span class="chip segundo" *ngIf="p.rol_responsable === 'SEGUNDO'">Segundo responsable</span>
            </div>
            <div class="muted">{{ p.relacion }}</div>
            <div>
              <a *ngIf="p.telefono" [href]="'tel:' + p.telefono">📞 {{ p.telefono }}</a>
              <span *ngIf="!p.telefono" class="muted">Sin teléfono registrado</span>
            </div>
            <div *ngIf="p.email" class="muted">✉ {{ p.email }}</div>
          </div>
          <div class="persona-acciones" *ngIf="p.telefono">
            <button type="button" class="btn-accion" *ngIf="p.rol_responsable !== 'PRINCIPAL' || p.automatico" (click)="designar(p, 'PRINCIPAL')">
              {{ p.automatico ? 'Confirmar como principal' : 'Hacer principal' }}</button>
            <button type="button" class="btn-accion" *ngIf="p.rol_responsable !== 'SEGUNDO'" (click)="designar(p, 'SEGUNDO')">
              Hacer segundo</button>
            <button type="button" class="btn-accion peligro" *ngIf="p.id_contacto" (click)="quitarDesignacion(p)">
              Quitar rol</button>
          </div>
        </div>

        <details class="otro">
          <summary>Agregar a alguien que no está en la lista</summary>
          <div class="fila">
            <select [(ngModel)]="nuevoContacto.rol" name="rolc">
              <option value="PRINCIPAL">Responsable principal</option>
              <option value="SEGUNDO">Segundo responsable</option>
            </select>
            <input [(ngModel)]="nuevoContacto.nombre" name="nc" placeholder="Nombre" maxlength="100" />
            <input [(ngModel)]="nuevoContacto.telefono" name="tc" placeholder="+56912345678" />
            <ion-button size="small" (click)="guardarContacto()"
              [disabled]="!nuevoContacto.nombre.trim() || !nuevoContacto.telefono.trim()">Guardar</ion-button>
          </div>
        </details>
        <p class="muted">{{ 'Cada casa tiene un responsable principal y un segundo; al designar uno nuevo reemplaza al anterior.' | unidad }}</p>
      </ng-container>
    </div>

    <!-- PERMISOS DE GUARDIAS -->
    <div *ngIf="pestana === 'guardias'" class="bloque">
      <p class="muted">Solo los guardias con este permiso pueden aplicar excepciones (y únicamente si el procedimiento las permite).</p>
      <div *ngFor="let g of guardias" class="tarjeta">
        <ion-toggle [checked]="!!g.puede_autorizar_excepciones" (ionChange)="permisoGuardia(g, $event)">
          {{ g.nombre }}
        </ion-toggle>
      </div>
    </div>

    <!-- CAMBIOS DE REGLAS -->
    <div *ngIf="pestana === 'cambios'" class="bloque">
      <div *ngFor="let c of cambios" class="tarjeta">
        <strong>{{ c.fecha | date: 'dd/MM/yy HH:mm' }}</strong> · {{ c.usuario || 'Usuario' }} · versión {{ c.detalle.version_nueva }}
        <div class="muted">Motivo: {{ c.detalle.motivo }}</div>
        <ul>
          <li *ngFor="let k of clavesCambio(c)">
            {{ etiqueta(k) }}: {{ valor(c.detalle.cambios[k].antes) }} → <strong>{{ valor(c.detalle.cambios[k].despues) }}</strong>
          </li>
        </ul>
      </div>
      <p *ngIf="!cambios.length" class="muted">Aún no hay cambios de reglas registrados.</p>
    </div>

    <!-- DETALLE -->
    <div *ngIf="detalle" class="bloque detalle">
      <h3>Solicitud #{{ detalle.id }} · {{ detalle.estado }}</h3>
      <p>{{ detalle.nombre_visita || 'Visita' }} → {{ detalle.lugar_destino }}</p>
      <p class="muted" *ngIf="detalle.decision_motivo">Decisión: {{ detalle.decision_motivo }}
        <span *ngIf="detalle.autorizado_por_texto"> · {{ detalle.autorizado_por_texto }}</span></p>
      <div *ngIf="detalle.estado === 'PENDIENTE' || detalle.estado === 'SIN_RESPUESTA'" class="fila">
        <button type="button" class="btn-accion ok" (click)="decidir('AUTORIZAR')">Autorizar</button>
        <button type="button" class="btn-accion peligro" (click)="decidir('DENEGAR')">Denegar</button>
      </div>
      <h4>Notificaciones</h4>
      <div *ngFor="let n of detalle.notificaciones" class="muted">
        {{ n.destinatario }} · {{ n.nombre_destinatario }} · {{ n.telefono }} · {{ n.estado }}
        <span *ngIf="n.error">({{ n.error }})</span>
      </div>
      <h4>Cronología</h4>
      <ol class="cronologia">
        <li *ngFor="let e of detalle.eventos">
          <span class="muted">{{ e.fecha | date: 'dd/MM HH:mm:ss' }}</span>
          <strong> {{ e.tipo }}</strong> · {{ e.actor_tipo }}<span *ngIf="e.actor_nombre"> ({{ e.actor_nombre }})</span>
          <span *ngIf="e.motivo"> — {{ e.motivo }}</span>
        </li>
      </ol>
      <ion-button size="small" fill="outline" color="medium" (click)="detalle = null">Cerrar</ion-button>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .muted { color: var(--sentri-muted); font-size: 0.9rem; }
    .bloque { margin-top: 16px; }
    .fila { display: flex; flex-wrap: wrap; gap: 12px; align-items: end; margin: 8px 0; }
    label { display: flex; flex-direction: column; gap: 6px; font-size: 13.5px; font-weight: 600; color: var(--sentri-text); }
    input, select, textarea { min-height: 44px; padding: 8px 12px; border: 1px solid var(--sentri-line-strong); border-radius: var(--r-control); background: var(--sentri-surface); color: var(--sentri-text); width: 100%; max-width: 420px; font: inherit; font-weight: 400; }
    input:focus, select:focus, textarea:focus { outline: 0; border-color: var(--sentri-blue); box-shadow: 0 0 0 3px rgba(36, 87, 245, 0.15); }
    input[type='checkbox'] { width: auto; }
    .tarjeta { border: 1px solid var(--sentri-line); border-radius: var(--r-control); background: var(--sentri-surface); padding: 12px 14px; margin: 8px 0; }
    .aviso { background: #fff4de; color: #8a4a06; border-radius: var(--r-control); padding: 10px 12px; margin: 10px 0; }
    .persona { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
    .persona.resp { border-color: var(--sentri-blue); background: var(--sentri-blue-50); }
    .persona-datos { display: flex; flex-direction: column; gap: 2px; }
    .persona-acciones { display: flex; flex-wrap: wrap; gap: 6px; }
    .chip { border-radius: 999px; padding: 2px 10px; font-size: 0.75rem; margin-left: 8px; }
    .chip.principal { background: var(--sentri-blue-50); color: var(--sentri-blue-600); }
    .chip.segundo { background: #ede9fe; color: #5b21b6; }
    .otro { margin-top: 14px; }
    .alertas { background: #fff4de; border: 1px solid #f3d29b; border-radius: var(--r-control); padding: 12px 14px; margin: 12px 0; }
    .alerta-fila { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-top: 6px; }
    .detalle { border: 1px solid var(--sentri-line-strong); border-radius: var(--r-card); padding: 16px; }
    .cronologia { padding-left: 18px; }
  `],
})
export class AccesoAutorizacionesComponent implements OnInit {
  pestana: Pestana = 'procedimiento';
  cfg: ConfigAcceso | null = null;
  motivoCambio = '';
  guardando = false;
  alertas: any[] = [];

  casas: Casa[] = [];
  casaSel: number | null = null;
  directorio: DirectorioCasa | null = null;
  nuevoContacto = { rol: 'PRINCIPAL' as 'PRINCIPAL' | 'SEGUNDO', nombre: '', telefono: '' };

  guardias: Guardia[] = [];
  cambios: CambioConfig[] = [];
  detalle: SolicitudDetalle | null = null;

  constructor(
    private acceso: AccesoService,
    private casasSrv: CasasService,
    private guardiasSrv: GuardiasService,
    private toast: ToastController,
    private alert: AlertController,
  ) {}

  ngOnInit() {
    this.cargarConfig();
    this.cargarAlertas();
  }

  private async aviso(msg: string, color: 'success' | 'danger' | 'warning' = 'success') {
    const t = await this.toast.create({ message: msg, duration: 3000, color, position: 'top' });
    await t.present();
  }
  private errorDe(e: any): string {
    return mensajeError(e, 'No se pudo completar la acción.');
  }

  cargarConfig() {
    this.acceso.getConfig().subscribe({
      next: (c) => (this.cfg = { ...c, tipos_exigidos: [...c.tipos_exigidos], emergencia_contactos: (c.emergencia_contactos ?? []).map((x) => ({ ...x })) }),
      error: (e) => this.aviso(this.errorDe(e), 'danger'),
    });
  }
  cargarAlertas() {
    this.acceso.alertas().subscribe({ next: (a) => (this.alertas = a), error: () => (this.alertas = []) });
  }

  cambiarPestana() {
    this.detalle = null;
    if (this.pestana === 'contactos' && !this.casas.length)
      this.casasSrv.findAll().subscribe((c) => (this.casas = c));
    if (this.pestana === 'guardias') this.guardiasSrv.findAll().subscribe((g) => (this.guardias = g.filter((x) => x.activo)));
    if (this.pestana === 'cambios') this.acceso.historialConfig().subscribe((c) => (this.cambios = c));
  }

  alternarTipo(t: string) {
    if (!this.cfg) return;
    const i = this.cfg.tipos_exigidos.indexOf(t);
    if (i >= 0) this.cfg.tipos_exigidos.splice(i, 1);
    else this.cfg.tipos_exigidos.push(t);
  }
  agregarContactoEmergencia() {
    this.cfg?.emergencia_contactos.push({ nombre: '', telefono: '' });
  }
  quitarContactoEmergencia(i: number) {
    this.cfg?.emergencia_contactos.splice(i, 1);
  }

  guardarConfig() {
    if (!this.cfg) return;
    const c = this.cfg;
    const tel = /^\+[1-9][0-9]{7,14}$/;
    const contactos: ContactoEmergencia[] = c.emergencia_contactos.map((x) => ({ nombre: x.nombre.trim(), telefono: x.telefono.replace(/[\s-]/g, '') }));
    if (contactos.some((x) => !x.nombre || !tel.test(x.telefono))) {
      this.aviso('Revisa los contactos de emergencia: nombre y teléfono internacional (+56912345678).', 'warning');
      return;
    }
    if (!c.usar_whatsapp && !c.usar_llamada) {
      this.aviso('Activa al menos un método de contacto; de lo contrario toda visita quedará sin respuesta.', 'warning');
      return;
    }
    this.guardando = true;
    this.acceso
      .updateConfig({
        usar_whatsapp: c.usar_whatsapp,
        usar_llamada: c.usar_llamada,
        espera_whatsapp_seg: Number(c.espera_whatsapp_seg),
        espera_llamada_seg: Number(c.espera_llamada_seg),
        usa_segundo_responsable: c.usa_segundo_responsable,
        accion_sin_respuesta: c.accion_sin_respuesta,
        tratamiento_rechazo: c.tratamiento_rechazo,
        exigir_autorizacion_previa: c.exigir_autorizacion_previa,
        tipos_exigidos: c.tipos_exigidos,
        emergencia_habilitada: c.emergencia_habilitada,
        emergencia_ingreso_inmediato: c.emergencia_ingreso_inmediato,
        emergencia_instrucciones: c.emergencia_instrucciones ?? '',
        emergencia_contactos: contactos,
        instrucciones_guardia: c.instrucciones_guardia ?? '',
        motivo_cambio: this.motivoCambio.trim(),
      })
      .subscribe({
        next: () => {
          this.guardando = false;
          this.motivoCambio = '';
          this.aviso('Reglas guardadas y auditadas.');
          this.cargarConfig();
        },
        error: (e) => {
          this.guardando = false;
          this.aviso(this.errorDe(e), 'danger');
        },
      });
  }

  cargarContactos() {
    this.directorio = null;
    if (!this.casaSel) return;
    this.acceso.directorioCasa(this.casaSel).subscribe({
      next: (d) => (this.directorio = d),
      error: (e) => this.aviso(this.errorDe(e), 'danger'),
    });
  }
  hayAutomatico() {
    return !!this.directorio?.personas.some((p) => p.automatico);
  }
  nombreAutomatico() {
    return this.directorio?.personas.find((p) => p.automatico)?.nombre ?? '';
  }
  designar(p: PersonaContacto, rol: 'PRINCIPAL' | 'SEGUNDO') {
    if (!this.casaSel || !p.telefono) return;
    this.acceso
      .guardarContacto({
        id_casa: this.casaSel,
        rol,
        nombre: p.nombre,
        telefono: p.telefono,
        ...(p.id_residente ? { id_residente: p.id_residente } : {}),
      })
      .subscribe({
        next: () => {
          this.aviso(`${p.nombre} ahora es ${rol === 'PRINCIPAL' ? 'responsable principal' : 'segundo responsable'}.`);
          this.cargarContactos();
        },
        error: (e) => this.aviso(this.errorDe(e), 'danger'),
      });
  }
  quitarDesignacion(p: PersonaContacto) {
    if (!p.id_contacto) return;
    this.acceso.quitarContacto(p.id_contacto).subscribe({
      next: () => {
        this.aviso(`${p.nombre} ya no es responsable de la casa.`);
        this.cargarContactos();
      },
      error: (e) => this.aviso(this.errorDe(e), 'danger'),
    });
  }
  guardarContacto() {
    if (!this.casaSel) return;
    this.acceso
      .guardarContacto({ id_casa: this.casaSel, ...this.nuevoContacto, nombre: this.nuevoContacto.nombre.trim() })
      .subscribe({
        next: () => {
          this.nuevoContacto.nombre = '';
          this.nuevoContacto.telefono = '';
          this.aviso('Contacto guardado.');
          this.cargarContactos();
        },
        error: (e) => this.aviso(this.errorDe(e), 'danger'),
      });
  }

  abrirDetalle(id: number) {
    this.acceso.detalle(id).subscribe({
      next: (d) => (this.detalle = d),
      error: (e) => this.aviso(this.errorDe(e), 'danger'),
    });
  }

  async decidir(decision: 'AUTORIZAR' | 'DENEGAR') {
    if (!this.detalle) return;
    const id = this.detalle.id;
    const a = await this.alert.create({
      header: decision === 'AUTORIZAR' ? 'Autorizar ingreso' : 'Denegar ingreso',
      message: 'Indica el motivo (mínimo 10 caracteres). Quedará registrado con tu nombre.',
      inputs: [{ name: 'motivo', type: 'textarea', placeholder: 'Motivo' }],
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Confirmar',
          handler: (v) => {
            const motivo = (v?.motivo ?? '').trim();
            if (motivo.length < 10) {
              this.aviso('El motivo debe tener al menos 10 caracteres.', 'warning');
              return false;
            }
            this.acceso.decidir(id, decision, motivo).subscribe({
              next: (d) => {
                this.detalle = d;
                this.aviso('Decisión registrada.');
                this.cargarAlertas();
              },
              error: (e) => this.aviso(this.errorDe(e), 'danger'),
            });
            return true;
          },
        },
      ],
    });
    await a.present();
  }

  permisoGuardia(g: Guardia, ev: any) {
    const valor = !!ev?.detail?.checked;
    if (valor === !!g.puede_autorizar_excepciones) return;
    this.guardiasSrv.update(g.id, { puede_autorizar_excepciones: valor }).subscribe({
      next: () => {
        g.puede_autorizar_excepciones = valor;
        this.aviso('Permiso actualizado.');
      },
      error: (e) => this.aviso(this.errorDe(e), 'danger'),
    });
  }

  clavesCambio(c: CambioConfig) {
    return Object.keys(c.detalle?.cambios ?? {});
  }
  etiqueta(k: string) {
    return ETIQUETAS_CAMPO[k] ?? k;
  }
  valor(v: unknown): string {
    if (v === true) return 'Sí';
    if (v === false) return 'No';
    if (v === null || v === undefined || v === '') return '—';
    return typeof v === 'object' ? JSON.stringify(v) : String(v);
  }
}
