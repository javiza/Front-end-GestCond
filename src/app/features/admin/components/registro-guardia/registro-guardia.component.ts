import { CommonModule } from '@angular/common';
import { coincide } from 'src/app/shared/utils/busqueda';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, Observable } from 'rxjs';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import {
  IonSelect,
  IonSelectOption,
  IonToggle,
  IonContent,
  IonItem,
  IonLabel,
  IonInput,
  IonButton,
  IonIcon,
  IonList,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { createOutline, trashOutline } from 'ionicons/icons';
import {
  GuardiasService,
  Guardia,
  CreateGuardiaDto,
} from 'src/app/core/services/guardia/guardia.service';
import {
  EmpresasContratistasService,
  EmpresaContratista,
} from 'src/app/core/services/empresa-contratista/empresas-contratistas.service';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { SesionesService, PASSWORD_REGEX, PASSWORD_MSG } from 'src/app/core/services/sesiones/sesiones.service';

import { ListaAdminComponent } from 'src/app/shared/components/lista-admin/lista-admin.component';
import { FormAccionesComponent } from 'src/app/shared/components/form-acciones/form-acciones.component';
@Component({
  selector: 'app-registro-guardia',
  templateUrl: './registro-guardia.component.html', // ✅ HTML separado
  styleUrls: ['./registro-guardia.component.scss'],
  standalone: true,
  imports: [ListaAdminComponent, FormAccionesComponent, 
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
export class RegistroGuardiaComponent implements OnInit {
  guardiasList: Guardia[] = [];
  guardiasFiltrados: Guardia[] = [];
  paginatedGuardias: Guardia[] = [];
  busqueda = '';
  empresas: EmpresaContratista[] = [];

  pageSize = 10;
  currentPage = 1;

  id: number | null = null;
  nombre = '';
  rut = '';
  telefono = '';
  email = '';
  id_empresa_contratista: number | null = null;
  activo = true;
  id_usuario: number | null = null;

  // sesión de guardia (casilla de visto bueno + contraseña)
  habilitarSesion = false;
  passwordSesion = '';
  verPassword = false;
  guardando = false; // evita envíos dobles
  /** Guardias que ya tienen acceso a la app (id de guardia -> acceso activo). */
  accesos = new Map<number, boolean>();

  constructor(
    private guardiasService: GuardiasService,
    private empresasService: EmpresasContratistasService,
    private authService: AuthService,
    private sesiones: SesionesService,
    private alertas: AlertasService
  ) {
    addIcons({ createOutline, trashOutline });
  }

  ngOnInit() {
    this.id_usuario = this.authService.getUser()?.id ?? null;
    this.cargarGuardias();
    this.cargarEmpresas();
  }

  async cargarEmpresas() {
    try {
      this.empresas = await firstValueFrom(this.empresasService.findAll());
    } catch (err) {
      await this.alertas.error('Error al cargar empresas', err);
    }
  }

  async cargarGuardias() {
    try {
      const [guardias, sesiones] = await Promise.all([
        firstValueFrom(this.guardiasService.findAll()),
        firstValueFrom(this.sesiones.listar('guardia')),
      ]);
      this.guardiasList = guardias;
      this.accesos = new Map(
        sesiones.filter((s) => s.tiene_sesion).map((s) => [s.id, !!s.sesion_activa])
      );
      this.filtrarLista(); // respeta lo escrito en el buscador
    } catch (err) {
      await this.alertas.error('Error al cargar guardias', err);
    }
  }

  /** El guardia que se está editando ya tiene acceso a la app. */
  get tieneAcceso(): boolean {
    return !!this.id && this.accesos.has(this.id);
  }

  /** Busca en la lista (sin mayúsculas ni tildes): cada palabra escrita debe aparecer en algún dato. */
  filtrarLista() {
    this.guardiasFiltrados = this.guardiasList.filter((x) =>
      coincide(this.busqueda, [x.nombre, x.rut, x.telefono, x.email, x.activo ? 'activo' : 'inactivo', x.empresaContratista?.nombre_empresa]),
    );
    this.currentPage = 1;
    this.actualizarPaginacion();
  }

  alBuscar(texto: string) {
    this.busqueda = texto;
    this.filtrarLista();
  }

  actualizarPaginacion() {
    const start = (this.currentPage - 1) * this.pageSize;
    const end = start + this.pageSize;
    this.paginatedGuardias = this.guardiasFiltrados.slice(start, end);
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
    return Math.ceil(this.guardiasFiltrados.length / this.pageSize);
  }

  validarRut(rut: string): boolean {
    if (!rut) return false;

    // Elimina puntos y guion
    const rutLimpio = rut.replace(/\./g, '').replace(/-/g, '').toUpperCase();

    const cuerpo = rutLimpio.slice(0, -1);
    const dv = rutLimpio.slice(-1);

    // Validar que el cuerpo sea numérico
    if (!/^\d+$/.test(cuerpo)) return false;

    let suma = 0;
    let multiplo = 2;

    // Cálculo del dígito verificador
    for (let i = cuerpo.length - 1; i >= 0; i--) {
      suma += parseInt(cuerpo.charAt(i), 10) * multiplo;
      multiplo = multiplo < 7 ? multiplo + 1 : 2;
    }

    const dvEsperado = 11 - (suma % 11);
    const dvFinal =
      dvEsperado === 11 ? '0' : dvEsperado === 10 ? 'K' : dvEsperado.toString();

    return dv === dvFinal;
  }

  onRutInput(event: any) {
  const value = (event.target as HTMLInputElement).value ?? '';
  this.rut = this.formatearRut(value);
}

formatearRut(rut: string): string {
  if (!rut) return '';

  // Eliminar todo excepto números y K
  let limpio = rut.replace(/[^0-9kK]/g, '').toUpperCase();

  // Si tiene 1 caracter, no formateamos aún
  if (limpio.length <= 1) return limpio;

  // Separar cuerpo y dígito verificador
  const cuerpo = limpio.slice(0, -1);
  const dv = limpio.slice(-1);

  // Insertar puntos cada 3 dígitos hacia atrás
  const cuerpoFormateado = cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  return `${cuerpoFormateado}-${dv}`;
}


  async ingresarGuardia() {
    if (this.guardando) return;

    const problema = this.validarFormulario();
    if (problema) {
      await this.alertas.advertencia(problema);
      return;
    }

    const id = this.id;
    // Un campo opcional vacío no se envía al crear; al editar se envía null para borrarlo.
    const vacio = id ? null : undefined;
    const datos: CreateGuardiaDto = {
      nombre: this.nombre.trim(),
      rut: this.rut.replace(/\./g, '').trim(), // el backend lo exige sin puntos
      telefono: this.limpiarTelefono() || vacio,
      email: this.email.trim() || vacio,
      id_empresa_contratista: this.id_empresa_contratista ?? undefined,
    };

    this.guardando = true;
    try {
      const teniaAcceso = this.tieneAcceso;
      // "activo" no se envía al crear: el backend no lo acepta y lo deja activo.
      // Al editar, el backend aplica los cambios también al acceso del guardia.
      const guardado = await firstValueFrom(
        id
          ? this.guardiasService.update(id, { ...datos, activo: this.activo })
          : this.guardiasService.create(datos)
      );
      const hecho = id ? 'Guardia actualizado' : 'Guardia registrado';

      // Habilitar el acceso o cambiar la contraseña
      let accion: Observable<unknown> | null = null;
      let detalle = '';
      if (teniaAcceso && this.passwordSesion) {
        accion = this.sesiones.cambiarPassword('guardia', guardado.id, this.passwordSesion);
        detalle = ' y contraseña cambiada';
      } else if (!teniaAcceso && this.habilitarSesion) {
        accion = this.sesiones.crear({
          tipo: 'guardia',
          id_guardia: guardado.id,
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
          await this.cargarGuardias();
          return;
        }
      }
      await this.finalizar(`${hecho}${detalle} correctamente.`);
    } catch (err) {
      await this.alertas.error(
        id ? 'Error al actualizar guardia' : 'Error al crear guardia',
        err
      );
    } finally {
      this.guardando = false;
    }
  }

  private async finalizar(mensaje: string) {
    this.limpiarFormulario();
    await this.alertas.exito(mensaje);
    await this.cargarGuardias();
  }

  /** Quita espacios, guiones y paréntesis: "+56 9 1234 5678" -> "+56912345678". */
  private limpiarTelefono(): string {
    return (this.telefono || '').replace(/[\s()-]/g, '');
  }

  /** Mismas reglas que el backend. Devuelve el primer problema, o null. */
  private validarFormulario(): string | null {
    if (!this.nombre.trim()) return 'Ingresa el nombre del guardia.';
    const rut = this.rut.replace(/\./g, '').trim();
    if (!/^\d{7,8}-[\dK]$/i.test(rut) || !this.validarRut(rut)) {
      return 'El RUT ingresado no es válido.';
    }
    const telefono = this.limpiarTelefono();
    if (telefono && (telefono.length < 8 || telefono.length > 12)) {
      return 'El teléfono debe tener entre 8 y 12 caracteres, por ejemplo +56912345678.';
    }
    const email = this.email.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return 'Ingresa un correo válido, por ejemplo nombre@dominio.cl.';
    }
    if (this.tieneAcceso) {
      if (!email) {
        return 'Este guardia tiene acceso a la app: el correo es obligatorio (es su usuario).';
      }
      if (this.passwordSesion && !PASSWORD_REGEX.test(this.passwordSesion)) {
        return PASSWORD_MSG;
      }
    } else if (this.habilitarSesion) {
      if (this.id && !this.activo) {
        return 'Para habilitar el acceso, el guardia debe estar activo.';
      }
      if (!email) {
        return 'Para habilitar la sesión indica el correo del guardia (será su usuario).';
      }
      if (!PASSWORD_REGEX.test(this.passwordSesion)) return PASSWORD_MSG;
    }
    return null;
  }

  editarGuardia(g: Guardia) {
    this.id = g.id;
    this.nombre = g.nombre;
    this.rut = g.rut;
    this.telefono = g.telefono || '';
    this.email = g.email || '';
    this.id_empresa_contratista = g.empresaContratista?.id ?? null;
    this.activo = g.activo;
    this.habilitarSesion = false;
    this.passwordSesion = '';
    this.verPassword = false;
  }

  async eliminarGuardia(g: Guardia) {
    const confirmado = await this.alertas.confirmar(
      'Eliminar guardia',
      `¿Seguro que deseas eliminar a ${g.nombre}?`,
      'Eliminar'
    );
    if (!confirmado) return;

    try {
      await firstValueFrom(this.guardiasService.remove(g.id));
      await this.alertas.exito('Guardia eliminado correctamente.');
      await this.cargarGuardias();
    } catch (err) {
      await this.alertas.error('Error al eliminar guardia', err);
    }
  }

  async cancelarEdicion() {
    const confirmado = await this.alertas.confirmar(
      'Cancelar edición',
      '¿Deseas cancelar la edición actual?',
      'Sí, cancelar'
    );
    if (confirmado) this.limpiarFormulario();
  }

  limpiarFormulario() {
    this.id = null;
    this.nombre = '';
    this.rut = '';
    this.telefono = '';
    this.email = '';
    this.id_empresa_contratista = null;
    this.activo = true;
    this.habilitarSesion = false;
    this.passwordSesion = '';
    this.verPassword = false;
  }
}
