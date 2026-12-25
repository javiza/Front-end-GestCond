import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';
import { AceptacionDatosComponent } from 'src/app/shared/components/aceptacion-datos/aceptacion-datos.component';
import { BuscadorListaComponent } from 'src/app/shared/components/buscador-lista/buscador-lista.component';
import { rutValido } from 'src/app/shared/utils/rut';
import { coincide } from 'src/app/shared/utils/busqueda';
import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { TerminologiaService } from 'src/app/core/services/terminologia/terminologia.service';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import {
  IonContent,
  IonItem,
  IonLabel,
  IonInput,
  IonButton,
  IonIcon,
  IonTextarea,
  IonList,
  IonCol,
  IonRow,
} from '@ionic/angular/standalone';
import {
  UsuariosService,
  Usuario,
  CreateUsuario,
} from 'src/app/core/services/usuarios/usuarios.service';
import { PASSWORD_REGEX } from 'src/app/core/services/sesiones/sesiones.service';
import { addIcons } from 'ionicons';
import {
  createOutline,
  trashOutline,
  eyeOutline,
  eyeOffOutline, personOutline, cardOutline, mailOutline, lockClosedOutline } from 'ionicons/icons';

@Component({
  selector: 'app-ingreso-usuario',
  templateUrl: './ingreso-usuario.component.html',
  styleUrls: ['./ingreso-usuario.component.scss'],
  standalone: true,
  imports: [UnidadPipe, AceptacionDatosComponent, 
    BuscadorListaComponent,
    IonRow,
    IonCol,
    FormsModule,
    CommonModule,
    IonContent,
    IonItem,
    IonLabel,
    IonInput,
    IonButton,
    IonIcon,
    IonTextarea,
    IonList,
    DatePipe,
  ],
})
export class IngresoUsuarioComponent implements OnInit {
  usuarios: Usuario[] = [];
  usuariosFiltrados: Usuario[] = [];
  paginatedUsuarios: Usuario[] = [];
  busqueda = '';
  // Configuración de paginación
  pageSize = 10; // máximo 10 por página
  currentPage = 1;

  // formulario
  id: number | null = null;
  aceptaDatos = false;
  intentoSinAceptar = false;
  nombre = '';
  rut = '';
  email = '';
  password = '';
  showPassword = false;
  guardando = false; // evita envíos dobles

  private terminologia = inject(TerminologiaService);
  get esEmpresa(): boolean {
    return this.terminologia.tipo() === 'empresa';
  }

  constructor(
    private usuariosService: UsuariosService,
    private alertas: AlertasService
  ) {
    addIcons({personOutline,cardOutline,mailOutline,lockClosedOutline,createOutline,trashOutline,eyeOutline,eyeOffOutline});
  }

  ngOnInit() {
    this.cargarUsuarios();
  }

  async cargarUsuarios() {
    try {
      // Aquí solo se gestionan administradores. Los guardias se registran en
      // "Trabajadores" y los locatarios y dueños en "Residentes".
      const todos = await firstValueFrom(this.usuariosService.findAll());
      this.usuarios = todos.filter((u) => u.rol === 'administrador');
      this.filtrarLista(); // respeta lo escrito en el buscador
    } catch (err) {
      await this.alertas.error('Error al cargar usuarios', err);
    }
  }

  // Actualiza la lista visible
  /** Busca en la lista (sin mayúsculas ni tildes): cada palabra escrita debe aparecer en algún dato. */
  filtrarLista() {
    this.usuariosFiltrados = this.usuarios.filter((x) =>
      coincide(this.busqueda, [x.nombre, x.rut, x.email]),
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
    this.paginatedUsuarios = this.usuariosFiltrados.slice(start, end);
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
    return Math.ceil(this.usuariosFiltrados.length / this.pageSize);
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  async ingresarUsuario() {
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

    const payload: CreateUsuario = {
      nombre: this.nombre.trim(),
      email: this.email.trim(),
      rol: 'administrador',
      rut: this.rut.replace(/\./g, ''),
      password: this.password,
    };
    const id = this.id;

    this.guardando = true;
    try {
      if (id) {
        const cambios: Partial<CreateUsuario> = { ...payload };
        if (!this.password) delete cambios.password;
        await firstValueFrom(this.usuariosService.update(id, cambios));
      } else {
        await firstValueFrom(this.usuariosService.create(payload));
      }
      this.limpiarFormulario();
      await this.alertas.exito(
        id
          ? 'Administrador actualizado correctamente.'
          : 'Administrador creado correctamente.'
      );
      await this.cargarUsuarios();
    } catch (err) {
      await this.alertas.error(
        id ? 'Error al actualizar usuario' : 'Error al crear usuario',
        err
      );
    } finally {
      this.guardando = false;
    }
  }

  /** Devuelve el primer problema del formulario, o null si está todo bien. */
  private validarFormulario(): string | null {
    if (!this.nombre.trim()) return 'Ingresa el nombre del usuario.';
    if (!this.validarRut(this.rut)) return 'RUT inválido. Verifica el formato.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email.trim())) {
      return 'Ingresa un email válido, por ejemplo nombre@dominio.cl.';
    }
    if (!this.id && !this.password) {
      return 'Debes ingresar una contraseña para el nuevo usuario.';
    }
    // Misma regla que exige el backend (CreateUsuarioDto)
    if (this.password && !PASSWORD_REGEX.test(this.password)) {
      return 'La contraseña debe tener entre 8 y 128 caracteres, con mayúscula, minúscula, número y símbolo.';
    }
    return null;
  }

  async cancelarEdicion() {
    const confirmado = await this.alertas.confirmar(
      'Cancelar edición',
      '¿Deseas cancelar la edición actual?',
      'Sí, cancelar'
    );
    if (confirmado) this.limpiarFormulario();
  }

  editarUsuario(usuario: Usuario) {
    this.id = usuario.id;
    this.nombre = usuario.nombre;
    this.email = usuario.email;
    this.rut = usuario.rut;
    this.password = '';
  }

  async eliminarUsuario(usuario: Usuario) {
    const confirmado = await this.alertas.confirmar(
      'Eliminar usuario',
      `¿Seguro que deseas eliminar a ${usuario.nombre}?`,
      'Eliminar'
    );
    if (!confirmado) return;

    try {
      await firstValueFrom(this.usuariosService.remove(usuario.id));
      await this.alertas.exito('Usuario eliminado correctamente.');
      await this.cargarUsuarios();
    } catch (err) {
      await this.alertas.error('Error al eliminar usuario', err);
    }
  }

  limpiarFormulario() {
    this.aceptaDatos = false;
    this.intentoSinAceptar = false;
    this.id = null;
    this.nombre = '';
    this.rut = '';
    this.email = '';
    this.password = '';
  }

  validarRut(rut: string): boolean {
    // Misma regla en toda la app: 7 u 8 dígitos y dígito verificador correcto (shared/utils/rut.ts)
    return rutValido(rut);
  }

  onRutInput(event: any) {
    const value = (event.target as HTMLInputElement).value ?? '';
    this.rut = this.formatearRut(value.toString());
  }

  formatearRut(rut: string): string {
    if (!rut) return '';
    let limpio = rut.replace(/[^0-9kK]/g, '').toUpperCase();
    let cuerpo = limpio.slice(0, -1);
    let dv = limpio.slice(-1);
    cuerpo = cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return cuerpo + '-' + dv;
  }
}
