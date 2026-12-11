import { mensajeError } from 'src/app/shared/utils/errores';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  MiCasa,
  ResidentesService,
  VehiculoIntegrante,
} from 'src/app/core/services/residentes/residentes.service';
import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';
import {
  OpcionDueno,
  VehiculoFormComponent,
  VehiculoFormValor,
} from '../vehiculo-form/vehiculo-form.component';

interface VehiculoFila {
  v: VehiculoIntegrante;
  dueno: string;
  /** Clave del integrante bajo el que aparece (vacío si no tiene dueño). */
  clave: string;
}

/** Vehículos de la casa: solo el dueño de la casa los registra, edita y elimina. */
@Component({
  selector: 'app-mis-vehiculos',
  standalone: true,
  imports: [UnidadPipe, CommonModule, VehiculoFormComponent],
  templateUrl: './mis-vehiculos.component.html',
})
export class MisVehiculosComponent implements OnInit {
  filas: VehiculoFila[] = [];
  duenos: OpcionDueno[] = [];

  /** `null` = formulario cerrado; `{}` sin vehículo = alta. */
  formulario: { vehiculo: VehiculoIntegrante | null; clave: string } | null = null;

  guardando = false;
  mensaje = '';
  error = false;
  errorForm = '';

  constructor(
    private residentesService: ResidentesService,
    private alertas: AlertasService,
  ) {}

  ngOnInit() {
    this.cargar();
  }

  async cargar() {
    try {
      this.aplicar(await firstValueFrom(this.residentesService.miCasa()));
    } catch (err: any) {
      this.avisar(mensajeError(err, 'No se pudieron cargar tus vehículos.'), true);
    }
  }

  private aplicar(casa: MiCasa) {
    this.duenos = casa.integrantes.map((i) => ({
      clave: `${i.tipo}-${i.id}`,
      etiqueta: `${i.nombre} (residente)${i.es_yo ? ' · tú' : ''}`,
    }));
    this.filas = [
      ...casa.integrantes.flatMap((i) =>
        i.vehiculos.map((v) => ({
          v,
          dueno: `${i.nombre} (residente)`,
          clave: `${i.tipo}-${i.id}`,
        })),
      ),
      ...casa.otros_vehiculos.map((v) => ({ v, dueno: 'Sin asignar', clave: '' })),
    ].sort((a, b) => a.v.patente.localeCompare(b.v.patente));
  }

  nuevo() {
    this.errorForm = '';
    this.formulario = { vehiculo: null, clave: '' };
  }

  editar(f: VehiculoFila) {
    this.errorForm = '';
    this.formulario = { vehiculo: f.v, clave: f.clave };
  }

  cerrar() {
    this.formulario = null;
    this.errorForm = '';
  }

  async guardar(valor: VehiculoFormValor) {
    if (this.guardando || !this.formulario) return;
    const { vehiculo, clave } = this.formulario;
    this.guardando = true;
    this.errorForm = '';
    try {
      const dueno = valor.dueno && valor.dueno !== clave ? this.separar(valor.dueno) : {};
      const datos = {
        patente: valor.patente,
        tipo_vehiculo: valor.tipo_vehiculo,
        marca: valor.marca || null,
        modelo: valor.modelo || null,
        color: valor.color || null,
      };
      await firstValueFrom(
        vehiculo
          ? this.residentesService.actualizarVehiculoMiCasa(vehiculo.id, { ...datos, ...dueno })
          : this.residentesService.crearVehiculoMiCasa({ ...datos, ...this.separar(valor.dueno!) }),
      );
      this.formulario = null;
      this.avisar(vehiculo ? 'Vehículo actualizado.' : 'Vehículo registrado correctamente.', false);
      await this.cargar();
    } catch (err: any) {
      this.errorForm = mensajeError(err, 'No se pudo guardar el vehículo.');
    } finally {
      this.guardando = false;
    }
  }

  async eliminar(f: VehiculoFila) {
    if (this.guardando) return;
    if (!(await this.alertas.confirmar('Eliminar vehículo', `¿Eliminar el vehículo ${f.v.patente}?`, 'Eliminar'))) return;
    this.guardando = true;
    try {
      await firstValueFrom(this.residentesService.eliminarVehiculoMiCasa(f.v.id));
      if (this.formulario?.vehiculo?.id === f.v.id) this.formulario = null;
      this.avisar(`Vehículo ${f.v.patente} eliminado.`, false);
      await this.cargar();
    } catch (err: any) {
      this.avisar(mensajeError(err, 'No se pudo eliminar el vehículo.'), true);
    } finally {
      this.guardando = false;
    }
  }

  private separar(clave: string): { dueno_tipo: 'residente' | 'familiar'; dueno_id: number } {
    const [tipo, id] = clave.split('-');
    return { dueno_tipo: tipo as 'residente' | 'familiar', dueno_id: Number(id) };
  }

  private avisar(texto: string, error: boolean) {
    this.mensaje = texto;
    this.error = error;
  }
}
