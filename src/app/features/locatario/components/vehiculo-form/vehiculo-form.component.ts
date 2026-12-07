import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { VehiculoIntegrante } from 'src/app/core/services/residentes/residentes.service';

export interface OpcionDueno {
  /** `residente-12` o `familiar-3` */
  clave: string;
  etiqueta: string;
}

export interface VehiculoFormValor {
  patente: string;
  tipo_vehiculo: string;
  marca: string;
  modelo: string;
  color: string;
  /** Clave de la opción elegida; solo viene si cambió respecto de la original. */
  dueno?: string;
}

/** Formulario de vehículo (alta y edición) del dueño de la casa. */
@Component({
  selector: 'app-vehiculo-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './vehiculo-form.component.html',
  styleUrls: ['./vehiculo-form.component.scss'],
})
export class VehiculoFormComponent implements OnInit {
  /** Vehículo a editar; sin él, es un alta. */
  @Input() vehiculo: VehiculoIntegrante | null = null;
  @Input() duenos: OpcionDueno[] = [];
  /** Dueño con el que arranca el formulario (clave de `duenos`). */
  @Input() duenoInicial = '';
  @Input() guardando = false;
  @Input() error = '';
  @Output() guardar = new EventEmitter<VehiculoFormValor>();
  @Output() cancelar = new EventEmitter<void>();

  patente = '';
  tipo_vehiculo = 'auto';
  marca = '';
  modelo = '';
  color = '';
  dueno = '';

  ngOnInit() {
    const v = this.vehiculo;
    if (v) {
      this.patente = v.patente;
      this.tipo_vehiculo = v.tipo_vehiculo || 'auto';
      this.marca = v.marca ?? '';
      this.modelo = v.modelo ?? '';
      this.color = v.color ?? '';
    }
    this.dueno = this.duenoInicial || this.duenos[0]?.clave || '';
  }

  enviar() {
    if (this.guardando) return;
    const patente = this.patente.replace(/[\s.]/g, '').toUpperCase();
    if (patente.length < 5 || patente.length > 10) {
      this.error = 'La patente debe tener entre 5 y 10 caracteres.';
      return;
    }
    if (!this.dueno) {
      this.error = 'Indica a nombre de quién está el vehículo.';
      return;
    }
    this.error = '';
    this.guardar.emit({
      patente,
      tipo_vehiculo: this.tipo_vehiculo,
      marca: this.marca.trim(),
      modelo: this.modelo.trim(),
      color: this.color.trim(),
      dueno: this.dueno,
    });
  }
}
