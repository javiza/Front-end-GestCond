import { AppFooterComponent } from 'src/app/shared/components/app-footer/app-footer.component';
import { SessionInfoComponent } from 'src/app/shared/components/session-info/session-info.component';
import { Component, Input, ViewChild } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
import { addIcons } from 'ionicons';
// import { addCircleOutline } from 'ionicons/icons';
import {
  addCircleOutline,
  chevronDownOutline,
  downloadOutline,
  logOutOutline
} from 'ionicons/icons';
import { Router } from '@angular/router';
import { IngresoUsuarioComponent } from 'src/app/features/admin/components/ingreso-usuario/ingreso-usuario.component';
import { IngresoCasasComponent } from 'src/app/features/admin/components/ingreso-casas/ingreso-casas.component';
import { IngresoResidentesComponent } from 'src/app/features/admin/components/ingreso-residentes/ingreso-residentes.component';
import { IngresoVehiculosComponent } from 'src/app/features/admin/components/ingreso-vehiculos/ingreso-vehiculos.component';
import { InfomacionesComponent } from 'src/app/features/admin/components/infomaciones/infomaciones.component';
import { NavController } from '@ionic/angular';
import { RegistrarPersonalComponent } from 'src/app/features/admin/components/registrar-personal/registrar-personal.component';
import { TrabajosPersonalComponent } from 'src/app/features/admin/components/trabajos-personal/trabajos-personal.component';import { RegistroGuardiaComponent } from "src/app/features/admin/components/registro-guardia/registro-guardia.component";
import { RegistrarEmpresasComponent } from 'src/app/features/admin/components/registrar-empresas/registrar-empresas.component';
import { ListaTurnosComponent } from 'src/app/features/guardia/components/lista-turnos/lista-turnos.component';
import { ListaVisitasComponent } from 'src/app/features/guardia/components/lista-visitas/lista-visitas.component';
import { PorteriasComponent } from 'src/app/features/admin/components/porterias/porterias.component';
import { ListaRondasComponent } from 'src/app/features/guardia/components/lista-rondas/lista-rondas.component';
import { GestionSesionesComponent } from 'src/app/features/admin/components/gestion-sesiones/gestion-sesiones.component';
import { IngresoFamiliaresComponent }from 'src/app/features/admin/components/ingreso-familiares/ingreso-familiares.component';
import { ExportarExcelComponent } from 'src/app/features/admin/components/exportar-excel/exportar-excel.component';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { AccesoAutorizacionesComponent } from 'src/app/features/admin/components/acceso-autorizaciones/acceso-autorizaciones.component';
import { ConfiguracionComunicacionesComponent } from 'src/app/features/admin/components/configuracion-comunicaciones/configuracion-comunicaciones.component';
import { AvisoPlanComponent } from 'src/app/shared/components/aviso-plan/aviso-plan.component';
import { TipoUnidadComponent } from 'src/app/features/admin/components/tipo-unidad/tipo-unidad.component';
import { TerminologiaService } from 'src/app/core/services/terminologia/terminologia.service';
import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';
@Component({
  selector: 'app-gestion-locatarios',
  standalone: true,
  imports: [AppFooterComponent, 
    UnidadPipe,
    TipoUnidadComponent,IonicModule, CommonModule, IngresoUsuarioComponent, 
    RegistrarPersonalComponent, IngresoCasasComponent, IngresoResidentesComponent, 
    IngresoVehiculosComponent, InfomacionesComponent, RegistrarPersonalComponent
    , RegistroGuardiaComponent, RegistrarEmpresasComponent, TrabajosPersonalComponent, 
    ListaTurnosComponent, ListaRondasComponent, ListaVisitasComponent , IngresoFamiliaresComponent, GestionSesionesComponent, AccesoAutorizacionesComponent, SessionInfoComponent, ExportarExcelComponent, ConfiguracionComunicacionesComponent, AvisoPlanComponent, PorteriasComponent],
  templateUrl: './gestion-locatarios.page.html',
  styleUrls: ['./gestion-locatarios.page.scss'],
})
export class GestionLocatariosPage {
  @Input() mostrarSoloLista = false;
  @ViewChild(AvisoPlanComponent) private avisoPlan?: AvisoPlanComponent;

