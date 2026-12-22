import { ChangeDetectorRef, Component, ElementRef, HostListener, NgZone, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router } from '@angular/router';
import { Subscription, filter } from 'rxjs';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { AyudaService } from 'src/app/core/services/ayuda/ayuda.service';
import { FAQ, PasoTour, Pregunta, TOURS } from 'src/app/core/services/ayuda/ayuda-contenido';

interface Grupo { categoria: string; preguntas: Pregunta[] }
interface Foco { top: number; left: number; width: number; height: number }

/** Pantallas donde el botón de ayuda no se muestra (flujos que bloquean el uso hasta terminar). */
const SIN_AYUDA = ['/aceptar-politicas'];

/**
 * Ayuda global: botón «?» en todas las pantallas, panel de preguntas frecuentes por rol con buscador,
 * y tutorial guiado (se lanza solo la primera vez de cada persona y se puede repetir cuando se quiera).
 */
@Component({
  selector: 'app-ayuda',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ayuda.component.html',
  styleUrls: ['./ayuda.component.scss'],
})
export class AyudaComponent implements OnInit, OnDestroy {
  panelAbierto = false;
  tourActivo = false;
  busqueda = '';
  visible = false;

  pasos: PasoTour[] = [];
  indice = 0;
  foco: Foco | null = null;
  tarjetaEstilo: Record<string, string> = {};
  @ViewChild('tarjeta') private tarjeta?: ElementRef<HTMLElement>;

  private subs = new Subscription();
  private temporizador?: ReturnType<typeof setTimeout>;
  private intentos = 0;

