import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButton, IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { downloadOutline } from 'ionicons/icons';
import { ReportesService } from 'src/app/core/services/reportes/reportes.service';
import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';

@Component({
  selector: 'app-exportar-excel',
  templateUrl: './exportar-excel.component.html',
  standalone: true,
  imports: [
    UnidadPipe,CommonModule, FormsModule, IonButton, IonIcon],
})
export class ExportarExcelComponent {
  desde = '';
  hasta = '';
  descargando = false;
  error = '';

  constructor(private reportes: ReportesService) {
    addIcons({ downloadOutline });
  }

  get rangoInvalido() {
    return !!this.desde && !!this.hasta && this.desde > this.hasta;
  }

  limpiarFechas() {
    this.desde = '';
    this.hasta = '';
  }

  descargar() {
    if (this.descargando || this.rangoInvalido) return;
    this.descargando = true;
    this.error = '';
    this.reportes.descargarExcel(this.desde, this.hasta).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `reporte-condominio-${new Date().toISOString().slice(0, 10)}.xlsx`;
        a.click();
        URL.revokeObjectURL(url);
        this.descargando = false;
      },
      error: () => {
        this.descargando = false;
        this.error = 'No se pudo generar el Excel. Inténtalo de nuevo.';
      },
    });
  }
}