  openMenu:
  | 'usuarios'
  | 'casas'
  | 'residentes'
  | 'vehiculos'
  | 'informaciones'
  | 'trabajadores'
  | 'registrosIngresos'
  | 'registros'
  | 'registrosGuardia'
  | 'configuraciones'
  | null = null;

openSubMenu:
  | 'residentes'
  | 'vehiculos'
  | 'personal'
  | 'guardias'
  | 'empresas'
  | 'trabajos'
  | 'observacionesTurno'
  | 'observacionesRondas'
  | 'listaVisitas'
  | 'observacionesGuardia'
  | null = null;

  seccionActiva: string | null = 'listarInformaciones';

  /** Título y ubicación que se muestran arriba según el botón del menú elegido. */
  private readonly titulos: Record<string, { titulo: string; detalle: string }> = {
    registrarUsuarios: { titulo: 'Agregar usuario', detalle: 'Gestión de usuarios' },
    listarUsuarios: { titulo: 'Lista de usuarios', detalle: 'Gestión de usuarios' },
    gestionSesiones: { titulo: 'Sesiones de acceso', detalle: 'Gestión de usuarios' },
    accesoAutorizaciones: { titulo: 'Protocolos de acceso', detalle: 'Configuraciones' },
    comunicaciones: { titulo: 'Configuración de comunicaciones', detalle: 'Configuraciones' },
    tipoUnidad: { titulo: 'Tipo de propiedad', detalle: 'Configuraciones' },
    registrarCasa: { titulo: 'Agregar propiedad', detalle: 'Gestión de propiedades' },
    listarCasas: { titulo: 'Lista de propiedades', detalle: 'Gestión de propiedades' },
    registrarResidente: { titulo: 'Agregar residente', detalle: 'Residentes' },
    listarResidentes: { titulo: 'Lista de residentes', detalle: 'Residentes' },
    gestionarFamiliares: { titulo: 'Gestionar familiares', detalle: 'Residentes' },
    registrarVehiculo: { titulo: 'Agregar vehículo', detalle: 'Vehículos' },
    listarVehiculos: { titulo: 'Lista de vehículos', detalle: 'Vehículos' },
    registrarPersonal: { titulo: 'Agregar personal', detalle: 'Trabajadores · Personal' },
    listarPersonal: { titulo: 'Listado de personal', detalle: 'Trabajadores · Personal' },
    porterias: { titulo: 'Porterías', detalle: 'Guardias' },
    registrarGuardia: { titulo: 'Agregar guardia', detalle: 'Trabajadores · Guardias' },
    listarGuardias: { titulo: 'Lista de guardias', detalle: 'Trabajadores · Guardias' },
    registrarEmpresas: { titulo: 'Agregar empresa', detalle: 'Trabajadores · Empresas' },
    listarEmpresas: { titulo: 'Lista de empresas', detalle: 'Trabajadores · Empresas' },
    registrarTrabajos: { titulo: 'Agregar trabajo', detalle: 'Trabajadores · Trabajos' },
    listarTrabajos: { titulo: 'Lista de trabajos', detalle: 'Trabajadores · Trabajos' },
    exportarExcel: { titulo: 'Descargar Excel', detalle: 'Informes' },
    listarInformaciones: { titulo: 'Análisis de visitas', detalle: 'Guardias' },
    listarTurnos: { titulo: 'Observaciones de turnos', detalle: 'Guardias' },
    listarRondas: { titulo: 'Observaciones de rondas', detalle: 'Guardias' },
    listarVisitas: { titulo: 'Registros de ingresos', detalle: 'Guardias' },
  };