  constructor(
    private ayuda: AyudaService,
    private auth: AuthService,
    private router: Router,
    private zone: NgZone,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.subs.add(this.ayuda.panelAbierto$.subscribe((v) => (this.panelAbierto = v)));
    this.subs.add(
      this.ayuda.tourActivo$.subscribe((v) => {
        this.tourActivo = v;
        if (v) this.arrancarTour();
        else this.limpiarTour();
      }),
    );
    this.subs.add(this.auth.sesionCambiada$.subscribe(() => this.actualizarVisibilidad()));
    this.subs.add(
      this.router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd)).subscribe((e) => {
        this.actualizarVisibilidad();
        this.evaluarLanzamientoAutomatico(e.urlAfterRedirects);
      }),
    );
    this.actualizarVisibilidad();
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
    this.limpiarTour();
  }

  /* ───────── Panel de preguntas ───────── */

  get rolEtiqueta(): string {
    const r = this.ayuda.rol();
    return { administrador: 'Administrador', guardia: 'Guardia', locatario: 'Locatario', super_admin: 'Super administrador', publico: 'Ingreso' }[r];
  }

  get hayTutorial(): boolean { return this.ayuda.rol() !== 'publico'; }

  get grupos(): Grupo[] {
    const q = this.normalizar(this.busqueda.trim());
    const lista = FAQ[this.ayuda.rol()].filter(
      (p) => !q || this.normalizar(`${p.pregunta} ${p.respuesta} ${(p.pasos ?? []).join(' ')} ${p.categoria}`).includes(q),
    );
    const mapa = new Map<string, Pregunta[]>();
    for (const p of lista) mapa.set(p.categoria, [...(mapa.get(p.categoria) ?? []), p]);
    return [...mapa].map(([categoria, preguntas]) => ({ categoria, preguntas }));
  }

  alternarPanel(): void { this.ayuda.alternarPanel(); }
  cerrarPanel(): void { this.ayuda.cerrarPanel(); this.busqueda = ''; }

  /** Abre el tutorial; si la persona no está en su pantalla principal, la lleva primero allí. */
  verTutorial(): void {
    const inicio = this.ayuda.rutaInicio();
    if (!inicio) return;
    this.ayuda.cerrarPanel();
    if (this.router.url.split('?')[0] !== inicio) {
      this.router.navigateByUrl(inicio).then(() => setTimeout(() => this.ayuda.iniciarTour(), 600));
    } else {
      this.ayuda.iniciarTour();
    }
  }

  /* ───────── Tutorial guiado ───────── */

  get paso(): PasoTour | undefined { return this.pasos[this.indice]; }
  get esUltimo(): boolean { return this.indice >= this.pasos.length - 1; }

  siguiente(): void {
    if (this.esUltimo) return this.terminar('completado');
    this.indice++;
    this.posicionar();
  }
  anterior(): void {
    if (this.indice > 0) { this.indice--; this.posicionar(); }
  }
  omitir(): void { this.terminar('omitido'); }

  private terminar(estado: 'completado' | 'omitido'): void {
    this.ayuda.marcarVisto(estado);
    this.ayuda.terminarTour();
  }

  @HostListener('window:keydown', ['$event'])
  teclas(ev: KeyboardEvent): void {
    if (ev.key === 'Escape') {
      if (this.tourActivo) this.omitir();
      else if (this.panelAbierto) this.cerrarPanel();
    } else if (this.tourActivo && ev.key === 'ArrowRight') this.siguiente();
    else if (this.tourActivo && ev.key === 'ArrowLeft') this.anterior();
  }

  @HostListener('window:resize')
  alRedimensionar(): void { if (this.tourActivo) this.posicionar(); }

  private arrancarTour(): void {
    const rol = this.ayuda.rol();
    if (rol === 'publico') return this.ayuda.terminarTour();
    this.pasos = TOURS[rol];
    this.indice = 0;
    this.posicionar();
    // Las pantallas de Ionic reacomodan su contenido al abrirse: se reposiciona al hacer scroll.
    window.addEventListener('scroll', this.reposicionar, true);
  }

  private limpiarTour(): void {
    window.removeEventListener('scroll', this.reposicionar, true);
    clearTimeout(this.temporizador);
    this.foco = null;
    this.pasos = [];
  }

  private reposicionar = (): void => {
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(() => this.zone.run(() => this.posicionar()), 80);
  };

  private visibleEnPantalla(el: Element | null): el is HTMLElement {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 4 && r.height > 4 && r.right > 0 && r.bottom > 0 && r.left < window.innerWidth && r.top < window.innerHeight;
  }

  private buscar(selector?: string): HTMLElement | null {
    if (!selector) return null;
    const candidatos = Array.from(document.querySelectorAll(selector));
    return (candidatos.find((e) => this.visibleEnPantalla(e)) as HTMLElement | undefined) ?? null;
  }

  /** Resalta el elemento del paso; si no existe o no se ve, el paso se muestra al centro. */
  private posicionar(): void {
    const p = this.paso;
    if (!p) return;
    const el = this.buscar(p.selector) ?? this.buscar(p.selectorMovil);
    if (!el) {
      this.foco = null;
      this.tarjetaEstilo = {};
      return;
    }
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const r = el.getBoundingClientRect();
    const margen = 6;
    const top = Math.max(r.top - margen, 0);
    const left = Math.max(r.left - margen, 0);
    this.foco = {
      top,
      left,
      width: Math.min(r.right + margen, window.innerWidth) - left,
      height: Math.min(r.bottom + margen, window.innerHeight) - top,
    };
    this.ubicarTarjeta(r);
  }

  /**
   * Coloca la tarjeta según su alto real, para que sus botones nunca queden fuera de la pantalla:
   * debajo del elemento, encima, a un costado o, si no cabe en ningún lado, sobre él.
   */
  private ubicarTarjeta(r: DOMRect): void {
    const borde = 12;
    const separacion = 14;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const ancho = Math.min(360, vw - borde * 2);
    const limitar = (v: number, max: number) => Math.min(Math.max(v, borde), Math.max(max, borde));

    // Primero se pinta con su ancho definitivo para poder medir cuánto ocupa de alto.
    this.tarjetaEstilo = { left: `${borde}px`, top: `${borde}px`, width: `${ancho}px` };
    this.cdr.detectChanges();
    const alto = this.tarjeta?.nativeElement.offsetHeight ?? 0;

    let x = limitar(r.left, vw - ancho - borde);
    let y: number;
    if (r.bottom + separacion + alto <= vh - borde) {
      y = r.bottom + separacion;
    } else if (r.top - separacion - alto >= borde) {
      y = r.top - separacion - alto;
    } else {
      y = limitar(r.top, vh - alto - borde);
      if (r.right + separacion + ancho <= vw - borde) x = r.right + separacion;
      else if (r.left - separacion - ancho >= borde) x = r.left - separacion - ancho;
      else y = limitar(vh - alto - borde, vh - alto - borde);
    }
    this.tarjetaEstilo = { left: `${x}px`, top: `${y}px`, width: `${ancho}px` };
  }

  /* ───────── Primera vez ───────── */

  private evaluarLanzamientoAutomatico(url: string): void {
    const inicio = this.ayuda.rutaInicio();
    if (!inicio || this.tourActivo || url.split('?')[0] !== inicio) return;
    this.ayuda.debeLanzarseSolo().subscribe((lanzar) => {
      if (lanzar) this.esperarPantallaLibre();
    });
  }

  /** No se encima a un aviso o ventana de Ionic abierta (p. ej. la pregunta del nombre de las unidades). */
  private esperarPantallaLibre(): void {
    this.intentos = 0;
    const revisar = () => {
      if (this.tourActivo || !this.auth.isLoggedIn()) return;
      const ocupada = document.querySelector('ion-alert, ion-modal, ion-loading, .aviso-overlay');
      if (ocupada && this.intentos++ < 40) {
        this.temporizador = setTimeout(revisar, 1500);
        return;
      }
      this.zone.run(() => this.ayuda.iniciarTour());
    };
    this.temporizador = setTimeout(revisar, 1200);
  }

  private actualizarVisibilidad(): void {
    const url = this.router.url.split('?')[0];
    this.visible = !SIN_AYUDA.includes(url);
  }

  private normalizar(t: string): string {
    return t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
}
