import { mensajeError } from 'src/app/shared/utils/errores';
import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonicModule, NavController } from '@ionic/angular';
import { Subscription } from 'rxjs';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { RegistroVisitasService } from 'src/app/core/services/registro-visitas/registro-visitas.service';
import { Ronda, RondasService } from 'src/app/core/services/rondas/rondas.service';
import { TerrenoService, TurnoEnCurso } from 'src/app/core/services/terreno/terreno.service';
import { Turno } from 'src/app/core/services/turnos/turnos.service';
import { SessionInfoComponent } from 'src/app/shared/components/session-info/session-info.component';
import { coincide } from 'src/app/shared/utils/busqueda';
import { ObservacionesTurnoComponent } from '../../components/observaciones-turno/observaciones-turno.component';
import { UbicacionesComponent } from '../../components/ubicaciones/ubicaciones.component';
import { TurnoActualService } from '../../services/turno-actual.service';
import { UbicacionService } from '../../services/ubicacion.service';

type Seccion = 'ronda' | 'ingresos' | 'observaciones' | 'turno' | 'ubicacion';

/** Sesión del guardia de ronda: pensada para usarse en el teléfono mientras recorre la comunidad. */
import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';

import { TerminologiaService } from 'src/app/core/services/terminologia/terminologia.service';

@Component({
  selector: 'app-ronda-guardia',
  standalone: true,
  imports: [UnidadPipe, CommonModule, FormsModule, IonicModule, SessionInfoComponent, ObservacionesTurnoComponent, UbicacionesComponent],
  templateUrl: './ronda-guardia.page.html',
  styleUrls: ['./ronda-guardia.page.scss'],
})
export class RondaGuardiaPage implements OnInit, OnDestroy {
  private terminos = inject(TerminologiaService);
  readonly secciones: { id: Seccion; nombre: string }[] = [
    { id: 'ronda', nombre: 'Mi ronda' },
    { id: 'ingresos', nombre: 'Ingresos' },
    { id: 'observaciones', nombre: 'Observaciones' },
    { id: 'turno', nombre: 'En turno' },
    { id: 'ubicacion', nombre: 'Ubicación' },
  ];
  seccion: Seccion = 'ronda';

  get nombreSeccion(): string {
    const t: Record<string, string> = {
      ronda: 'Observaciones de ronda',
      ingresos: 'Registro de ingresos (solo consulta)',
      observaciones: 'Observaciones generales del turno',
      turno: 'Quiénes están de turno',
      ubicacion: 'Ubicación',
    };
    return t[this.seccion] ?? '';
  }
  turno: Turno | null = null;

  nueva = '';
  guardando = false;
  mensaje = '';
  rondas: Ronda[] = [];

  ingresos: any[] = [];
  filtrados: any[] = [];
  busqueda = '';
  enTurno: TurnoEnCurso[] = [];
  errorCarga = '';

  private sub?: Subscription;
  private reloj?: ReturnType<typeof setInterval>;

  constructor(
    private turnoActual: TurnoActualService,
    private rondasService: RondasService,
    private visitas: RegistroVisitasService,
    private terreno: TerrenoService,
    private ubicacion: UbicacionService,
    private auth: AuthService,
    private router: Router,
    private nav: NavController,
  ) {}

  ngOnInit() {
    this.sub = this.turnoActual.estado$.subscribe((e) => {
      if (!e.cargado) return;
      if (e.turno || !e.turnoRonda) {
        // dejó de ser guardia de ronda (turno cerrado o reasignado)
        if (this.router.url.startsWith('/ronda-guardia') && this.auth.isLoggedIn()) {
          this.ubicacion.detener();
          this.nav.navigateRoot('/registros-guardia');
        }
        return;
      }
      const cambio = this.turno?.id !== e.turnoRonda.id;
      this.turno = e.turnoRonda;
      if (cambio) this.cargarRondas();
    });
    this.turnoActual.refrescar();
    this.reloj = setInterval(() => this.turnoActual.refrescar(), 60_000);
  }

  ngOnDestroy() {
    this.sub?.unsubscribe();
    clearInterval(this.reloj);
  }

  ir(s: Seccion) {
    this.seccion = s;
    this.errorCarga = '';
    if (s === 'ronda') this.cargarRondas();
    if (s === 'ingresos') this.cargarIngresos();
    if (s === 'observaciones') this.turnoActual.refrescar();
    if (s === 'turno') this.cargarEnTurno();
  }

  cargarRondas() {
    if (!this.turno?.id) return;
    this.rondasService.getRondas(this.turno.id).subscribe({
      next: (r) => (this.rondas = r),
      error: () => (this.errorCarga = 'No se pudieron cargar las rondas.'),
    });
  }

  registrarRonda() {
    const texto = this.nueva.trim();
    if (!texto) {
      this.mensaje = 'Escribe la observación de la ronda.';
      return;
    }
    this.guardando = true;
    this.mensaje = '';
    this.rondasService.crearRonda({ observacion_ronda: texto }).subscribe({
      next: () => {
        this.nueva = '';
        this.guardando = false;
        this.mensaje = 'Observación de ronda registrada.';
        this.cargarRondas();
      },
      error: (e) => {
        this.guardando = false;
        this.mensaje = mensajeError(e, 'No se pudo registrar.');
      },
    });
  }

  cargarIngresos() {
    this.visitas.obtenerRegistros(200).subscribe({
      next: (r) => {
        this.ingresos = r;
        this.filtrar();
      },
      error: (e) => (this.errorCarga = mensajeError(e, 'No se pudieron cargar los ingresos.')),
    });
  }

  filtrar() {
    this.filtrados = this.ingresos
      .filter((v) => coincide(this.busqueda, [v.nombre, v.rut, v.patente, v.lugarDestino, v.autorizadoPor, v.tipoVisita, this.terminos.t(v.tipoVisita)]))
      .slice(0, 50);
  }

  cargarEnTurno() {
    this.terreno.enTurno().subscribe({
      next: (t) => (this.enTurno = t),
      error: (e) => (this.errorCarga = mensajeError(e, 'No se pudo cargar quiénes están de turno.')),
    });
  }

  recargarTurno() {
    this.turnoActual.refrescar();
  }

  miCuenta() {
    this.router.navigate(['/mi-cuenta']);
  }

  salir() {
    this.ubicacion.detener();
    this.auth.logout();
    this.router.navigate(['/home'], { replaceUrl: true });
  }
}
