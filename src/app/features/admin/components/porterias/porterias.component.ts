import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';
import { mensajeError } from 'src/app/shared/utils/errores';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { Guardia, GuardiasService } from 'src/app/core/services/guardia/guardia.service';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import {
  AnalisisPorteria,
  AnalisisPorterias,
  Porteria,
  TerrenoService,
} from 'src/app/core/services/terreno/terreno.service';

@Component({
  selector: 'app-porterias',
  standalone: true,
  imports: [UnidadPipe, CommonModule, FormsModule, IonicModule],
  styles: [`
    .nota { font-size: 12.5px; color: var(--sentri-muted); margin: 6px 2px 0; }
    .opcional { font-size: 11px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--sentri-muted); }
    .lista { display: flex; flex-direction: column; gap: 8px; }
    .fila-p { border: 1px solid var(--sentri-line); border-radius: 12px; background: var(--sentri-surface); padding: 6px 8px 6px 14px; transition: border-color .15s, box-shadow .15s; }
    .fila-p:hover, .fila-p.abierta { border-color: var(--sentri-line-strong); box-shadow: 0 1px 6px rgba(15, 26, 51, .06); }
    .fila-p.inactiva .fp-main { opacity: .6; }
    .fp-linea { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; min-height: 38px; }
    .fp-main { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 8px; flex: 1 1 220px; min-width: 0; }
    .fp-main h4 { margin: 0 6px 0 0; font-size: .95rem; font-weight: 700; color: var(--sentri-text); }
    .punto { width: 8px; height: 8px; border-radius: 50%; background: var(--sentri-ok); flex: none; }
    .punto.off { background: var(--sentri-line-strong); }
    .sin { font-size: 12px; color: var(--sentri-muted); }
    .fp-side { display: flex; align-items: center; gap: 6px; }
    .fp-side ion-button { margin: 0; --padding-start: 10px; --padding-end: 10px; }
    .fila-p .edicion { margin: 4px 6px 0 0; }
    .fila-p .acc { margin: 8px 0 4px; }
    .tarjeta { border: 1px solid var(--sentri-line); border-radius: var(--r-card, 14px); background: var(--sentri-surface); padding: 14px 16px; }
    .tarjeta.inactiva { opacity: .72; }
    .t-cab { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
    .t-cab h4 { margin: 0; font-size: 1rem; font-weight: 700; color: var(--sentri-text); }
    .pill { font-size: 11.5px; font-weight: 600; padding: 3px 10px; border-radius: 999px; background: #e7f6ee; color: var(--sentri-ok); }
    .pill.off { background: #eef0f5; color: var(--sentri-muted); }
    .pill.turno { background: #e9efff; color: var(--sentri-blue); }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
    .chip { font-size: 12px; padding: 2px 9px; border-radius: 999px; background: var(--sentri-paper); border: 1px solid var(--sentri-line); color: var(--sentri-text); }
    .vacio { font-size: 12.5px; color: var(--sentri-muted); margin-top: 10px; }
    .acc { display: flex; gap: 8px; margin-top: 12px; justify-content: flex-end; }
    .edicion { display: flex; flex-direction: column; gap: 10px; margin-top: 12px; }

    .analisis { display: flex; flex-direction: column; gap: 14px; }
    .resumen { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
    .resumen .kpi, .grid .kpi { padding: 10px 12px; border-radius: 12px; background: var(--sentri-paper); border: 1px solid var(--sentri-line); }
    .kpi b { display: block; font-size: 1.25rem; font-family: var(--font-display); color: var(--sentri-text); line-height: 1.2; }
    .kpi span { font-size: 12px; color: var(--sentri-muted); }
    .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 14px; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 12px; }
    .barra { display: flex; height: 8px; border-radius: 999px; overflow: hidden; background: var(--sentri-line); margin-top: 14px; }
    .barra i { display: block; height: 100%; }
    .c-visita { background: var(--sentri-blue); }
    .c-delivery { background: var(--sentri-cyan); }
    .c-trabajador { background: var(--sentri-warn); }
    .leyenda { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-top: 8px; font-size: 12px; color: var(--sentri-muted); }
    .leyenda em { font-style: normal; display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 5px; }
    .horas { display: flex; align-items: flex-end; gap: 2px; height: 42px; margin-top: 14px; }
    .horas span { flex: 1; background: var(--sentri-blue); opacity: .75; border-radius: 2px 2px 0 0; min-height: 2px; }
    .horas span.cero { background: var(--sentri-line); opacity: 1; }
    .ejes { display: flex; justify-content: space-between; font-size: 10.5px; color: var(--sentri-muted); margin-top: 2px; }
    .lectura { margin: 12px 0 0; font-size: 13px; color: var(--sentri-text); line-height: 1.45; }
    .aviso { font-size: 12.5px; color: var(--sentri-muted); padding: 10px 12px; border: 1px dashed var(--sentri-line-strong); border-radius: 12px; }
    @media (max-width: 420px) { .grid { grid-template-columns: repeat(2, 1fr); } }
  `],
  template: `
    <section class="rv">
      <header class="rv-head">
        <h3>Porterías</h3>
        <p>{{ 'Opcional. Si el condominio tiene más de una portería, puedes asignarles guardias y ver un análisis de cada una. Al iniciar un turno la portería también es opcional; si se elige una, solo puede haber un turno en curso en ella.' | unidad }}</p>
      </header>

      <form (ngSubmit)="agregar()" class="rv-form">
        <ion-item class="item-sin-margen">
          <ion-input [(ngModel)]="nombre" name="nombre" maxlength="60" placeholder="Nombre, p. ej. Portería Norte"></ion-input>
        </ion-item>
        <ion-item class="item-sin-margen" *ngIf="guardias.length">
          <ion-select
            [(ngModel)]="idsNuevos" name="idsNuevos" multiple="true" interface="alert"
            label="Guardias de esta portería" label-placement="stacked" placeholder="Opcional: elegir guardias"
            okText="Aceptar" cancelText="Cancelar">
            <ion-select-option *ngFor="let g of guardias" [value]="g.id">{{ etiqueta(g) }}</ion-select-option>
          </ion-select>
        </ion-item>
        <p class="nota" *ngIf="guardias.length">Un guardia pertenece a una sola portería: si ya tenía otra, se mueve a esta.</p>
        <div class="rv-acciones">
          <ion-button type="submit" [disabled]="!nombre.trim() || guardando">
            <svg slot="start" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
            Agregar
          </ion-button>
        </div>
      </form>

      <div class="sx-msg is-error" *ngIf="mensaje">{{ mensaje }}</div>

      <div class="lista">
        <article class="fila-p" *ngFor="let p of porterias" [class.inactiva]="!p.activa" [class.abierta]="editandoId === p.id">
          <div class="fp-linea">
            <div class="fp-main">
              <span class="punto" [class.off]="!p.activa" [attr.title]="p.activa ? 'Activa' : 'Inactiva'"></span>
              <h4>{{ p.nombre }}</h4>
              <ng-container *ngIf="editandoId !== p.id">
                <span class="chip" *ngFor="let g of p.guardias">{{ g.nombre }}</span>
                <span class="sin" *ngIf="!p.guardias?.length">Sin guardias asignados</span>
              </ng-container>
            </div>
            <div class="fp-side" *ngIf="editandoId !== p.id">
              <span class="pill turno" *ngIf="enTurno(p.id) as quien">En turno: {{ quien }}</span>
              <span class="pill off" *ngIf="!p.activa">Inactiva</span>
              <ion-button size="small" fill="clear" (click)="editar(p)">Editar</ion-button>
            </div>
          </div>

          <ng-container *ngIf="editandoId === p.id">
            <div class="edicion">
              <ion-item class="item-sin-margen">
                <ion-input [(ngModel)]="editNombre" name="editNombre" maxlength="60" aria-label="Nombre de la portería"></ion-input>
                <ion-toggle [(ngModel)]="editActiva" name="editActiva" slot="end">Activa</ion-toggle>
              </ion-item>
              <ion-item class="item-sin-margen" *ngIf="guardias.length">
                <ion-select
                  [(ngModel)]="editIds" name="editIds" multiple="true" interface="alert"
                  label="Guardias asignados" label-placement="stacked" placeholder="Ninguno"
                  okText="Aceptar" cancelText="Cancelar">
                  <ion-select-option *ngFor="let g of guardias" [value]="g.id">{{ etiqueta(g, p.id) }}</ion-select-option>
                </ion-select>
              </ion-item>
            </div>
            <div class="acc">
              <ion-button size="small" fill="clear" color="medium" (click)="editandoId = null">Cancelar</ion-button>
              <ion-button size="small" (click)="guardarEdicion(p)" [disabled]="!editNombre.trim() || guardando">Guardar</ion-button>
            </div>
          </ng-container>
        </article>
      </div>

      <!-- Análisis: solo cuando hay más de una portería -->
      <section class="analisis" *ngIf="porterias.length > 1">
        <header class="rv-head">
          <h3>Análisis por portería</h3>
          <p>Últimos {{ analisis?.periodo_dias || 30 }} días, según los ingresos registrados en cada portería.</p>
        </header>

        <ng-container *ngIf="analisis as a">
          <div class="resumen">
            <div class="kpi"><b>{{ totalIngresos(a) }}</b><span>Ingresos en porterías</span></div>
            <div class="kpi"><b>{{ a.porterias.length }}</b><span>Porterías ({{ activas(a) }} activas)</span></div>
            <div class="kpi" *ngIf="masActiva(a) as m"><b>{{ m.nombre }}</b><span>Mayor movimiento</span></div>
          </div>

          <div class="cards">
            <article class="tarjeta" *ngFor="let x of a.porterias" [class.inactiva]="!x.activa">
              <div class="t-cab">
                <h4>{{ x.nombre }}</h4>
                <span class="pill" [class.off]="!x.activa">{{ x.porcentaje }}% del movimiento</span>
              </div>

              <div class="grid">
                <div class="kpi"><b>{{ x.ingresos_hoy }}</b><span>Hoy</span></div>
                <div class="kpi"><b>{{ x.ingresos_7d }}</b><span>7 días</span></div>
                <div class="kpi"><b>{{ x.ingresos_30d }}</b><span>30 días</span></div>
                <div class="kpi"><b>{{ x.dentro_ahora }}</b><span>Sin salida</span></div>
                <div class="kpi"><b>{{ permanencia(x) }}</b><span>Permanencia media</span></div>
                <div class="kpi"><b>{{ x.hora_punta !== null ? (x.hora_punta + ':00') : '—' }}</b><span>Hora punta</span></div>
              </div>

              <ng-container *ngIf="x.ingresos_30d > 0; else sinDatos">
                <div class="barra" role="img" [attr.aria-label]="'Visitas ' + x.visitas + ', deliveries ' + x.deliveries + ', trabajadores ' + x.trabajadores">
                  <i class="c-visita" [style.width.%]="parte(x, x.visitas)"></i>
                  <i class="c-delivery" [style.width.%]="parte(x, x.deliveries)"></i>
                  <i class="c-trabajador" [style.width.%]="parte(x, x.trabajadores)"></i>
                </div>
                <div class="leyenda">
                  <span><em class="c-visita"></em>Visitas {{ x.visitas }}</span>
                  <span><em class="c-delivery"></em>{{ 'Delivery' | unidad }} {{ x.deliveries }}</span>
                  <span><em class="c-trabajador"></em>Trabajadores {{ x.trabajadores }}</span>
                </div>
                <div class="horas" aria-hidden="true">
                  <span *ngFor="let n of x.por_hora" [class.cero]="!n" [style.height.%]="altura(x, n)"></span>
                </div>
                <div class="ejes" aria-hidden="true"><span>0 h</span><span>6 h</span><span>12 h</span><span>18 h</span><span>23 h</span></div>
              </ng-container>
              <ng-template #sinDatos><p class="vacio">Todavía no hay ingresos registrados en esta portería.</p></ng-template>

              <p class="lectura">{{ lectura(x) }}</p>
            </article>
          </div>

          <p class="aviso" *ngIf="a.sin_porteria_30d > 0">
            {{ a.sin_porteria_30d }} ingreso(s) de los últimos {{ a.periodo_dias }} días se registraron sin portería (guardia o turno sin portería) y no entran en este análisis.
          </p>
        </ng-container>
      </section>
    </section>
  `,
})
export class PorteriasComponent implements OnInit {
  porterias: Porteria[] = [];
  guardias: Guardia[] = [];
  analisis: AnalisisPorterias | null = null;

