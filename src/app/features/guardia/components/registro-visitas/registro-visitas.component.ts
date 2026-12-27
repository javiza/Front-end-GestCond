import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';
import { mensajeError } from 'src/app/shared/utils/errores';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { RegistroVisitasService } from 'src/app/core/services/registro-visitas/registro-visitas.service';
import { SharedQrService } from 'src/app/shared/services/shared-qr.service';
import { CasasService } from 'src/app/core/services/casas/casas.service';
import { addIcons } from 'ionicons';
import { timeout } from 'rxjs';
import { ColaIngresosService } from 'src/app/core/services/registro-visitas/cola-ingresos.service';
import { uuid } from 'src/app/shared/utils/uuid';
import { logInOutline } from 'ionicons/icons';
import { TerminologiaService } from 'src/app/core/services/terminologia/terminologia.service';
import { AccesoService } from 'src/app/core/services/acceso/acceso.service';


import { formatearRut as formatearRutCorto, normalizarRut, rutValido } from 'src/app/shared/utils/rut';
// ───────────── Utilidades para comparar lo escrito con lo ya registrado ─────────────
const sinAcentos = (t: string) =>
  (t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const rutPlano = (r: string) => (r ?? '').replace(/[^0-9kK]/g, '').toUpperCase();
const patentePlana = (p: string) => (p ?? '').replace(/[^0-9a-zA-Z]/g, '').toUpperCase();
/** "Responsable: luis farias (autorizado)" → "luis farias": al autocompletar se usa el nombre, sin la etiqueta. */
const nombreAutorizador = (t: unknown) =>
  String(t ?? '')
    .replace(/^\s*Responsable:\s*/i, '')
    .replace(/\s*\((autorizado|telefónica|verbal)\)\s*$/i, '')
    .trim();

/** Dos nombres se consideran de la misma persona si uno contiene al otro o comparten 2 palabras. */
function nombresCompatibles(a: string, b: string): boolean {
  const na = sinAcentos(a);
  const nb = sinAcentos(b);
  if (!na || !nb) return true;
  if (na.includes(nb) || nb.includes(na)) return true;
  const ta = na.split(' ');
  const comunes = nb.split(' ').filter((t) => t.length > 1 && ta.includes(t)).length;
  return comunes >= 2;
}

/** Persona que ya ingresó antes (armada con los registros de ingreso existentes). */
interface PersonaPrevia {
  nombre: string;
  rut: string;
  patente: string;
  tipoVehiculo: string;
  tipoVisita: string;
  autorizadoPor: string;
  lugarDestino: string;
  /** Su último ingreso todavía no tiene salida. */
  dentroDesde: string | null;
  /** Su ingreso anterior quedó guardado con un RUT de dígito verificador incorrecto (no se autocompleta). */
  rutInvalido?: boolean;
}

interface Sugerencia {
  titulo: string;
  detalle?: string;
  persona?: PersonaPrevia;
  patente?: string;
  tipoVehiculo?: string;
  valor?: string;
  /** Destino (vivienda) que corresponde a este nombre. */
  destino?: string;
}

/** Espera máxima al registrar antes de devolver el control al guardia. */
export const ESPERA_REGISTRO_MS = 20_000;

type Campo = 'nombre' | 'rut' | 'patente' | 'destino' | 'autorizado';

@Component({
  selector: 'app-registro-visitas',
  standalone: true,
  imports: [UnidadPipe, CommonModule, FormsModule, IonicModule],
  templateUrl: './registro-visitas.component.html',
  styleUrls: ['./registro-visitas.component.scss'],
})
export class RegistroVisitasComponent implements OnInit {
  nombre = '';
  rut = '';
  patente = '';
  tipo_vehiculo = '';
  autorizado_por = '';
  lugar_destino = '';
  tipo_visita: 'visita' | 'delivery' | 'trabajador' | '' = '';
  mensaje = '';
  cargando = false;

  /** El condominio exige autorización previa: se ofrece registrar con la autorización del responsable. */
  exigeAutorizacion = false;
  /** Interruptor "Autorizado": el responsable autorizó de palabra o por teléfono. */
  autorizadoResponsable = false;
  /** Procedimiento del condominio: exige autorización previa para estos tipos de visita. */
  private exigirPrevia = false;
  private tiposExigidos: string[] = [];

  /** Hay un QR escaneado que corresponde a la persona escrita (ya trae su autorización). */
  private get qrCubreIngreso(): boolean {
    const qr = this.sharedQr.getQrData();
    return !!(qr && this.nombre.trim() && nombresCompatibles(qr.nombre_visita, this.nombre));
  }

  /** El mensaje de estado es de éxito (se muestra en verde). */
  get mensajeEsExito(): boolean {
    return /registrado correctamente|registrado con autorizaci|guardado en este equipo/i.test(this.mensaje);
  }

  // ───────────── Otras personas que entran en el mismo vehículo ─────────────
  // Solo nombre y RUT (opcional): comparten la patente, el destino y la autorización de la visita.
  readonly maxAcompanantes = 10;
  acompanantes: { nombre: string; rut: string }[] = [];

  agregarAcompanante() {
    if (this.acompanantes.length >= this.maxAcompanantes) return;
    this.acompanantes.push({ nombre: '', rut: '' });
  }

  quitarAcompanante(i: number) {
    this.acompanantes.splice(i, 1);
  }

  onRutAcompanante(i: number, ev: any) {
    const formateado = formatearRutCorto(ev?.detail?.value ?? '');
    this.acompanantes[i].rut = formateado;
    if (ev?.target && ev.target.value !== formateado) ev.target.value = formateado;
  }

  errorRutAcompanante(i: number): string {
    const r = this.acompanantes[i]?.rut ?? '';
    if (r.replace(/[^0-9kK]/g, '').length < 8) return '';
    return rutValido(r) ? '' : 'RUT no válido: revisa el dígito verificador.';
  }

  trackIndice(i: number) {
    return i;
  }

  /** Mensaje de error si algún acompañante está incompleto o con RUT inválido; si todo bien, vacío. */
  private errorAcompanantes(): string {
    for (const [i, a] of this.acompanantes.entries()) {
      if (a.nombre.trim().length < 3) {
        return `Escribe el nombre del acompañante ${i + 1} (mínimo 3 letras) o quítalo.`;
      }
      if (a.rut.trim() && !rutValido(a.rut)) {
        return `El RUT de ${a.nombre.trim()} no es válido. Revísalo o déjalo en blanco.`;
      }
    }
    return '';
  }

  private acompanantesParaEnviar(): { nombre: string; rut?: string }[] {
    return this.acompanantes.map((a) => ({
      nombre: a.nombre.trim(),
      ...(a.rut.trim() ? { rut: normalizarRut(a.rut) } : {}),
    }));
  }

  /** Suma al historial local a los acompañantes (comparten la patente del vehículo). */
  private sumarAcompanantesAlHistorial(base: any, lista: { nombre: string; rut?: string }[]) {
    for (const a of lista) {
      this.registros.unshift({ ...base, nombre: a.nombre, rut: a.rut ?? '' });
    }
  }

  limpiar() {
    this.resetFormulario();
    this.mensaje = '';
    this.autorizadoResponsable = false;
  }

  /** El interruptor "Autorizado" debe estar en ON para registrar (sin QR que lo autorice). */
  get requiereAutorizado(): boolean {
    if (this.qrCubreIngreso) return false;
    const exigido =
      this.exigirPrevia && (!this.tipo_visita || this.tiposExigidos.includes(this.tipo_visita));
    return exigido || this.exigeAutorizacion;
  }

  constructor(
    private registroService: RegistroVisitasService,
    private authService: AuthService,
    private sharedQr: SharedQrService,
    private casasService: CasasService,
    private accesoService: AccesoService,
    private terminos: TerminologiaService,
    public cola?: ColaIngresosService,
  ) {
    addIcons({ logInOutline });
  }

  // ───────────── Autocompletado con lo ya registrado ─────────────
  /** Personas distintas que ya ingresaron (la más reciente primero). */
  /** Registros ya descargados: se descargan una sola vez al abrir el formulario. */
  private registros: any[] = [];
  private personas: PersonaPrevia[] = [];
  /** Vehículos usados antes, con la persona que los traía. */
  private vehiculos: { patente: string; tipoVehiculo: string; persona: PersonaPrevia }[] = [];
  private destinosPrevios: string[] = [];
  private autorizadosPrevios: string[] = [];
  /** Dirección/número de cada casa → nombres de sus residentes (dueño primero). */
  private casas: { direccion: string; residentes: string[] }[] = [];

  sugerencias: Sugerencia[] = [];
  campoActivo: Campo | null = null;
  /** Texto informativo bajo el formulario (datos tomados de una visita anterior, etc.). */
  aviso = '';

  /** El destino lo completó el nombre escrito en "Autorizado por" (sigue siendo editable). */
  private destinoAuto = false;
  /** Viviendas que coinciden con el nombre escrito en "Autorizado por" (se muestran bajo el destino). */
  destinosPorNombre: string[] = [];

  ngOnInit(): void {
    this.cargarHistorial();
    this.accesoService.configGuardia().subscribe({
      next: (c) => {
        this.aplicarPolitica(!!c.exigir_autorizacion_previa, c.tipos_exigidos ?? []);
        localStorage.setItem(
          this.clavePolitica(),
          JSON.stringify([this.exigirPrevia, this.tiposExigidos]),
        );
      },
      error: () => {
        // sin señal se usa la última conocida; sin ninguna no se guardan ingresos en el equipo
        const copia = JSON.parse(localStorage.getItem(this.clavePolitica()) ?? 'null');
        if (copia) this.aplicarPolitica(copia[0], copia[1]);
      },
    });
    this.casasService.findAll().subscribe({
      next: (casas) => {
        this.casas = (casas ?? []).map((c) => ({
          direccion: c.direccion,
          residentes: [...(c.residentes ?? [])]
            .filter((r) => r.activo !== false)
            .sort((a, b) => Number(b.es_dueno) - Number(a.es_dueno))
            .map((r) => r.nombre),
        }));
      },
      error: () => {
        /* sin permiso o sin conexión: se sugiere solo con el historial */
      },
    });
  }

  /** Sin conocer la política de autorización no se puede decidir qué aceptar sin conexión. */
  private politicaConocida = false;

  private aplicarPolitica(exigir: boolean, tipos: string[]): void {
    this.exigirPrevia = exigir;
    this.tiposExigidos = tipos;
    this.politicaConocida = true;
  }

  private clavePolitica(): string {
    return `sentri_politica:${this.authService.getUser()?.condominio_id}`;
  }

  /**
   * Sin respuesta, el ingreso manual queda en el equipo. Los de QR o con autorización exigida no:
   * necesitan que el servidor los valide antes de dejar entrar.
   */
  private guardarSinConexion(err: any, body: any): boolean {
    const sinRed = err?.name === 'TimeoutError' || [0, 502, 503, 504].includes(err?.status);
    if (!sinRed || !this.politicaConocida || body.id_autorizacion_qr || !this.cola) return false;
    return this.cola.encolar(body);
  }

  private cargarHistorial(): void {
    // Para sugerir bastan los ingresos recientes: bajar todo el historial trababa la pantalla.
    this.registroService.obtenerRegistros(500).subscribe({
      next: (registros) => {
        this.registros = registros ?? [];
        this.indexar(this.registros);
      },
      error: () => {
        /* el formulario funciona igual, solo sin sugerencias */
      },
    });
  }

  /** Arma los índices a partir de los ingresos ya guardados (más recientes primero). */
  private indexar(registros: any[]): void {
    const orden = [...registros].sort(
      (a, b) => new Date(b.fechaHoraIngreso).getTime() - new Date(a.fechaHoraIngreso).getTime(),
    );
    const porPersona = new Map<string, PersonaPrevia>();
    const vistosVeh = new Set<string>();
    this.vehiculos = [];
    const destinos = new Set<string>();
    const autorizados = new Set<string>();

    for (const r of orden) {
      const clave = rutPlano(r.rut) || `n:${sinAcentos(r.nombre)}`;
      if (clave !== 'n:' && !porPersona.has(clave)) {
        // Un RUT guardado con el dígito verificador malo no se vuelve a ofrecer ni a autocompletar
        const rutGuardado = String(r.rut ?? '').trim();
        const rutOk = !!rutGuardado && rutValido(rutGuardado);
        porPersona.set(clave, {
          nombre: r.nombre ?? '',
          rut: rutOk ? rutGuardado : '',
          rutInvalido: !!rutGuardado && !rutOk,
          patente: r.patente ?? '',
          tipoVehiculo: r.tipoVehiculo ?? '',
          tipoVisita: r.tipoVisita ?? '',
          autorizadoPor: nombreAutorizador(r.autorizadoPor),
          lugarDestino: r.lugarDestino ?? '',
          dentroDesde: r.fechaHoraSalida ? null : (r.fechaHoraIngreso ?? null),
        });
      }
      const persona = porPersona.get(clave);
      const pat = patentePlana(r.patente);
      if (persona && pat && !vistosVeh.has(pat)) {
        vistosVeh.add(pat);
        this.vehiculos.push({ patente: r.patente, tipoVehiculo: r.tipoVehiculo ?? '', persona });
      }
      if (r.lugarDestino) destinos.add(String(r.lugarDestino).trim());
      const autorizador = nombreAutorizador(r.autorizadoPor);
      if (autorizador) autorizados.add(autorizador);
    }
    this.personas = [...porPersona.values()].filter((p) => p.nombre || p.rut);
    this.destinosPrevios = [...destinos];
    this.autorizadosPrevios = [...autorizados];
  }

  private personaPorRut(rut: string): PersonaPrevia | undefined {
    const plano = rutPlano(rut);
    return plano.length >= 7 ? this.personas.find((p) => rutPlano(p.rut) === plano) : undefined;
  }

  /** Muestra las sugerencias del campo que el guardia está escribiendo. */
  private sugerir(campo: Campo, texto: string): void {
    this.campoActivo = campo;
    const q = sinAcentos(texto);
    const MAX = 6;
    let lista: Sugerencia[] = [];

    if (campo === 'nombre' && q.length >= 2) {
      const palabras = q.split(' ');
      lista = this.personas
        .filter((p) => palabras.every((w) => sinAcentos(p.nombre).includes(w)))
        .map((p) => ({ titulo: p.nombre, detalle: [p.rut, p.patente].filter(Boolean).join(' · '), persona: p }));
    } else if (campo === 'rut' && rutPlano(texto).length >= 2) {
      const plano = rutPlano(texto);
      lista = this.personas
        .filter((p) => rutPlano(p.rut).startsWith(plano))
        .map((p) => ({ titulo: p.rut, detalle: p.nombre, persona: p }));
    } else if (campo === 'patente' && patentePlana(texto).length >= 2) {
      const plana = patentePlana(texto);
      lista = this.vehiculos
        .filter((v) => patentePlana(v.patente).startsWith(plana))
        .map((v) => ({
          titulo: v.patente,
          detalle: [v.tipoVehiculo, v.persona.nombre].filter(Boolean).join(' · '),
          patente: v.patente,
          tipoVehiculo: v.tipoVehiculo,
          persona: v.persona,
        }));
    } else if (campo === 'destino' && q.length >= 1) {
      const deCasas = this.casas
        .filter((c) => sinAcentos(c.direccion).includes(q))
        .map((c) => ({ titulo: c.direccion, detalle: c.residentes[0], valor: c.direccion }));
      const vistos = new Set(deCasas.map((c) => sinAcentos(c.titulo)));
      const previos = this.destinosPrevios
        .filter((d) => sinAcentos(d).includes(q) && !vistos.has(sinAcentos(d)))
        .map((d) => ({ titulo: d, valor: d }));
      lista = [...deCasas, ...previos];
    } else if (campo === 'autorizado') {
      const casa = this.casas.find((c) => sinAcentos(c.direccion) === sinAcentos(this.lugar_destino));
      const deCasa = (casa?.residentes ?? []).map((n) => ({ titulo: n, detalle: 'Residente', valor: n }));
      const vistos = new Set(deCasa.map((c) => sinAcentos(c.titulo)));
      const deCasaConDestino = deCasa.map((c) => ({ ...c, destino: casa?.direccion }));
      const deOtras = this.casas
        .filter((c) => c !== casa)
        .flatMap((c) => c.residentes.map((n) => ({ titulo: n, detalle: c.direccion, valor: n, destino: c.direccion })))
        .filter((x) => !vistos.has(sinAcentos(x.titulo)));
      deOtras.forEach((x) => vistos.add(sinAcentos(x.titulo)));
      const previos = this.autorizadosPrevios
        .filter((a) => !vistos.has(sinAcentos(a)))
        .map((a) => ({ titulo: a, valor: a }));
      lista = [...deCasaConDestino, ...deOtras, ...previos].filter((x) => !q || sinAcentos(x.titulo).includes(q));
    }
    this.sugerencias = lista.slice(0, MAX);
  }

  /** Viviendas con algún residente cuyo nombre coincide con lo escrito. */
  private casasDeResidente(texto: string): { direccion: string; residente: string }[] {
    const q = sinAcentos(texto);
    if (q.length < 3) return [];
    const palabras = q.split(' ').filter(Boolean);
    const out: { direccion: string; residente: string }[] = [];
    for (const c of this.casas) {
      const r = c.residentes.find((n) => palabras.every((w) => sinAcentos(n).includes(w)));
      if (r) out.push({ direccion: c.direccion, residente: r });
    }
    return out;
  }

  /** Según el nombre de quien autoriza, propone el destino (editable: el responsable puede estar en otro lugar). */
  private autocompletarDestino(texto: string): void {
    const coincidencias = this.casasDeResidente(texto);
    this.destinosPorNombre = [...new Set(coincidencias.map((c) => c.direccion))].slice(0, 6);
    const libre = !this.lugar_destino.trim() || this.destinoAuto;
    if (!libre) return;
    if (this.destinosPorNombre.length === 1) {
      this.lugar_destino = this.destinosPorNombre[0];
      this.destinoAuto = true;
    } else if (this.destinoAuto) {
      this.lugar_destino = '';
      this.destinoAuto = false;
    }
  }

  elegirDestinoPorNombre(direccion: string): void {
    this.lugar_destino = direccion;
    this.destinoAuto = false;
  }

  private valorDe(event: any): string {
    return ((event?.target as HTMLInputElement)?.value ?? '').toString();
  }

  onNombreInput(event: any) {
    this.sugerir('nombre', this.valorDe(event));
  }

  onPatenteInput(event: any) {
    this.sugerir('patente', this.valorDe(event));
  }

  onAutorizadoInput(event: any) {
    const texto = this.valorDe(event);
    this.sugerir('autorizado', texto);
    this.autocompletarDestino(texto);
  }

  onDestinoInput(event: any) {
    // lo que el guardia escribe en el destino manda: ya no se pisa con el nombre
    this.destinoAuto = false;
    this.sugerir('destino', this.valorDe(event));
  }

  enfocar(campo: Campo) {
    const valor =
      campo === 'nombre' ? this.nombre
      : campo === 'rut' ? this.rut
      : campo === 'patente' ? this.patente
      : campo === 'destino' ? this.lugar_destino
      : this.autorizado_por;
    this.sugerir(campo, valor);
  }

  /** Se cierra con un pequeño retraso para que alcance a registrarse el toque en una sugerencia. */
  desenfocar() {
    setTimeout(() => {
      this.campoActivo = null;
      this.sugerencias = [];
    }, 150);
  }

  elegir(s: Sugerencia) {
    const campo = this.campoActivo;
    if (campo === 'nombre' || campo === 'rut') {
      if (s.persona) this.aplicarPersona(s.persona, false);
    } else if (campo === 'patente') {
      this.patente = s.patente ?? this.patente;
      if (s.tipoVehiculo) this.tipo_vehiculo = s.tipoVehiculo;
      if (s.persona && !this.nombre && !this.rut) this.aplicarPersona(s.persona, true);
    } else if (campo === 'destino') {
      this.destinoAuto = false;
      this.lugar_destino = s.valor ?? this.lugar_destino;
      const casa = this.casas.find((c) => sinAcentos(c.direccion) === sinAcentos(this.lugar_destino));
      if (casa?.residentes[0] && !this.autorizado_por.trim()) this.autorizado_por = casa.residentes[0];
    } else if (campo === 'autorizado') {
      this.autorizado_por = s.valor ?? this.autorizado_por;
      this.autocompletarDestino(this.autorizado_por);
      // nombre elegido de la lista: su vivienda pasa al destino si este está vacío o fue automático
      if (s.destino && (!this.lugar_destino.trim() || this.destinoAuto)) {
        this.lugar_destino = s.destino;
        this.destinoAuto = true;
      }
    }
    this.campoActivo = null;
    this.sugerencias = [];
  }

  /**
   * Rellena desde una visita anterior. Todo sigue siendo editable: la persona puede ir a otra casa
   * o venir con otro vehículo. `soloVacios` evita pisar lo que el guardia ya escribió.
   */
  private aplicarPersona(p: PersonaPrevia, soloVacios: boolean) {
    const poner = <K extends 'nombre' | 'rut' | 'patente' | 'tipo_vehiculo' | 'tipo_visita' | 'autorizado_por' | 'lugar_destino'>(
      campo: K,
      valor: string,
      forzar = false,
    ) => {
      if (!valor) return;
      const actual = String(this[campo] ?? '').trim();
      if (forzar || !actual) (this as any)[campo] = valor;
    };
    poner('nombre', p.nombre, !soloVacios);
    poner('rut', p.rut ? formatearRutCorto(p.rut) : '', !soloVacios);
    poner('patente', p.patente);
    poner('tipo_vehiculo', p.tipoVehiculo);
    poner('tipo_visita', p.tipoVisita);
    poner('autorizado_por', p.autorizadoPor);
    poner('lugar_destino', p.lugarDestino);

    this.aviso = p.dentroDesde
      ? `Datos de su última visita (puedes cambiarlos). Atención: figura dentro del ${this.terminos.tipo() === 'empresa' ? 'comunidad' : 'conjunto'} desde ${new Date(p.dentroDesde).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' })} y aún no tiene salida.`
      : 'Datos tomados de su última visita. Puedes cambiarlos si va a otro destino o viene con otro vehículo.';
    if (p.rutInvalido) {
      this.aviso += ' Su RUT quedó mal guardado en esa visita (dígito verificador incorrecto), por eso no se completó: pídeselo de nuevo.';
    }
  }

  /** Un RUT pertenece a una sola persona: si ya existe con otro nombre, no se permite. */
  private conflictoDeRut(): PersonaPrevia | null {
    const existente = this.personaPorRut(this.rut);
    if (existente && !nombresCompatibles(existente.nombre, this.nombre)) return existente;
    return null;
  }

  /** El guardia ya salió del campo RUT: se valida aunque el RUT sea corto (7 dígitos + verificador). */
  rutTocado = false;

  /**
   * Error del RUT del visitante principal, junto al campo. Mientras se escribe un RUT de 8 dígitos el
   * 9.º carácter todavía no llegó, así que con 8 caracteres solo se avisa al salir del campo.
   */
  get errorRutVisitante(): string {
    const largo = (this.rut ?? '').replace(/[^0-9kK]/g, '').length;
    if (largo < 8 || (largo === 8 && !this.rutTocado)) return '';
    return this.validarRut(this.rut) ? '' : 'RUT no válido: revisa el dígito verificador.';
  }

  /**  Formatea el RUT automáticamente al escribir */
  onRutInput(event: any) {
    const value = (event.target as HTMLInputElement).value ?? '';
    this.rutTocado = false;
    this.rut = this.formatearRut(value.toString());
    this.sugerir('rut', this.rut);

    // RUT completo y ya conocido: se completa lo que falte (ingresos repetidos de la misma persona)
    const conocido = this.personaPorRut(this.rut);
    if (conocido) this.aplicarPersona(conocido, true);
    else this.aviso = '';
  }

  /**  Formatear RUT con puntos y guion */
  formatearRut(rut: string): string {
    if (!rut) return '';
    let limpio = rut.replace(/[^0-9kK]/g, '').toUpperCase();
    if (limpio.length <= 1) return limpio;

    let cuerpo = limpio.slice(0, -1);
    let dv = limpio.slice(-1);
    cuerpo = cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `${cuerpo}-${dv}`;
  }

  /**  Valida el formato y dígito verificador */
  validarRut(rut: string): boolean {
    // Misma regla en toda la app: 7 u 8 dígitos y dígito verificador correcto (shared/utils/rut.ts)
    return rutValido(rut);
  }

  /** Clave del envío en curso: se repite al reintentar los mismos datos y cambia si se editan. */
  private envio?: { datos: string; clave: string };

  private claveDe(body: object): string {
    const datos = JSON.stringify(body);
    if (this.envio?.datos !== datos) this.envio = { datos, clave: uuid() };
    return this.envio.clave;
  }

  registrarIngreso() {
  this.mensaje = '';
  this.cargando = true;

  // QR si existe
  const qrData = this.sharedQr.getQrData();
  // Solo se une al QR escaneado si es la misma persona (evita colgarlo de otro ingreso)
  const id_autorizacion_qr =
    qrData && this.nombre.trim() && nombresCompatibles(qrData.nombre_visita, this.nombre)
      ? qrData.autorizacion_id
      : undefined;

  // Validar RUT
  if (this.rut && !this.validarRut(this.rut)) {
    this.mensaje = `El RUT del visitante (${this.rut}) no es válido: revisa el dígito verificador y corrígelo antes de registrar.`;
    this.cargando = false;
    return;
  }

  // Un RUT no puede estar a nombre de dos personas distintas
  const conflicto = this.conflictoDeRut();
  if (conflicto) {
    this.mensaje = `El RUT ${conflicto.rut} ya está registrado a nombre de "${conflicto.nombre}". Corrige el nombre o el RUT.`;
    this.cargando = false;
    return;
  }

  // Los acompañantes necesitan nombre; el RUT es opcional pero, si se escribe, debe ser válido
  const errorAcomp = this.errorAcompanantes();
  if (errorAcomp) {
    this.mensaje = errorAcomp;
    this.cargando = false;
    return;
  }

  // El condominio exige autorización: el interruptor "Autorizado" debe estar en ON
  if (this.requiereAutorizado) {
    if (!this.autorizadoResponsable) {
      this.mensaje = 'Activa "Autorizado" para confirmar que el responsable autorizó el ingreso.';
      this.cargando = false;
      return;
    }
    if (!this.autorizado_por.trim() || !this.lugar_destino.trim() || !this.tipo_visita) {
      this.mensaje = 'Completa "Autorizado por" (nombre del responsable), el lugar o destino y el tipo de visita.';
      this.cargando = false;
      return;
    }
    this.registrarConAutorizacion();
    return;
  }

  // Body enviado al backend
  const registro: any = {
  autorizado_por: this.autorizado_por.trim(),
  lugar_destino: this.lugar_destino.trim(),
  tipo_visita: this.tipo_visita,
};

  if (id_autorizacion_qr) registro.id_autorizacion_qr = id_autorizacion_qr;
  if (this.nombre) registro.nombre = this.nombre.trim();
  if (this.rut) registro.rut = normalizarRut(this.rut); // el backend exige "12345678-5" (sin puntos)
  if (this.patente) registro.patente = this.patente.trim();
  if (this.tipo_vehiculo) registro.tipo_vehiculo = this.tipo_vehiculo.trim();
  const acompanantes = this.acompanantesParaEnviar();
  if (acompanantes.length) registro.acompanantes = acompanantes;

  registro.clave_envio = this.claveDe(registro);
  const anotado = new Date().toISOString();

  this.registroService.crearRegistro(registro).pipe(timeout(ESPERA_REGISTRO_MS)).subscribe({
    next: () => {
      this.mensaje = acompanantes.length
        ? `Ingreso registrado correctamente (con ${acompanantes.length} acompañante${acompanantes.length > 1 ? 's' : ''}).`
        : 'Ingreso registrado correctamente.';
      if (id_autorizacion_qr) this.sharedQr.clearQrData(); // cada QR vale para un solo ingreso
      // Se suma el ingreso a lo ya descargado (sin volver a pedir todo el historial al servidor)
      this.registros.unshift({
        nombre: registro.nombre ?? '',
        rut: registro.rut ?? '',
        patente: registro.patente ?? '',
        tipoVehiculo: registro.tipo_vehiculo ?? '',
        tipoVisita: registro.tipo_visita,
        autorizadoPor: registro.autorizado_por,
        lugarDestino: registro.lugar_destino,
        fechaHoraIngreso: new Date().toISOString(),
        fechaHoraSalida: null,
      });
      this.sumarAcompanantesAlHistorial(this.registros[0], acompanantes);
      this.indexar(this.registros);
      this.resetFormulario();
    },
    error: (err) => {
      console.error('Error al registrar ingreso:', err);
      if (this.guardarSinConexion(err, { ...registro, ingreso_sin_conexion: anotado })) {
        this.resetFormulario();
        this.mensaje = 'Sin señal: ingreso guardado en este equipo. Se enviará solo al recuperarla.';
        this.cargando = false;
        return;
      }
      const detalle = err?.error?.message;
      const texto = Array.isArray(detalle) ? detalle.join(' ') : detalle;
      this.mensaje = this.mensajeFallo(err);
      // 403 por contingencia: el guardia puede registrar con la autorización verbal/telefónica del responsable
      this.exigeAutorizacion =
        err?.status === 403 && /exige solicitar autorizaci/i.test(texto ?? '');
      this.cargando = false;
    },
    complete: () => (this.cargando = false),
  });
}


  /** Sin respuesta del servidor no se sabe si el ingreso alcanzó a guardarse; reintentar no duplica. */
  private mensajeFallo(err: any): string {
    if (err?.name === 'TimeoutError' || err?.status === 0 || err?.status === 504) {
      return 'No se pudo confirmar el ingreso por falta de señal. Los datos siguen en el formulario: sin cambiarlos, vuelve a tocar "Registrar ingreso". No se duplicará.';
    }
    return mensajeError(err, 'Error al registrar el ingreso.');
  }

  /** Registra el ingreso con la autorización del responsable (interruptor "Autorizado"). */
  private registrarConAutorizacion() {
    const body: any = {
      tipo_visita: this.tipo_visita,
      lugar_destino: this.lugar_destino.trim(),
      autorizado_por: this.autorizado_por.trim(),
      canal: 'TELEFONICA', // el guardia llama al responsable para autorizar
    };
    if (this.nombre) body.nombre_visita = this.nombre.trim();
    if (this.rut) body.rut = normalizarRut(this.rut); // el backend exige "12345678-5" (sin puntos)
    if (this.patente) body.patente = this.patente.trim();
    if (this.tipo_vehiculo) body.tipo_vehiculo = this.tipo_vehiculo.trim();
    const acompanantes = this.acompanantesParaEnviar();
    if (acompanantes.length) body.acompanantes = acompanantes;

    body.clave_envio = this.claveDe(body);

    this.registroService.registrarConAutorizacionVerbal(body).pipe(timeout(ESPERA_REGISTRO_MS)).subscribe({
      next: () => {
        this.mensaje = 'Ingreso registrado con autorización del responsable.';
        this.registros.unshift({
          nombre: body.nombre_visita ?? '',
          rut: body.rut ?? '',
          patente: body.patente ?? '',
          tipoVehiculo: body.tipo_vehiculo ?? '',
          tipoVisita: body.tipo_visita,
          autorizadoPor: `Responsable: ${body.autorizado_por} (telefónica)`,
          lugarDestino: body.lugar_destino,
          fechaHoraIngreso: new Date().toISOString(),
          fechaHoraSalida: null,
        });
        this.sumarAcompanantesAlHistorial(this.registros[0], acompanantes);
        this.indexar(this.registros);
        this.exigeAutorizacion = false;
        this.autorizadoResponsable = false;
        this.resetFormulario();
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al registrar con autorización:', err);
        this.mensaje = this.mensajeFallo(err);
        this.cargando = false;
      },
    });
  }

  resetFormulario() {
    this.envio = undefined;
    this.nombre = '';
    this.rut = '';
    this.rutTocado = false;
    this.patente = '';
    this.tipo_vehiculo = '';
    this.autorizado_por = '';
    this.lugar_destino = '';
    this.tipo_visita = '';
    this.acompanantes = [];
    this.aviso = '';
    this.destinoAuto = false;
    this.destinosPorNombre = [];
    this.sugerencias = [];
    this.campoActivo = null;
  }
}
