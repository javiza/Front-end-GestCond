import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { IonContent } from '@ionic/angular/standalone';
import { PlanPublico, SuscripcionService } from 'src/app/core/services/suscripcion/suscripcion.service';
import { PrecioPlanComponent } from 'src/app/shared/components/precio-plan/precio-plan.component';

@Component({
  selector: 'app-planes',
  standalone: true,
  imports: [UnidadPipe, CommonModule, RouterLink, IonContent, PrecioPlanComponent],
  templateUrl: './planes.page.html',
  styleUrls: ['./planes.page.scss'],
})
export class PlanesPage implements OnInit {
  planes: PlanPublico['planes'] = [];
  diasTrial = 14;
  cargando = true;
  error = '';

  constructor(private suscripcion: SuscripcionService) {}

  ngOnInit(): void {
    this.suscripcion.planesPublicos().subscribe({
      next: (r) => { this.planes = r.planes ?? []; this.diasTrial = r.dias_trial || 14; this.cargando = false; },
      error: () => { this.error = 'No fue posible cargar los planes en este momento.'; this.cargando = false; },
    });
  }

  precio(valor: number | null): string {
    return valor === null ? 'Consultar' : `$${new Intl.NumberFormat('es-CL').format(valor)} CLP`;
  }
}