  nombre = '';
  idsNuevos: number[] = [];
  mensaje = '';

  editandoId: number | null = null;
  editNombre = '';
  editActiva = true;
  editIds: number[] = [];

  /** true mientras se guarda: evita crear la misma portería dos veces con un doble clic. */
  guardando = false;

  constructor(
    private terreno: TerrenoService,
    private guardiasSrv: GuardiasService,
    private alertas: AlertasService,
  ) {}

  ngOnInit() {
    this.cargar();
    // La asignación es opcional: si no se pueden listar los guardias, el resto sigue funcionando.
    this.guardiasSrv.findAll().subscribe({
      next: (g) => (this.guardias = g.filter((x) => x.activo !== false)),
      error: (e) => {
        this.guardias = [];
        void this.alertas.errorCarga('No se pudo cargar la lista de guardias', e);
      },
    });
  }

  cargar() {
    this.terreno.porterias().subscribe({
      next: (p) => {
        this.porterias = p;
        if (p.length > 1) this.cargarAnalisis();
        else this.analisis = null;
      },
      error: (e) => (this.mensaje = mensajeError(e, 'No se pudieron cargar las porterías.')),
    });
  }

  private cargarAnalisis() {
    this.terreno.analisisPorterias().subscribe({
      next: (a) => (this.analisis = a),
      error: () => (this.analisis = null),
    });
  }

