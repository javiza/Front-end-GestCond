import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';



import {
  IonContent,
  IonButton,
  IonInput,
  IonItem,
  IonLabel
} from '@ionic/angular/standalone';

import { firstValueFrom, Observable } from 'rxjs';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import { AnalyticsService } from 'src/app/core/services/analytics/analytics.service';

import { TipoVisitaChartComponent } from './charts/tipo-visita-chart/tipo-visita-chart.component';
import { PromedioEstadiaChartComponent } from './charts/promedio-estadia-chart/promedio-estadia-chart.component';
import { IngresosHoraChartComponent } from './charts/ingresos-hora-chart/ingresos-hora-chart.component';
import { IngresosDiariosChartComponent } from './charts/ingresos-diarios-chart/ingresos-diarios-chart.component';

@Component({
  selector: 'app-analytics-dashboard',
  standalone: true,
  imports: [UnidadPipe, 
    CommonModule,
    FormsModule,
    IonContent,
    IonButton,
      IonInput,
    IonItem,
    IonLabel,
    TipoVisitaChartComponent,
    PromedioEstadiaChartComponent,
    IngresosHoraChartComponent,
    IngresosDiariosChartComponent,
  ],
  templateUrl: './analytics-dashboard.component.html',
  styleUrls: ['./analytics-dashboard.component.scss'],
})
export class AnalyticsDashboardComponent implements OnInit {

  filtro: {
  desde: string | null;
  hasta: string | null;
  tipo_visita: string;
  tipo_vehiculo: string;
} = {
  desde: null,
  hasta: null,
  tipo_visita: '',
  tipo_vehiculo: ''
};

  ingresosPorTipo: any[] = [];
  promedioEstadia: any[] = [];
  ingresosPorHora: any[] = [];
  ingresosDiarios: any[] = [];

  cargando = false;

  constructor(
    private analyticsService: AnalyticsService,
    private alertas: AlertasService
  ) {}

  ngOnInit() {
    this.cargarDatos();
  }

  formatearFechaISO(fecha: string | null) {
    if (!fecha || fecha.trim() === '') return '';
    return fecha.split('T')[0];
  }

  /** Solo incluye los filtros con valor: el backend rechaza "desde=" o "hasta=" vacíos. */
  getFiltro(): Record<string, string> {
    const valores = {
      desde: this.formatearFechaISO(this.filtro.desde),
      hasta: this.formatearFechaISO(this.filtro.hasta),
      tipo_visita: (this.filtro.tipo_visita ?? '').trim(),
      tipo_vehiculo: (this.filtro.tipo_vehiculo ?? '').trim(),
    };
    return Object.fromEntries(
      Object.entries(valores).filter(([, valor]) => valor !== '')
    );
  }

  /** Carga los cuatro gráficos. Si fallan, muestra una sola alerta. */
  async cargarDatos() {
    if (this.cargando) return;

    const filtro = this.getFiltro();
    if (filtro['desde'] && filtro['hasta'] && filtro['desde'] > filtro['hasta']) {
      await this.alertas.advertencia(
        'La fecha "Desde" no puede ser posterior a la fecha "Hasta".'
      );
      return;
    }

    const errores: unknown[] = [];
    // Cada gráfico tiene su try/catch: si uno falla, los demás se cargan igual
    const cargar = async (
      peticion: Observable<any[]>,
      guardar: (datos: any[]) => void
    ) => {
      try {
        guardar(await firstValueFrom(peticion));
      } catch (err) {
        guardar([]);
        errores.push(err);
      }
    };

    this.cargando = true;
    try {
      await Promise.all([
        cargar(this.analyticsService.obtenerIngresosPorTipo(filtro),
          (d) => (this.ingresosPorTipo = d)),
        cargar(this.analyticsService.obtenerPromedioEstadia(filtro),
          (d) => (this.promedioEstadia = d)),
        cargar(this.analyticsService.obtenerIngresosPorHora(filtro),
          (d) => (this.ingresosPorHora = d)),
        cargar(this.analyticsService.obtenerIngresosDiarios(filtro),
          (d) => (this.ingresosDiarios = d)),
      ]);
    } finally {
      this.cargando = false;
    }

    if (errores.length) {
      await this.alertas.error('Error al cargar las métricas', errores[0]);
    }
  }

  limpiarFiltros() {
    this.filtro = { desde: null, hasta: null, tipo_visita: '', tipo_vehiculo: '' };
    this.cargarDatos();
  }

  aplicarFiltros() {
    this.cargarDatos();
  }
}
