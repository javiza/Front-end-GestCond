import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import {
  IonButton,
  IonIcon,
  IonInput,
  IonItem,
  IonLabel,
  IonSelect,
  IonSelectOption,
  IonSpinner,
} from '@ionic/angular/standalone';
import { Subject, catchError, debounce, map, of, switchMap, tap, timer } from 'rxjs';
import {
  FiltrosIngresos,
  MiIngreso,
  MisIngresosService,
} from 'src/app/core/services/mis-ingresos/mis-ingresos.service';
import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';

const SIN_FILTROS = { texto: '', fecha: '', desde: '', hasta: '', tipo_visita: '' };

@Component({
  selector: 'app-mis-ingresos',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonButton,
    IonIcon,
    IonInput,
    IonItem,
    IonLabel,
    IonSelect,
    IonSelectOption,
    IonSpinner,
    UnidadPipe,
  ],
  templateUrl: './mis-ingresos.component.html',
  styleUrls: ['./mis-ingresos.component.scss'],
})
export class MisIngresosComponent implements OnInit {
  filtros: FiltrosIngresos = { limite: 5, ...SIN_FILTROS };
  ingresos: MiIngreso[] = [];
  alcance: 'casa' | 'propios' | null = null;
  total = 0;
  cargando = false;
  mensaje = '';

  /** El número es la espera antes de consultar (para no pedir en cada tecla). */
  private pedidos = new Subject<number>();
  private destroyRef = inject(DestroyRef);

  constructor(private service: MisIngresosService) {}

  ngOnInit() {
    this.pedidos
      .pipe(
        tap(() => {
          this.cargando = true;
          this.mensaje = '';
        }),
        debounce((espera) => timer(espera)),
        // Si cambia la búsqueda, se descarta la respuesta anterior
        switchMap(() =>
          this.service.listar({ ...this.filtros }).pipe(
            map((datos) => ({ datos, error: null as any })),
            catchError((error) => of({ datos: null, error })),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(({ datos, error }) => {
        this.cargando = false;
        if (!datos) {
          this.ingresos = [];
          this.total = 0;
          const m = error?.error?.message;
          this.mensaje = (Array.isArray(m) ? m.join(' ') : m) || 'No se pudieron cargar los ingresos.';
          return;
        }
        this.ingresos = datos.ingresos;
        this.total = datos.total;
        this.alcance = datos.alcance;
      });
    this.actualizar();
  }

  actualizar(espera = 0) {
    this.pedidos.next(espera);
  }

  verHasta(limite: 5 | 10) {
    this.filtros.limite = limite;
    this.actualizar();
  }

  limpiar() {
    this.filtros = { limite: this.filtros.limite, ...SIN_FILTROS };
    this.actualizar();
  }

  get buscando(): boolean {
    const f = this.filtros;
    return !!(f.texto.trim() || f.fecha || f.desde || f.hasta || f.tipo_visita);
  }

  /** Tiempo dentro del condominio, p. ej. "1 h 25 min". */
  permanencia(i: MiIngreso): string {
    if (!i.fecha_hora_salida) return '';
    const minutos = Math.floor(
      (new Date(i.fecha_hora_salida).getTime() - new Date(i.fecha_hora_ingreso).getTime()) / 60000,
    );
    if (!(minutos >= 0)) return '';
    if (minutos < 1) return 'Menos de 1 min';
    const dias = Math.floor(minutos / 1440);
    const horas = Math.floor((minutos % 1440) / 60);
    const resto = minutos % 60;
    return [dias && `${dias} d`, horas && `${horas} h`, resto && `${resto} min`].filter(Boolean).join(' ');
  }

  clave(_: number, i: MiIngreso): number {
    return i.id;
  }
}
