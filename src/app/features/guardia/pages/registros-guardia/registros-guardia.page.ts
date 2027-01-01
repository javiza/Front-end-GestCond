import { addIcons as addIconsMenu } from 'ionicons';
import {
  addCircleOutline,
  albumsOutline,
  chevronDownOutline,
  bookOutline,
  clipboardOutline,
  createOutline,
  exitOutline,
  listOutline,
  locationOutline,
  logInOutline,
  logOutOutline,
  menuOutline,
  notificationsOutline,
  personAddOutline,
  personCircleOutline,
  searchOutline,
  timeOutline,
  walkOutline,
} from 'ionicons/icons';
import { PiePaginaComponent } from 'src/app/shared/components/pie-pagina/pie-pagina.component';
import { SessionInfoComponent } from 'src/app/shared/components/session-info/session-info.component';
import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { Observable, Subscription, catchError, combineLatest, map, of, switchMap } from 'rxjs';
import { IonicModule } from '@ionic/angular';
import { CommonModule } from '@angular/common';


import { Router } from '@angular/router';
import { NavController } from '@ionic/angular';

import { VisitasEsperadasComponent } from 'src/app/features/guardia/components/visitas-esperadas/visitas-esperadas.component';
import { VisitasEsperadasService } from 'src/app/features/guardia/components/visitas-esperadas/visitas-esperadas.service';
import { EstadoTurno, TurnoActualService } from 'src/app/features/guardia/services/turno-actual.service';
import { Turno } from 'src/app/core/services/turnos/turnos.service';
import { LectorQrComponent } from 'src/app/features/guardia/components/lector-qr/lector-qr.component';
import { ListaVisitasComponent } from 'src/app/features/guardia/components/lista-visitas/lista-visitas.component';
import { RegistroVisitasComponent } from 'src/app/features/guardia/components/registro-visitas/registro-visitas.component';
import { ObservacionesTurnoComponent } from 'src/app/features/guardia/components/observaciones-turno/observaciones-turno.component';
import { ListaTurnosComponent } from 'src/app/features/guardia/components/lista-turnos/lista-turnos.component';
import { TurnosGuardiasComponent } from 'src/app/features/guardia/components/turnos-guardias/turnos-guardias.component';
import { RondasGuardiaComponent } from 'src/app/features/guardia/components/rondas-guardia/rondas-guardia.component';
import { ListaRondasComponent } from 'src/app/features/guardia/components/lista-rondas/lista-rondas.component';
import { DeliveryAlertasComponent } from 'src/app/features/guardia/components/delivery-alertas/delivery-alertas.component';
import { DeliveryAlertasService } from 'src/app/features/guardia/services/delivery-alertas.service';
import { TerminologiaService } from 'src/app/core/services/terminologia/terminologia.service';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { MiPorteria, TerrenoService } from 'src/app/core/services/terreno/terreno.service';
import { UbicacionesComponent } from 'src/app/features/guardia/components/ubicaciones/ubicaciones.component';
import { UbicacionService } from 'src/app/features/guardia/services/ubicacion.service';
import { SolicitudesAccesoComponent } from 'src/app/features/guardia/components/solicitudes-acceso/solicitudes-acceso.component';
import { ProtocolosGuardiaComponent } from 'src/app/features/guardia/components/protocolos-guardia/protocolos-guardia.component';

@Component({
  selector: 'app-registros-guardia',
  standalone: true,
  imports: [
    PiePaginaComponent,
    SessionInfoComponent,
    IonicModule,
    CommonModule,
    LectorQrComponent,
    VisitasEsperadasComponent,
    ListaVisitasComponent,
    RegistroVisitasComponent,
    ListaTurnosComponent,
    TurnosGuardiasComponent,
    RondasGuardiaComponent,
    ListaRondasComponent,
    DeliveryAlertasComponent,
    SolicitudesAccesoComponent,
    ProtocolosGuardiaComponent,
    UbicacionesComponent,
    ObservacionesTurnoComponent,
  ],
  templateUrl: './registros-guardia.page.html',
  styleUrls: ['./registros-guardia.page.scss'],
})
export class RegistrosGuardiaPage implements OnInit, OnDestroy {

  @Input() mostrarSoloLista = false;

  openMenu:
    | 'registrarVisitas'
    | 'registrarTurnos'
    | 'registrarRondas'
    | null = null;