  /** Nombre del guardia y, si ya pertenece a otra portería, cuál (se movería a esta). */
  etiqueta(g: Guardia, actual?: number): string {
    const otra = g.id_porteria && g.id_porteria !== actual ? this.porterias.find((p) => p.id === g.id_porteria) : null;
    return otra ? `${g.nombre} · hoy en ${otra.nombre}` : g.nombre;
  }

  agregar() {
    if (this.guardando) return;
    const nombre = this.nombre.trim();
    if (!nombre) {
      void this.alertas.advertencia('Escribe el nombre de la portería.');
      return;
    }
    const datos: { nombre: string; activa: boolean; ids_guardias?: number[] } = { nombre, activa: true };
    if (this.idsNuevos.length) datos.ids_guardias = this.idsNuevos;
    this.enviar(datos, undefined, `Portería registrada correctamente: ${nombre}.`, () => {
      this.nombre = '';
      this.idsNuevos = [];
    });
  }

  editar(p: Porteria) {
    this.editandoId = p.id;
    this.editNombre = p.nombre;
    this.editActiva = p.activa;
    this.editIds = (p.guardias ?? []).map((g) => g.id);
  }

  guardarEdicion(p: Porteria) {
    if (this.guardando) return;
    const nombre = this.editNombre.trim();
    if (!nombre) {
      void this.alertas.advertencia('El nombre de la portería no puede quedar vacío.');
      return;
    }
    this.enviar(
      { nombre, activa: this.editActiva, ids_guardias: this.editIds },
      p.id,
      `Portería actualizada correctamente: ${nombre}.`,
      () => {
        this.editandoId = null;
      },
    );
  }

