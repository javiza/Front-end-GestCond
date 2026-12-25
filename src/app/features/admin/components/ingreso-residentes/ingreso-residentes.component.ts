import { AceptacionDatosComponent } from 'src/app/shared/components/aceptacion-datos/aceptacion-datos.component';
import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { TerminologiaService } from 'src/app/core/services/terminologia/terminologia.service';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, Observable } from 'rxjs';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import {
  IonContent,
  IonItem,
  IonLabel,
  IonInput,
  IonButton,
  IonIcon,
  IonList,
  IonSelect,
  IonSelectOption,
  IonToggle,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  createOutline,
  trashOutline,
  homeOutline,
  locationOutline,
} from 'ionicons/icons';
import { CasasService, Casa } from 'src/app/core/services/casas/casas.service';
import {
  ResidentesService,
  Residente,
} from 'src/app/core/services/residentes/residentes.service';
import { SesionesService, PASSWORD_REGEX, PASSWORD_MSG } from 'src/app/core/services/sesiones/sesiones.service';
import { VehiculosService, Vehiculo } from 'src/app/core/services/vehiculos/vehiculos.service';
import { ReportesService } from 'src/app/core/services/reportes/reportes.service';
import { coincide } from 'src/app/shared/utils/busqueda';
import { descargarBlob, nombreExcel } from 'src/app/shared/utils/descargar-archivo';
import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';

import { ListaAdminComponent } from 'src/app/shared/components/lista-admin/lista-admin.component';
import { FormAccionesComponent } from 'src/app/shared/components/form-acciones/form-acciones.component';
@Component({
  selector: 'app-ingreso-residentes',
  templateUrl: './ingreso-residentes.component.html',
  styleUrls: ['./ingreso-residentes.component.scss'],
  standalone: true,
  imports: [AceptacionDatosComponent, ListaAdminComponent, FormAccionesComponent, 
    UnidadPipe,
    CommonModule,
    FormsModule,
    IonContent,
    IonItem,
    IonLabel,
    IonInput,
    IonButton,
    IonIcon,
    IonList,
    IonSelect,
    IonSelectOption,
    IonToggle,
    ],
})
export class IngresoResidentesComponent implements OnInit {
  residentes: Residente[] = [];
  paginatedResidentes: Residente[] = [];
  residentesFiltrados: Residente[] = [];

  busqueda = '';
  casas: Casa[] = [];
  /** Vehículos de cada casa (id de casa -> vehículos), para buscar y mostrar los de cada residente. */
  vehiculosPorCasa = new Map<number, Vehiculo[]>();
  descargandoExcel = false;

  // paginación
  pageSize = 10;
  currentPage = 1;

  // formulario
  id: number | null = null;
  aceptaDatos = false;
  intentoSinAceptar = false;
  nombre = '';
  rut = '';
  email = '';
  telefono = '';
  id_casa: number | null = null;
  direccionCasaSeleccionada = '';
  es_dueno = false; // dueño de la vivienda
  activo = true;

  // sesión de locatario (casilla de visto bueno + contraseña)
  habilitarSesion = false;
  passwordSesion = '';
  verPassword = false;
  guardando = false; // evita envíos dobles
  /** Residentes que ya tienen acceso a la app (id de residente -> acceso activo). */
  accesos = new Map<number, boolean>();

  private readonly terminos = inject(TerminologiaService);
  /** En una empresa no hay sesiones de locatario. */
  get esEmpresa(): boolean {
    return this.terminos.tipo() === 'empresa';
  }

  constructor(
    private residentesService: ResidentesService,
    private casasService: CasasService,
    private sesiones: SesionesService,
    private alertas: AlertasService,
    private vehiculosService: VehiculosService,
    private reportes: ReportesService,
  ) {
    addIcons({ homeOutline, locationOutline, createOutline, trashOutline });
  }

  ngOnInit() {
    this.cargarResidentes();
    this.cargarCasas();
    this.cargarVehiculos();
  }

  async cargarVehiculos() {
    try {
      const vehiculos = await firstValueFrom(this.vehiculosService.findAll());
      this.vehiculosPorCasa = new Map();
      for (const v of vehiculos) {
        const idCasa = v.casa?.id;
        if (idCasa == null) continue;
        this.vehiculosPorCasa.set(idCasa, [...(this.vehiculosPorCasa.get(idCasa) ?? []), v]);
      }
      this.filtrarResidentes();
    } catch (err) {
      await this.alertas.error('Error al cargar vehículos', err);
    }
  }

  /** Vehículos de la casa del residente. */
  vehiculosDe(residente: Residente): Vehiculo[] {
    const idCasa = residente.casa?.id;
    return idCasa == null ? [] : (this.vehiculosPorCasa.get(idCasa) ?? []);
  }

  async cargarCasas() {
    try {
      this.casas = await firstValueFrom(this.casasService.findAll());
    } catch (err) {
      await this.alertas.error('Error al cargar casas', err);
    }
  }