  seccionActiva: string | null = 'registrarVisitas';

  /** Título y ubicación que se muestran arriba según el botón del menú elegido. */
  private readonly titulos: Record<string, { titulo: string; detalle: string }> = {
    registrarVisitas: { titulo: 'Registrar visita', detalle: 'Acceso' },
    listarVisitas: { titulo: 'Lista de visitas', detalle: 'Acceso' },
    observacionesTurno: { titulo: 'Observaciones del turno', detalle: 'Mi turno · Novedades anotadas durante el turno' },
    registrarTurnos: { titulo: 'Turno actual', detalle: 'Mi turno' },
    listarTurnos: { titulo: 'Historial de turnos', detalle: 'Mi turno' },
    registrarRondas: { titulo: 'Registrar ronda', detalle: 'Rondas' },
    listarRondas: { titulo: 'Lista de rondas', detalle: 'Rondas' },
    autorizacionesAcceso: { titulo: 'Autorizaciones de acceso', detalle: 'Solicitudes de ingreso' },
    ubicaciones: { titulo: 'Ubicaciones', detalle: 'Rondas · Guardias en turno' },
    protocolos: { titulo: 'Protocolos', detalle: 'Consulta · Procedimientos de la comunidad' },
  };

  get cabecera() {
    return (this.seccionActiva && this.titulos[this.seccionActiva]) || { titulo: 'Inicio', detalle: 'Bienvenido guardia' };
  }

  sidebarOpen = false;
  pendientesHoy$: Observable<number>;
  /** Deliveries con más de 20 min aún dentro: aviso junto a "Lista visitas". */
  alertasDelivery$: Observable<number>;
  /** Turno en curso del guardia: sin él no se puede registrar nada. */
  turno$: Observable<EstadoTurno>;
  /** Portería del guardia (la de su turno o la que le asignó el administrador); opcional. */
  miPorteria$: Observable<MiPorteria | null>;

  /** Secciones con información sensible: solo con un turno iniciado. */
  private readonly protegidas = [
    'registrarVisitas',
    'listarVisitas',
    'registrarRondas',
    'listarRondas',
    'listarTurnos',
    'observacionesTurno',
    'autorizacionesAcceso',
    'ubicaciones',
  ];

  estado: EstadoTurno = { cargado: false, guardia: null, turno: null };
  /** Ventana emergente "Debes iniciar turno". */
  avisoSinTurno = false;
  private subTurno?: Subscription;

  get esEmpresa(): boolean {
    return this.terminologia.tipo() === 'empresa';
  }

  get tieneTurno(): boolean {
    return !!this.estado.turno;
  }

  ngOnInit() {
    this.subTurno = this.turnoActual.estado$.subscribe((e) => {
      const habiaTurno = !!this.estado.turno;
      this.estado = e;
      if (e.turno) this.quiereSerResponsable = false;
      // Quien es guardia de ronda (y no tiene turno propio) usa su propio panel
      if (e.cargado && !e.turno && e.turnoRonda) {
        if (this.router.url.startsWith('/registros-guardia')) this.navCtrl.navigateRoot('/ronda-guardia');
        return;
      }
      if (e.turno && !habiaTurno) this.esperadas.refrescar();
      // Sin turno no queda a la vista nada sensible: se avisa y se lleva al guardia a iniciar turno.
      if (e.cargado && !e.turno && this.seccionActiva && this.protegidas.includes(this.seccionActiva)) {
        this.bloquearPorFaltaDeTurno();
      }
    });
    this.terminologia.cargar().subscribe({ error: () => {} });
    this.turnoActual.refrescar();
    this.esperadas.iniciar();
    this.deliveryAlertas.iniciar();
    // mientras no tiene turno, puede que otro responsable lo asigne a las rondas
    this.revision = setInterval(() => {
      if (!this.estado.turno && this.authService.isLoggedIn()) this.turnoActual.refrescar();
    }, 15_000);
  }

  private revision?: ReturnType<typeof setInterval>;

  /** El guardia indicó que va a quedar a cargo: se le muestra el inicio de turno. */
  quiereSerResponsable = false;

  /** Sin turno propio ni asignación a rondas no se usa la aplicación: se espera. */
  get enEspera(): boolean {
    return (
      this.authService.getGuardiaId() != null &&
      this.estado.cargado &&
      !this.estado.turno &&
      !this.estado.turnoRonda &&
      !this.quiereSerResponsable
    );
  }