  private enviar(
    datos: { nombre: string; activa: boolean; ids_guardias?: number[] },
    id: number | undefined,
    textoExito: string,
    alTerminar?: () => void,
  ) {
    this.mensaje = '';
    this.guardando = true;
    this.terreno.guardarPorteria(datos, id).subscribe({
      next: () => {
        this.guardando = false;
        alTerminar?.();
        void this.alertas.exito(textoExito);
        this.cargar();
        // Los guardias cambian de portería: se vuelven a leer para mostrar la asignación vigente.
        this.guardiasSrv.findAll().subscribe({ next: (g) => (this.guardias = g.filter((x) => x.activo !== false)) });
      },
      error: (e) => {
        this.guardando = false;
        void this.alertas.error(id ? 'No se pudo actualizar la portería' : 'No se pudo registrar la portería', e);
      },
    });
  }

  // ───────── Análisis ─────────

  enTurno(id: number): string | null {
    return this.analisis?.porterias.find((x) => x.id === id)?.en_turno ?? null;
  }

  totalIngresos(a: AnalisisPorterias) {
    return a.porterias.reduce((s, x) => s + x.ingresos_30d, 0);
  }

  activas(a: AnalisisPorterias) {
    return a.porterias.filter((x) => x.activa).length;
  }

  masActiva(a: AnalisisPorterias): AnalisisPorteria | null {
    const m = [...a.porterias].sort((x, y) => y.ingresos_30d - x.ingresos_30d)[0];
    return m && m.ingresos_30d > 0 ? m : null;
  }

  parte(x: AnalisisPorteria, n: number) {
    return x.ingresos_30d ? (n / x.ingresos_30d) * 100 : 0;
  }

  altura(x: AnalisisPorteria, n: number) {
    const max = Math.max(...x.por_hora, 1);
    return n ? Math.max((n / max) * 100, 8) : 4;
  }

  permanencia(x: AnalisisPorteria): string {
    const m = x.permanencia_min;
    if (m === null || m === undefined) return '—';
    return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
  }

  /** Una frase que resume lo más relevante de la portería. */
  lectura(x: AnalisisPorteria): string {
    if (!x.ingresos_30d) {
      return x.guardias_asignados
        ? `Sin ingresos registrados en el período; tiene ${x.guardias_asignados} guardia(s) asignado(s).`
        : 'Sin ingresos registrados en el período.';
    }
    const partes = [`Concentra el ${x.porcentaje}% de los ingresos`];
    if (x.hora_punta !== null) partes.push(`con más movimiento hacia las ${x.hora_punta}:00 h`);
    const pend = x.dentro_ahora ? ` Hay ${x.dentro_ahora} ingreso(s) sin salida registrada.` : '';
    return partes.join(', ') + '.' + pend;
  }
}