  async cargarResidentes() {
    try {
      const [residentes, sesiones] = await Promise.all([
        firstValueFrom(this.residentesService.findAll()),
        this.esEmpresa ? Promise.resolve([]) : firstValueFrom(this.sesiones.listar('locatario')),
      ]);
      this.residentes = residentes;
      this.accesos = new Map(
        sesiones.filter((s) => s.tiene_sesion).map((s) => [s.id, !!s.sesion_activa]),
      );
      this.filtrarResidentes(); // respeta lo escrito en el buscador
    } catch (err) {
      await this.alertas.error('Error al cargar residentes', err);
    }
  }

  /** El residente que se está editando ya tiene acceso a la app. */
  get tieneAcceso(): boolean {
    return !!this.id && this.accesos.has(this.id);
  }

  /** Busca por nombre, RUT, correo, teléfono, casa/dirección o datos de los vehículos de la casa. */
  filtrarResidentes() {
    this.residentesFiltrados = this.residentes.filter((r) =>
      coincide(this.busqueda, [
        r.nombre,
        r.rut,
        r.email,
        r.telefono,
        r.casa?.direccion,
        ...this.vehiculosDe(r).flatMap((v) => [v.patente, v.marca, v.modelo, v.color, v.tipo_vehiculo]),
      ]),
    );
    this.currentPage = 1;
    this.actualizarPaginacion();
  }

  alBuscar(texto: string) {
    this.busqueda = texto;
    this.filtrarResidentes();
  }

  /** Baja en Excel solo lo que coincide con la búsqueda (sesión del administrador). */
  async descargarExcel() {
    if (this.descargandoExcel) return;
    this.descargandoExcel = true;
    try {
      const blob = await firstValueFrom(this.reportes.descargarResidentesExcel(this.busqueda));
      descargarBlob(blob, nombreExcel('residentes'));
    } catch (err) {
      await this.alertas.error('No se pudo generar el Excel', err);
    } finally {
      this.descargandoExcel = false;
    }
  }

  actualizarPaginacion() {
    const start = (this.currentPage - 1) * this.pageSize;
    const end = start + this.pageSize;
    this.paginatedResidentes =
  this.residentesFiltrados.slice(
    start,
    end
  );
  }

