import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular/standalone';
import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';

@Component({
  selector: 'app-primeros-pasos',
  standalone: true,
  imports: [CommonModule, IonContent, UnidadPipe],
  templateUrl: './primeros-pasos.page.html',
  styleUrls: ['./primeros-pasos.page.scss'],
})
export class PrimerosPasosPage {
  pasos = [
    { numero: '01', titulo: 'Revisa las unidades', detalle: 'Carga tus casas y verifica su identificación.', destino: '/gestion-locatarios', accion: 'Ir a gestión' },
    { numero: '02', titulo: 'Crea los usuarios del equipo', detalle: 'Registra guardias y asigna sus permisos según las funciones de cada persona.', destino: '/gestion-locatarios', accion: 'Gestionar equipo' },
    { numero: '03', titulo: 'Invita a locatarios y residentes', detalle: 'Asocia cada cuenta a su unidad y revisa quién puede autorizar visitas.', destino: '/gestion-locatarios', accion: 'Gestionar residentes' },
    { numero: '04', titulo: 'Prueba una autorización QR', detalle: 'Crea una visita de prueba y valida el ingreso desde el perfil de guardia.', destino: '/gestion-locatarios', accion: 'Abrir panel' },
    { numero: '05', titulo: 'Configura comunicaciones', detalle: 'Revisa correo y WhatsApp; realiza una prueba antes de depender de los avisos.', destino: '/comunidad', accion: 'Ver comunidad' },
  ];

  constructor(private router: Router) {}

  ir(destino: string): void { this.router.navigate([destino]); }
  omitir(): void { this.router.navigate(['/gestion-locatarios'], { replaceUrl: true }); }
}
