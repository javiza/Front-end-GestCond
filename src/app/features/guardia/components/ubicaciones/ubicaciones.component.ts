import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { Destino, TerrenoService, Ubicacion } from 'src/app/core/services/terreno/terreno.service';
import { UbicacionService } from '../../services/ubicacion.service';

interface GuardiaEnTurno {
  id: number;
  nombre: string;
  rol: string;
  porteria: string | null;
  yo: boolean;
  recibe: boolean;
}

@Component({
  selector: 'app-ubicaciones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ubicaciones.component.html',
  styleUrls: ['./ubicaciones.component.scss'],
})
export class UbicacionesComponent implements OnInit, OnDestroy {
  /** Todos los guardias en turno: responsables, ronda y apoyo. */
  guardias: GuardiaEnTurno[] = [];
  elegidos = new Set<number>();
  paraTodos = false;
  recibidas: Ubicacion[] = [];
  enviando = false;
  mensaje = '';
  fallo = false;
  private reloj?: ReturnType<typeof setInterval>;
  private primera = true;

  constructor(
    private terreno: TerrenoService,
    private auth: AuthService,
    readonly ubicacion: UbicacionService,
  ) {}

  ngOnInit() {
    if (this.ubicacion.activo) {
      this.paraTodos = this.ubicacion.destino.para_todos;
      this.elegidos = new Set(this.ubicacion.destino.ids_destinatarios);
      this.primera = false;
    }
    this.cargar();
    this.reloj = setInterval(() => this.cargar(), 15_000);
  }

  ngOnDestroy() {
    clearInterval(this.reloj);
  }

  cargar() {
    const yo = this.auth.getGuardiaId();
    this.terreno.enTurno().subscribe({
      next: (t) => {
        this.guardias = t.flatMap((x) =>
          [x.encargado, ...x.apoyo].map((g) => {
            const rol = g.id === x.encargado.id ? 'Responsable' : 'Ronda';
            return { id: g.id, nombre: g.nombre, rol, porteria: x.porteria, yo: g.id === yo, recibe: g.id !== yo };
          }),
        );
        const vigentes = new Set(this.guardias.filter((g) => g.recibe).map((g) => g.id));
        this.elegidos.forEach((id) => vigentes.has(id) || this.elegidos.delete(id));
        if (this.primera) {
          this.primera = false;
          // por defecto: el responsable del turno en el que estoy
          const mio = t.find((x) => x.apoyo.some((a) => a.id === yo));
          if (mio) this.elegidos.add(mio.encargado.id);
        }
      },
      error: () => {},
    });
    this.terreno.ubicaciones().subscribe({
      next: (u) => (this.recibidas = u),
      error: () => {},
    });
  }

  alternar(id: number, marcado: boolean) {
    marcado ? this.elegidos.add(id) : this.elegidos.delete(id);
    this.aplicarAlRecorrido();
  }

  aplicarAlRecorrido() {
    if (!this.ubicacion.activo) return;
    if (this.haySeleccion) this.ubicacion.iniciar(this.destino);
    else this.ubicacion.detener();
  }

  get haySeleccion(): boolean {
    return this.paraTodos || this.elegidos.size > 0;
  }

  private get destino(): Destino {
    return { para_todos: this.paraTodos, ids_destinatarios: [...this.elegidos] };
  }

  async enviarAhora() {
    this.enviando = true;
    this.mensaje = '';
    try {
      await this.ubicacion.enviar('envio', this.destino);
      this.fallo = false;
      this.mensaje = 'Ubicación enviada.';
    } catch (e) {
      this.fallo = true;
      this.mensaje = this.ubicacion.mensajeDe(e);
    }
    this.enviando = false;
  }

  recorrido(activar: boolean) {
    activar ? this.ubicacion.iniciar(this.destino) : this.ubicacion.detener();
  }

  mapa(u: Ubicacion): string {
    return `https://www.google.com/maps?q=${u.latitud},${u.longitud}`;
  }

  hace(iso: string): string {
    const m = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
    return m < 1 ? 'hace instantes' : m < 60 ? `hace ${m} min` : `hace ${Math.floor(m / 60)} h`;
  }

  readonly porId = (_: number, x: { id: number }) => x.id;
  readonly porGuardia = (_: number, x: GuardiaEnTurno) => x.id;
}