  nextPage() {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
      this.actualizarPaginacion();
    }
  }

  prevPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.actualizarPaginacion();
    }
  }

  get totalPages() {
    return Math.ceil(
  this.residentesFiltrados.length /
  this.pageSize
);
  }

  onCasaChange(event: any) {
    const id = event.detail.value;
    this.id_casa = id;
    const casa = this.casas.find((c) => c.id === id);
    this.direccionCasaSeleccionada = casa ? casa.direccion : '';
  }

  // VALIDACIÓN Y FORMATEO DE RUT

  validarRut(rut: string): boolean {
    if (!rut) return false;

    const rutLimpio = rut.replace(/\./g, '').replace(/-/g, '').toUpperCase();
    if (!/^[0-9]{7,8}[0-9K]$/.test(rutLimpio)) return false;

    const cuerpo = rutLimpio.slice(0, -1);
    let dv = rutLimpio.slice(-1);

    let suma = 0;
    let multiplo = 2;
    for (let i = cuerpo.length - 1; i >= 0; i--) {
      suma += parseInt(cuerpo.charAt(i), 10) * multiplo;
      multiplo = multiplo < 7 ? multiplo + 1 : 2;
    }

    const dvEsperado = 11 - (suma % 11);
    const dvFinal =
      dvEsperado === 11 ? '0' : dvEsperado === 10 ? 'K' : dvEsperado.toString();

    return dv === dvFinal;
  }

  formatearRut(rut: string): string {
    if (!rut) return '';
    let limpio = rut.replace(/[^0-9kK]/g, '').toUpperCase();
    let cuerpo = limpio.slice(0, -1);
    let dv = limpio.slice(-1);
    cuerpo = cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return cuerpo + '-' + dv;
  }

  onRutInput(event: any) {
    const value = (event.target as HTMLInputElement).value ?? '';
    const formateado = this.formatearRut(value.toString());
    this.rut = formateado;
  }

  // REGISTRO DE RESIDENTE

  async ingresarResidente() {
    if (this.guardando) return;
    if (!this.id && !this.aceptaDatos) {
      this.intentoSinAceptar = true;
      await this.alertas.advertencia('Debes aceptar el tratamiento de datos personales para registrar a esta persona.');
      return;
    }

    const problema = this.validarFormulario();
    if (problema) {
      await this.alertas.advertencia(problema);
      return;
    }

    const id = this.id;
    const telefono = this.telefono.trim();
    const datos = {
      nombre: this.nombre.trim(),
      rut: this.rut.replace(/\./g, '').trim(), // el backend lo exige sin puntos
      email: this.email.trim(),
      id_casa: this.id_casa!,
      es_dueno: this.es_dueno,
    };

    this.guardando = true;
    try {
      const teniaAcceso = this.tieneAcceso;
      // Al editar, el backend aplica los cambios también al acceso del residente.
      const guardado = await firstValueFrom(
        id
          ? this.residentesService.update(id, {
              ...datos,
              telefono: telefono || null,
              activo: this.activo,
            })
          : this.residentesService.create({
              ...datos,
              telefono: telefono || undefined,
            }),
      );
      const hecho = id ? 'Residente actualizado' : 'Residente registrado';

      // Habilitar el acceso o cambiar la contraseña
      let accion: Observable<unknown> | null = null;
      let detalle = '';
      if (teniaAcceso && this.passwordSesion) {
        accion = this.sesiones.cambiarPassword('locatario', guardado.id, this.passwordSesion);
        detalle = ' y contraseña cambiada';
      } else if (!teniaAcceso && this.habilitarSesion) {
        accion = this.sesiones.crear({
          tipo: 'locatario',
          id_residente: guardado.id,
          password: this.passwordSesion,
        });
        detalle = ' con acceso a la app';
      }

      // La ficha ya se guardó: un fallo aquí se informa aparte para no registrarla dos veces
      if (accion) {
        try {
          await firstValueFrom(accion);
        } catch (err) {
          await this.alertas.error(`${hecho}, pero no se pudo actualizar su acceso`, err);
          this.limpiarFormulario();
          await this.cargarResidentes();
          return;
        }
      }
      this.limpiarFormulario();
      await this.alertas.exito(`${hecho}${detalle} correctamente.`);
      await this.cargarResidentes();
    } catch (err) {
      await this.alertas.error(
        id ? 'Error al actualizar residente' : 'Error al crear residente',
        err,
      );
    } finally {
      this.guardando = false;
    }
  }

  /** Mismas reglas que el backend. Devuelve el primer problema, o null. */
  private validarFormulario(): string | null {
    if (!this.nombre.trim()) return 'Ingresa el nombre del residente.';
    if (!this.validarRut(this.rut)) {
      return 'RUT inválido, ingresa uno válido (Ej: 12345678-5).';
    }
    const email = this.email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return 'Ingresa un correo válido, por ejemplo nombre@dominio.cl.';
    }
    const telefono = this.telefono.trim();
    if (telefono && (telefono.length < 6 || telefono.length > 20)) {
      return 'El teléfono debe tener entre 6 y 20 caracteres.';
    }
    // La casa debe ser una de las ya registradas (obligatoria, también para el dueño)
    if (!this.casas.some((c) => c.id === this.id_casa)) {
      return this.casas.length
        ? 'Selecciona la casa del residente.'
        : 'No hay casas registradas. Crea la casa en "Gestión Casas" antes de ingresar un residente.';
    }
    if (this.tieneAcceso) {
      if (this.passwordSesion && !PASSWORD_REGEX.test(this.passwordSesion)) {
        return PASSWORD_MSG;
      }
    } else if (this.habilitarSesion) {
      if (this.id && !this.activo) {
        return 'Para habilitar el acceso, el residente debe estar activo.';
      }
      if (!PASSWORD_REGEX.test(this.passwordSesion)) return PASSWORD_MSG;
    }
    return null;
  }

  editarResidente(residente: Residente) {
    this.id = residente.id;
    this.nombre = residente.nombre;
    this.rut = residente.rut;
    this.email = residente.email;
    this.telefono = residente.telefono || '';
    this.id_casa = residente.casa?.id || null;
    this.direccionCasaSeleccionada = residente.casa?.direccion || '';
    this.es_dueno = !!residente.es_dueno;
    this.activo = residente.activo;
    this.habilitarSesion = false;
    this.passwordSesion = '';
    this.verPassword = false;
  }

  async eliminarResidente(residente: Residente) {
    const confirmado = await this.alertas.confirmar(
      'Eliminar residente',
      `¿Seguro que deseas eliminar a ${residente.nombre}?`,
      'Eliminar',
    );
    if (!confirmado) return;

    try {
      await firstValueFrom(this.residentesService.remove(residente.id));
      if (this.id === residente.id) this.limpiarFormulario();
      await this.alertas.exito('Residente eliminado correctamente.');
      await this.cargarResidentes();
    } catch (err) {
      await this.alertas.error('Error al eliminar residente', err);
    }
  }

  async cancelarEdicion() {
    const confirmado = await this.alertas.confirmar(
      'Cancelar edición',
      '¿Deseas cancelar la edición actual?',
      'Sí, cancelar',
    );
    if (confirmado) this.limpiarFormulario();
  }

  limpiarFormulario() {
    this.aceptaDatos = false;
    this.intentoSinAceptar = false;
    this.id = null;
    this.nombre = '';
    this.rut = '';
    this.email = '';
    this.telefono = '';
    this.id_casa = null;
    this.direccionCasaSeleccionada = '';
    this.es_dueno = false;
    this.activo = true;
    this.habilitarSesion = false;
    this.passwordSesion = '';
    this.verPassword = false;
  }
}