  iniciarComoResponsable() {
    this.quiereSerResponsable = true;
    this.avisoSinTurno = false;
    this.seccionActiva = 'registrarTurnos';
  }

  volverAEsperar() {
    this.quiereSerResponsable = false;
  }

  actualizarEstado() {
    this.turnoActual.refrescar();
  }

  abrirComunidad() {
    this.router.navigate(['/comunidad']);
  }

  ngOnDestroy() {
    this.subTurno?.unsubscribe();
    clearInterval(this.revision);
    this.esperadas.detener();
    this.deliveryAlertas.detener();
  }

  private bloquearPorFaltaDeTurno() {
    this.seccionActiva = 'registrarTurnos';
    this.avisoSinTurno = true;
  }

  /** Pide a «Turno actual» que baje hasta el cierre del turno. */
  irAlCierre = false;

  /** Acceso directo al cierre: abre «Turno actual»; el turno se cierra recién al confirmar allí. */
  terminarTurno() {
    this.irAlCierre = true;
    this.mostrarSeccion('registrarTurnos');
  }

  cerrarAviso(irATurno = false) {
    this.avisoSinTurno = false;
    if (irATurno) this.seccionActiva = 'registrarTurnos';
  }

  constructor(
    private router: Router,
    private navCtrl: NavController,
    private authService: AuthService,
    private esperadas: VisitasEsperadasService,
    private turnoActual: TurnoActualService,
    private deliveryAlertas: DeliveryAlertasService,
    private ubicacion: UbicacionService,
    private terreno: TerrenoService,
    private terminologia: TerminologiaService,
  ) {
    addIconsMenu({ chevronDownOutline, addCircleOutline, albumsOutline, bookOutline, clipboardOutline, createOutline, exitOutline, listOutline, locationOutline, logInOutline, logOutOutline, menuOutline, notificationsOutline, personAddOutline, personCircleOutline, searchOutline, timeOutline, walkOutline });
    this.turno$ = this.turnoActual.estado$;
    // Se relee cuando cambia el estado del turno (al iniciar o cerrar cambia la portería vigente).
    this.miPorteria$ = this.turnoActual.estado$.pipe(
      switchMap((e) =>
        e.cargado ? this.terreno.miPorteria().pipe(catchError(() => of(null))) : of(null),
      ),
    );
    this.alertasDelivery$ = combineLatest([this.deliveryAlertas.dentro$, this.turnoActual.estado$]).pipe(
      map(([n, e]) => (e.turno ? n : 0)),
    );
    /** Cuántas visitas se esperan hoy: aparece como aviso junto a "Registrar visita". */
    this.pendientesHoy$ = combineLatest([this.esperadas.lista$, this.turnoActual.estado$]).pipe(
      map(([l, e]) => (e.turno ? l.length : 0)),
    );
  }

  toggleMenu(
    menu:
      | 'registrarVisitas'
      | 'registrarTurnos'
      | 'registrarRondas'
  ) {
    this.openMenu =
      this.openMenu === menu
        ? null
        : menu;
  }

  mostrarSeccion(seccion: string) {
    if (this.protegidas.includes(seccion) && this.estado.cargado && !this.estado.turno) {
      this.bloquearPorFaltaDeTurno();
      return;
    }
    this.seccionActiva = seccion;
    if (seccion !== 'registrarTurnos') this.irAlCierre = false;

    setTimeout(() => {

      let targetId = '';

      if (seccion === 'listarVisitas') {
        targetId = 'tablaVisitas';
      }

      if (seccion === 'listarTurnos') {
        targetId = 'tablaTurnos';
      }

      if (seccion === 'listarRondas') {
        targetId = 'tablaRondas';
      }

      const target = document.getElementById(targetId);

      if (targetId && target) {
        target.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      }

    }, 500);
  }

  nombresApoyo(turno: Turno): string {
    return (turno.guardias_apoyo ?? []).map((g) => g.nombre).join(', ');
  }

  irA(ruta: string) {
    this.navCtrl.navigateForward('/' + ruta);
  }

  miCuenta() {
    this.router.navigate(['/mi-cuenta']);
  }

  logout() {
    this.ubicacion.detener();
    this.authService.logout();
    this.router.navigate(['/home'], { replaceUrl: true });
  }
}