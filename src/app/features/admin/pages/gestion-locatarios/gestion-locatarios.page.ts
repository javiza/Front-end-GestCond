import { PUEDE_COMPRAR } from 'src/app/core/compras';
import { addIcons as addIconsMenu } from 'ionicons';
import {
  addCircleOutline,
  analyticsOutline,
  arrowBackOutline,
  briefcaseOutline,
  businessOutline,
  carOutline,
  cardOutline,
  chatbubblesOutline,
  chevronDownOutline,
  constructOutline,
  downloadOutline,
  eyeOutline,
  homeOutline,
  keyOutline,
  listOutline,
  lockClosedOutline,
  logOutOutline,
  menuOutline,
  notificationsOutline,
  peopleCircleOutline,
  peopleOutline,
  personAddOutline,
  personCircleOutline,
  personOutline,
  pricetagOutline,
  readerOutline,
  settingsOutline,
  shieldCheckmarkOutline,
  timeOutline,
  walkOutline,
} from 'ionicons/icons';
import { AppFooterComponent } from 'src/app/shared/components/app-footer/app-footer.component';
import { SessionInfoComponent } from 'src/app/shared/components/session-info/session-info.component';
import { Component, Input, ViewChild, inject } from '@angular/core';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';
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
interface MenuHoja { id: string; texto: string; icono: string; unidad?: boolean }
interface MenuItem {
  clave: string;
  texto: string;
  icono: string;
  unidad?: boolean;
  /** Botón que abre una sección directamente. */
  id?: string;
  /** Botón que lleva a otra pantalla. */
  accion?: 'comunidad' | 'suscripcion';
  /** Botón con submenú. */
  hojas?: MenuHoja[];
}
interface MenuBloque { titulo: string; items: MenuItem[] }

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

  /** Grupo del menú desplegado (uno a la vez). */
  openMenu: string | null = null;

  seccionActiva: string | null = 'listarInformaciones';

  /**
   * Menú lateral agrupado por contexto: cada bloque responde a una pregunta del administrador
   * (¿quién vive aquí?, ¿quién cuida?, ¿qué pasó?, ¿cómo configuro?). Máximo dos niveles.
   */
  readonly menu: MenuBloque[] = [
    {
      titulo: 'Panel',
      items: [{ clave: 'resumen', texto: 'Resumen', icono: 'analytics-outline', id: 'listarInformaciones' }],
    },
    {
      titulo: 'Comunidad',
      items: [
        {
          clave: 'propiedades', texto: 'Casas', unidad: true, icono: 'home-outline',
          hojas: [
            { id: 'registrarCasa', texto: 'Agregar casa', unidad: true, icono: 'add-circle-outline' },
            { id: 'listarCasas', texto: 'Lista casas', unidad: true, icono: 'list-outline' },
            { id: 'tipoUnidad', texto: 'Tipo de organización', icono: 'pricetag-outline' },
          ],
        },
        {
          clave: 'residentes', texto: 'Residentes', icono: 'people-circle-outline',
          hojas: [
            { id: 'registrarResidente', texto: 'Agregar residente', icono: 'person-add-outline' },
            { id: 'listarResidentes', texto: 'Lista residentes', icono: 'list-outline' },
            { id: 'gestionarFamiliares', texto: 'Familiares', icono: 'people-outline' },
          ],
        },
        {
          clave: 'vehiculos', texto: 'Vehículos', icono: 'car-outline',
          hojas: [
            { id: 'registrarVehiculo', texto: 'Agregar vehículo', icono: 'add-circle-outline' },
            { id: 'listarVehiculos', texto: 'Lista vehículos', icono: 'list-outline' },
          ],
        },
        { clave: 'comunidad', texto: 'Servicios de comunidad', icono: 'notifications-outline', accion: 'comunidad' },
      ],
    },
    {
      titulo: 'Equipo y seguridad',
      items: [
        {
          clave: 'guardias', texto: 'Guardias', icono: 'shield-checkmark-outline',
          hojas: [
            { id: 'registrarGuardia', texto: 'Agregar guardia', icono: 'add-circle-outline' },
            { id: 'listarGuardias', texto: 'Lista guardias', icono: 'list-outline' },
            { id: 'porterias', texto: 'Porterías', icono: 'business-outline' },
          ],
        },
        {
          clave: 'personal', texto: 'Personal', icono: 'person-outline',
          hojas: [
            { id: 'registrarPersonal', texto: 'Agregar personal', icono: 'person-add-outline' },
            { id: 'listarPersonal', texto: 'Lista personal', icono: 'list-outline' },
          ],
        },
        {
          clave: 'empresas', texto: 'Empresas', icono: 'briefcase-outline',
          hojas: [
            { id: 'registrarEmpresas', texto: 'Agregar empresa', icono: 'add-circle-outline' },
            { id: 'listarEmpresas', texto: 'Lista empresas', icono: 'list-outline' },
          ],
        },
        {
          clave: 'trabajos', texto: 'Trabajos', icono: 'construct-outline',
          hojas: [
            { id: 'registrarTrabajos', texto: 'Agregar trabajo', icono: 'add-circle-outline' },
            { id: 'listarTrabajos', texto: 'Lista trabajos', icono: 'list-outline' },
          ],
        },
      ],
    },
    {
      titulo: 'Seguimiento e informes',
      items: [
        { clave: 'ingresos', texto: 'Registros de ingresos', icono: 'eye-outline', id: 'listarVisitas' },
        {
          clave: 'bitacora', texto: 'Bitácora de guardias', icono: 'reader-outline',
          hojas: [
            { id: 'listarTurnos', texto: 'Observaciones de turnos', icono: 'time-outline' },
            { id: 'listarRondas', texto: 'Observaciones de rondas', icono: 'walk-outline' },
          ],
        },
        { clave: 'excel', texto: 'Descargar Excel', icono: 'download-outline', id: 'exportarExcel' },
      ],
    },
    {
      titulo: 'Administración',
      items: [
        {
          clave: 'usuarios', texto: 'Usuarios y accesos', icono: 'people-outline',
          hojas: [
            { id: 'registrarUsuarios', texto: 'Agregar usuario', icono: 'person-add-outline' },
            { id: 'listarUsuarios', texto: 'Lista usuarios', icono: 'list-outline' },
            { id: 'gestionSesiones', texto: 'Sesiones de acceso', icono: 'key-outline' },
          ],
        },
        {
          clave: 'configuracion', texto: 'Configuración', icono: 'settings-outline',
          hojas: [
            { id: 'accesoAutorizaciones', texto: 'Protocolos de acceso', icono: 'lock-closed-outline' },
            { id: 'comunicaciones', texto: 'Comunicaciones', icono: 'chatbubbles-outline' },
          ],
        },
        { clave: 'plan', texto: 'Plan y suscripción', icono: 'card-outline', accion: 'suscripcion' },
      ],
    },
  ];

  /** En una empresa: sin familiares (son de una vivienda) y con nombres propios de una organización. */
  private readonly menuEmpresa: MenuBloque[] = this.menu.map((b) => ({
    titulo: b.titulo === 'Comunidad' ? 'Organización' : b.titulo,
    items: b.items.map((it) => {
      if (it.clave === 'empresas') {
        return {
          ...it,
          texto: 'Empresas contratistas',
          hojas: it.hojas?.map((h) => ({ ...h, texto: `${h.texto} ${h.texto.endsWith('s') ? 'contratistas' : 'contratista'}` })),
        };
      }
      return it.hojas ? { ...it, hojas: it.hojas.filter((h) => h.id !== 'gestionarFamiliares') } : it;
    }),
  }));

  private readonly puedeComprar = inject(PUEDE_COMPRAR);
  private readonly visibles = { casa: this.segunPlataforma(this.menu), empresa: this.segunPlataforma(this.menuEmpresa) };

  /** En el teléfono no se ofrece el plan: la app no vende (ver core/compras.ts). */
  private segunPlataforma(menu: MenuBloque[]): MenuBloque[] {
    if (this.puedeComprar) return menu;
    return menu.map((b) => ({ ...b, items: b.items.filter((it) => it.accion !== 'suscripcion') }));
  }

  get esEmpresa(): boolean {
    return this.terminologia.tipo() === 'empresa';
  }

  get menuVisible(): MenuBloque[] {
    return this.esEmpresa ? this.visibles.empresa : this.visibles.casa;
  }

  /** Título y ubicación (bloque · grupo) que se muestran arriba según el botón elegido. */
  private readonly titulos: Record<string, { titulo: string; detalle: string }> = (() => {
    const t: Record<string, { titulo: string; detalle: string }> = {};
    for (const b of this.menu) {
      for (const it of b.items) {
        const unico = it.id ? [{ id: it.id, texto: it.texto }] : [];
        for (const h of [...unico, ...(it.hojas ?? [])]) {
          t[h.id] = {
            titulo: h.texto,
            detalle: it.hojas ? `${b.titulo} · ${it.texto}` : b.titulo,
          };
        }
      }
    }
    return t;
  })();

  /** ¿El grupo (o el botón) contiene la sección que se está viendo? */
  itemActivo(it: MenuItem): boolean {
    return it.id ? this.seccionActiva === it.id : !!it.hojas?.some((h) => h.id === this.seccionActiva);
  }

  abrirItem(it: MenuItem) {
    if (it.hojas) return this.toggleMenu(it.clave);
    this.openMenu = null;
    if (it.accion === 'comunidad') this.abrirComunidad();
    else if (it.accion === 'suscripcion') this.irA('suscripcion');
    else if (it.id) this.mostrarSeccion(it.id);
    this.sidebarOpen = false;
  }

  get cabecera() {
    if (this.esEmpresa && this.seccionActiva) {
      for (const b of this.menuEmpresa) {
        for (const it of b.items) {
          const hoja = it.hojas?.find((h) => h.id === this.seccionActiva);
          if (hoja) return { titulo: hoja.texto, detalle: `${b.titulo} · ${it.texto}` };
          if (it.id === this.seccionActiva) return { titulo: it.texto, detalle: b.titulo };
        }
      }
    }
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
    addIconsMenu({ addCircleOutline, analyticsOutline, arrowBackOutline, briefcaseOutline, businessOutline, carOutline, cardOutline, chatbubblesOutline, chevronDownOutline, constructOutline, downloadOutline, eyeOutline, homeOutline, keyOutline, listOutline, lockClosedOutline, logOutOutline, menuOutline, notificationsOutline, peopleCircleOutline, peopleOutline, personAddOutline, personCircleOutline, personOutline, pricetagOutline, readerOutline, settingsOutline, shieldCheckmarkOutline, timeOutline, walkOutline });
  }
  toggleMenu(clave: string) {
    this.openMenu = this.openMenu === clave ? null : clave;
  }

  mostrarSeccion(seccion: string) {
    this.seccionActiva = seccion;
    this.openMenu = this.menu.flatMap((b) => b.items).find((i) => i.hojas?.some((h) => h.id === seccion))?.clave ?? this.openMenu;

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
    // Primer ingreso del administrador: pregunta cómo se llamarán las unidades (casas, departamentos, destinos…)
    if (this.authService.getUser()?.rol === 'administrador') {
      void this.terminologia.preguntarSiFalta();
    }
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/home'], { replaceUrl: true });
  }
}