  /** Secciones que cuelgan de cada grupo del menú, para resaltar el grupo cuando se está dentro de él. */
  private readonly gruposMenu: Record<string, string[]> = {
    usuarios: ['registrarUsuarios', 'listarUsuarios', 'gestionSesiones'],
    configuraciones: ['accesoAutorizaciones', 'comunicaciones', 'tipoUnidad'],
    residentes: ['registrarResidente', 'listarResidentes', 'gestionarFamiliares'],
    vehiculos: ['registrarVehiculo', 'listarVehiculos'],
    casas: ['registrarCasa', 'listarCasas', 'registrarResidente', 'listarResidentes', 'gestionarFamiliares', 'registrarVehiculo', 'listarVehiculos'],
    personal: ['registrarPersonal', 'listarPersonal'],
    guardias: ['registrarGuardia', 'listarGuardias'],
    empresas: ['registrarEmpresas', 'listarEmpresas'],
    trabajos: ['registrarTrabajos', 'listarTrabajos'],
    trabajadores: ['registrarPersonal', 'listarPersonal', 'registrarGuardia', 'listarGuardias', 'registrarEmpresas', 'listarEmpresas', 'registrarTrabajos', 'listarTrabajos'],
    observacionesGuardia: ['listarTurnos', 'listarRondas'],
    registrosGuardia: ['porterias', 'listarInformaciones', 'listarTurnos', 'listarRondas', 'listarVisitas'],
  };

  grupoActivo(grupo: string): boolean {
    return !!this.seccionActiva && (this.gruposMenu[grupo] ?? []).includes(this.seccionActiva);
  }

  get cabecera() {
    return (this.seccionActiva && this.titulos[this.seccionActiva]) || { titulo: 'Inicio', detalle: 'Bienvenido administrador' };
  }

  abrirComunidad() {
    this.router.navigate(['/comunidad']);
  }

  sidebarOpen = false;
 

  constructor(
    private router: Router,
    private navCtrl: NavController,
    private authService: AuthService,
    private terminologia: TerminologiaService,
  ) {
    addIcons({
  addCircleOutline,
  chevronDownOutline,
  downloadOutline,
  logOutOutline
});
  }
toggleSubMenu(
  menu:
    | 'residentes'
    | 'vehiculos'
    | 'personal'
    | 'guardias'
    | 'empresas'
    | 'trabajos'
    | 'observacionesTurno'
    | 'observacionesRondas'
    | 'listaVisitas'
    | 'observacionesGuardia'
) {
  this.openSubMenu =
    this.openSubMenu === menu
      ? null
      : menu;
}

toggleMenu(
  menu:
    | 'usuarios'
    | 'casas'
    | 'residentes'
    | 'vehiculos'
    | 'informaciones'
    | 'trabajadores'
    | 'registrosIngresos'
    | 'registros'
    | 'registrosGuardia'
    | 'configuraciones'
) {
  this.openMenu =
    this.openMenu === menu
      ? null
      : menu;
}

  mostrarSeccion(seccion: string) {
    this.seccionActiva = seccion;

    // Scroll automático según sección
    setTimeout(() => {
      let targetId = '';

      if (seccion === 'listarUsuarios') targetId = 'tablaUsuarios';
      if (seccion === 'listarCasas') targetId = 'tablaCasas';
      if (seccion === 'listarResidentes') targetId = 'tablaResidentes';
      if (seccion === 'listarVehiculos') targetId = 'tablaVehiculos';
      if (seccion === 'informaciones') targetId = 'informaciones';
      if (seccion === 'trabajadores') targetId = 'trabajadores';
      if (seccion === 'listarPersonal') targetId = 'tablaPersonal';
      if (seccion === 'listarGuardias') targetId = 'tablaGuardias';
      if (seccion === 'listarEmpresas') targetId = 'tablaEmpresas';
      if (seccion === 'listarTurnos') targetId='tablaTurnos';
      if (seccion === 'listarRondas') targetId='tablaRondas';
      if (seccion === 'listarVisitas') targetId='tablaVisitas';
      if (seccion === 'gestionarFamiliares')targetId='tablaFamiliares';
       const target=document.getElementById(targetId);

      if (targetId) {
       
        if (target) {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    }, 500);
  }

 irA(ruta: string) {
  this.navCtrl.navigateForward('/' + ruta); // Transición animada de Ionic
}

  /** Ionic conserva la pantalla en memoria: al volver a ella se revisa el aviso del plan. */
  ionViewWillEnter() {
    this.avisoPlan?.revisar();
    // Primer ingreso del administrador: pregunta cómo se llamarán las unidades (casas, habitaciones…)
    if (this.authService.getUser()?.rol === 'administrador') {
      void this.terminologia.preguntarSiFalta();
    }
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/home'], { replaceUrl: true });
  }
}
