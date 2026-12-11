import { CommonModule } from '@angular/common';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonButton, IonSpinner } from '@ionic/angular/standalone';
import { firstValueFrom } from 'rxjs';
import {
  Integrante,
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

import { normalizarRut, rutValido } from 'src/app/shared/utils/rut';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Panel =
  | { modo: 'persona'; tipo: 'residente' | 'familiar'; editando: Integrante | null }
  | { modo: 'vehiculo'; editando: VehiculoIntegrante | null; duenoInicial: string };

@Component({
  selector: 'app-integrantes-casa',
  standalone: true,
  imports: [CommonModule, FormsModule, IonButton, IonSpinner, UnidadPipe, VehiculoFormComponent],
  templateUrl: './integrantes-casa.component.html',
  styleUrls: ['./integrantes-casa.component.scss'],
})
export class IntegrantesCasaComponent implements OnInit {
  datos: MiCasa | null = null;
  cargando = true;
  mensaje = '';
  /** false cuando el servidor niega el acceso: reintentar no sirve. */
  reintentable = true;

  /** Formulario abierto (alta o edición); solo uno a la vez. */
  panel: Panel | null = null;
  guardando = false;
  errorForm = '';
  aviso = '';

  // campos del formulario de persona
  nombre = '';
  rut = '';
  email = '';
  telefono = '';
  parentesco = '';
  /** Residente al que se asocia un familiar nuevo (0 = el dueño). */
  idResidente = 0;

  constructor(
    private residentesService: ResidentesService,
    private alertas: AlertasService,
  ) {}

  ngOnInit() {
    this.cargar();
  }

  async cargar() {
    this.cargando = true;
    this.mensaje = '';
    try {
      this.datos = await firstValueFrom(this.residentesService.miCasa());
    } catch (err: any) {
      this.datos = null;
      this.reintentable = err?.status !== 403;
      this.mensaje = err?.error?.message || 'No se pudieron cargar los integrantes.';
    } finally {
      this.cargando = false;
    }
  }

  /** Vuelve a pedir los datos sin mostrar el spinner (para no perder el scroll). */
  private async refrescar() {
    try {
      this.datos = await firstValueFrom(this.residentesService.miCasa());
    } catch {
      /* se mantiene lo que ya se veía */
    }
  }

  get totalVehiculos(): number {
    if (!this.datos) return 0;
    return this.datos.integrantes.reduce(
      (total, i) => total + i.vehiculos.length,
      this.datos.otros_vehiculos.length,
    );
  }

  get residentes(): Integrante[] {
    return (this.datos?.integrantes ?? []).filter((i) => i.tipo === 'residente');
  }

  get duenos(): OpcionDueno[] {
    return (this.datos?.integrantes ?? []).map((i) => ({
      clave: this.claveDueno(i),
      etiqueta: `${i.nombre} (residente)${i.es_yo ? ' · tú' : ''}`,
    }));
  }

  claveDueno(i: Integrante): string {
    return `${i.tipo}-${i.id}`;
  }

  etiqueta(i: Integrante): string {
    if (i.tipo === 'residente') return 'Residente';
    return i.parentesco ? `Familiar · ${i.parentesco}` : 'Familiar';
  }

  clave(_: number, i: Integrante): string {
    return `${i.tipo}-${i.id}`;
  }

  get panelTipo(): 'residente' | 'familiar' | null {
    return this.panel?.modo === 'persona' ? this.panel.tipo : null;
  }

  get panelEditando(): Integrante | null {
    return this.panel?.modo === 'persona' ? this.panel.editando : null;
  }

  get vehiculoEditando(): VehiculoIntegrante | null {
    return this.panel?.modo === 'vehiculo' ? this.panel.editando : null;
  }

  get duenoInicialVehiculo(): string {
    return this.panel?.modo === 'vehiculo' ? this.panel.duenoInicial : '';
  }

  get tituloPanel(): string {
    if (this.panel?.modo !== 'persona') return '';
    return this.panel.editando ? 'Editar residente' : 'Agregar residente';
  }

  // ---------- apertura / cierre de formularios ----------

  agregarPersona(tipo: 'residente' | 'familiar') {
    this.limpiarForm();
    this.panel = { modo: 'persona', tipo, editando: null };
    this.subir();
  }

  editarPersona(i: Integrante) {
    this.limpiarForm();
    this.nombre = i.nombre;
    this.rut = i.rut ?? '';
    this.email = i.email ?? '';
    this.telefono = i.telefono ?? '';
    this.parentesco = i.parentesco ?? '';
    this.panel = { modo: 'persona', tipo: i.tipo, editando: i };
    this.subir();
  }

  agregarVehiculo(duenoInicial = '') {
    this.limpiarForm();
    this.panel = { modo: 'vehiculo', editando: null, duenoInicial };
    this.subir();
  }

  editarVehiculo(v: VehiculoIntegrante, duenoInicial = '') {
    this.limpiarForm();
    this.panel = { modo: 'vehiculo', editando: v, duenoInicial };
    this.subir();
  }

  cerrarPanel() {
    this.panel = null;
    this.limpiarForm();
  }

  private limpiarForm() {
    this.nombre = this.rut = this.email = this.telefono = this.parentesco = '';
    this.idResidente = 0;
    this.errorForm = '';
  }

  private subir() {
    setTimeout(() => document.querySelector('app-integrantes-casa .panel')?.scrollIntoView({ block: 'nearest' }));
  }

  // ---------- guardar persona ----------

  async guardarPersona() {
    if (this.guardando || this.panel?.modo !== 'persona') return;
    const { tipo, editando } = this.panel;
    const nombre = this.nombre.trim();
    const rut = this.rut.trim() ? normalizarRut(this.rut) : '';
    const email = this.email.trim();
    const telefono = this.telefono.trim();

    if (nombre.length < 3) return this.fallo('El nombre debe tener al menos 3 caracteres.');
    if (tipo === 'residente') {
      if (!rutValido(rut)) return this.fallo('RUT inválido. Ejemplo: 12345678-5');
      if (!EMAIL.test(email)) return this.fallo('El formato del correo no es válido.');
    } else {
      if (rut && !rutValido(rut)) return this.fallo('RUT inválido. Ejemplo: 12345678-5');
      if (email && !EMAIL.test(email)) return this.fallo('El formato del correo no es válido.');
    }
    if (telefono && (telefono.length < 6 || telefono.length > 20)) {
      return this.fallo('El teléfono debe tener entre 6 y 20 caracteres.');
    }
    const parentesco = this.parentesco.trim();
    if (tipo === 'familiar' && parentesco && parentesco.length < 2) {
      return this.fallo('El parentesco debe tener al menos 2 caracteres.');
    }

    this.guardando = true;
    this.errorForm = '';
    try {
      if (tipo === 'residente') {
        const dto = { nombre, rut, email, telefono: telefono || null };
        await firstValueFrom(
          editando
            ? this.residentesService.actualizarResidenteMiCasa(editando.id, dto)
            : this.residentesService.crearResidenteMiCasa(dto),
        );
      } else {
        const dto = {
          nombre,
          rut: rut || null,
          email: email || null,
          telefono: telefono || null,
          parentesco: parentesco || null,
        };
        await firstValueFrom(
          editando
            ? this.residentesService.actualizarFamiliarMiCasa(editando.id, dto)
            : this.residentesService.crearFamiliarMiCasa({
                ...dto,
                id_residente: this.idResidente || undefined,
              }),
        );
      }
      this.cerrarPanel();
      this.avisar(editando ? 'Cambios guardados.' : 'Agregado correctamente.');
      await this.refrescar();
    } catch (err: any) {
      this.fallo(this.textoError(err, 'No se pudo guardar.'));
    } finally {
      this.guardando = false;
    }
  }

  // ---------- guardar vehículo ----------

  async guardarVehiculo(v: VehiculoFormValor) {
    if (this.guardando || this.panel?.modo !== 'vehiculo') return;
    const { editando, duenoInicial } = this.panel;
    this.guardando = true;
    this.errorForm = '';
    try {
      const dueno = v.dueno && v.dueno !== duenoInicial ? this.separarClave(v.dueno) : {};
      if (editando) {
        await firstValueFrom(
          this.residentesService.actualizarVehiculoMiCasa(editando.id, {
            patente: v.patente,
            tipo_vehiculo: v.tipo_vehiculo,
            marca: v.marca || null,
            modelo: v.modelo || null,
            color: v.color || null,
            ...dueno,
          }),
        );
      } else {
        await firstValueFrom(
          this.residentesService.crearVehiculoMiCasa({
            patente: v.patente,
            tipo_vehiculo: v.tipo_vehiculo,
            marca: v.marca || null,
            modelo: v.modelo || null,
            color: v.color || null,
            ...this.separarClave(v.dueno!),
          }),
        );
      }
      this.cerrarPanel();
      this.avisar(editando ? 'Vehículo actualizado.' : 'Vehículo registrado.');
      await this.refrescar();
    } catch (err: any) {
      this.fallo(
        err?.status === 409
          ? 'Esa patente ya está registrada.'
          : this.textoError(err, 'No se pudo guardar el vehículo.'),
      );
    } finally {
      this.guardando = false;
    }
  }

  private separarClave(clave: string): { dueno_tipo: 'residente' | 'familiar'; dueno_id: number } {
    const [tipo, id] = clave.split('-');
    return { dueno_tipo: tipo as 'residente' | 'familiar', dueno_id: Number(id) };
  }

  // ---------- eliminar ----------

  async eliminarPersona(i: Integrante) {
    const aviso =
      i.tipo === 'residente'
        ? `¿Eliminar a ${i.nombre}? También se eliminarán sus familiares y sus vehículos quedarán sin dueño asignado.`
        : `¿Eliminar a ${i.nombre}? Sus vehículos quedarán sin dueño asignado.`;
    if (!(await this.alertas.confirmar('Eliminar integrante', aviso, 'Eliminar'))) return;
    await this.ejecutar(
      () =>
        firstValueFrom(
          i.tipo === 'residente'
            ? this.residentesService.eliminarResidenteMiCasa(i.id)
            : this.residentesService.eliminarFamiliarMiCasa(i.id),
        ),
      `${i.nombre} fue eliminado.`,
    );
  }

  async eliminarVehiculo(v: VehiculoIntegrante) {
    if (!(await this.alertas.confirmar('Eliminar vehículo', `¿Eliminar el vehículo ${v.patente}?`, 'Eliminar'))) return;
    await this.ejecutar(
      () => firstValueFrom(this.residentesService.eliminarVehiculoMiCasa(v.id)),
      `Vehículo ${v.patente} eliminado.`,
    );
  }

  private async ejecutar(accion: () => Promise<unknown>, ok: string) {
    if (this.guardando) return;
    this.guardando = true;
    try {
      await accion();
      if (this.panel) this.cerrarPanel();
      this.avisar(ok);
      await this.refrescar();
    } catch (err: any) {
      this.avisar(this.textoError(err, 'No se pudo eliminar.'), true);
    } finally {
      this.guardando = false;
    }
  }

  // ---------- mensajes ----------

  avisoError = false;

  private avisar(texto: string, error = false) {
    this.aviso = texto;
    this.avisoError = error;
  }

  private fallo(texto: string) {
    this.errorForm = texto;
  }

  private textoError(err: any, defecto: string): string {
    const m = err?.error?.message;
    return Array.isArray(m) ? m.join(' ') : m || defecto;
  }
}
