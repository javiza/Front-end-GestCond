import { AppFooterComponent } from 'src/app/shared/components/app-footer/app-footer.component';
import { SessionInfoComponent } from 'src/app/shared/components/session-info/session-info.component';
import { Component, DestroyRef, OnInit, ViewChild, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { CommonModule, Location } from '@angular/common';
import { FormsModule } from '@angular/forms';

import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonButtons,
  IonButton,
  IonIcon,
  IonFooter
} from '@ionic/angular/standalone';

import { ActivatedRoute, Router } from '@angular/router';

import { addIcons } from 'ionicons';

import {
  arrowBackOutline,
  carOutline,
  logOutOutline,
  peopleOutline,
  personCircleOutline,
  qrCodeOutline
} from 'ionicons/icons';

import { AutorizacionQrComponent } from 'src/app/features/locatario/components/autorizacion-qr/autorizacion-qr.component';
import { VisitasProgramadasComponent } from 'src/app/features/locatario/components/visitas-programadas/visitas-programadas.component';
import { MisIngresosComponent } from 'src/app/features/locatario/components/mis-ingresos/mis-ingresos.component';
import { MisVehiculosComponent } from 'src/app/features/locatario/components/mis-vehiculos/mis-vehiculos.component';
import { IntegrantesCasaComponent } from 'src/app/features/locatario/components/integrantes-casa/integrantes-casa.component';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { ResidentesService } from 'src/app/core/services/residentes/residentes.service';
import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';

const SECCIONES = ['visita', 'integrantes', 'vehiculos'] as const;
type Seccion = 'inicio' | (typeof SECCIONES)[number];

@Component({
  selector: 'app-locatario',
  standalone: true,
  templateUrl: './locatario.page.html',
  styleUrls: ['./locatario.page.scss'],
  imports: [AppFooterComponent, 
    SessionInfoComponent,
    CommonModule,
    FormsModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButtons,
    IonButton,
    IonIcon,
    IonFooter,
    AutorizacionQrComponent,
    IntegrantesCasaComponent,
    MisVehiculosComponent,
    MisIngresosComponent,
    VisitasProgramadasComponent,
    UnidadPipe
  ]
})
export class LocatarioPage implements OnInit {

  @ViewChild(IonContent) private contenido?: IonContent;
  @ViewChild(VisitasProgramadasComponent) private programadas?: VisitasProgramadasComponent;

  /** Sección visible; viene de ?ver=... para que el botón "atrás" del teléfono vuelva al menú. */
  seccion: Seccion = 'inicio';
  visitaAbierta = false;
  /** Solo el dueño de la casa; el servidor lo vuelve a comprobar al pedir los datos. */
  puedeVerIntegrantes = false;

  private abiertaDesdeMenu = false;
  private route = inject(ActivatedRoute);
  private location = inject(Location);
  private destroyRef = inject(DestroyRef);
  private residentesService = inject(ResidentesService);

  constructor(
    private router: Router,
    private authService: AuthService,
  ) {

    addIcons({
      arrowBackOutline,
      carOutline,
      logOutOutline,
      peopleOutline,
      personCircleOutline,
      qrCodeOutline
    });

  }

  ngOnInit() {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const ver = params.get('ver');
        this.seccion = SECCIONES.find((s) => s === ver) ?? 'inicio';
        if (this.seccion === 'inicio') {
          this.abiertaDesdeMenu = false;
          this.revisarPermiso();
        }
        if (this.seccion === 'visita') this.visitaAbierta = true;
        this.contenido?.scrollToTop();
      });
  }

  private revisarPermiso() {
    this.residentesService
      .permisoMiCasa()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (r) => (this.puedeVerIntegrantes = r.puede_ver_integrantes),
        error: () => (this.puedeVerIntegrantes = false),
      });
  }

  abrir(seccion: Seccion) {
    this.abiertaDesdeMenu = true;
    this.router.navigate([], { relativeTo: this.route, queryParams: { ver: seccion } });
  }

  volver() {
    if (this.abiertaDesdeMenu) {
      this.location.back();
    } else {
      // Se entró directo a la sección (p. ej. al recargar la página)
      this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
    }
  }

  /** Al generar un QR, la lista de visitas programadas se actualiza sola. */
  qrCreado() {
    this.programadas?.cargar();
  }

  miCuenta() {
    this.router.navigate(['/mi-cuenta']);
  }

  abrirComunidad() {
    this.router.navigate(['/comunidad']);
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/home'], { replaceUrl: true });
  }

}