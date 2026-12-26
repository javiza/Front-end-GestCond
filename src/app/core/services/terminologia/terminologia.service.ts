import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AlertController, ToastController } from '@ionic/angular/standalone';
import { Observable, tap } from 'rxjs';
import { environment } from 'src/environments/environment';

export type TipoUnidad = 'casas' | 'departamentos' | 'empresa';

export interface EstadoTerminologia {
  /** null = el administrador todavía no eligió. */
  tipo: TipoUnidad | null;
  configurado: boolean;
  cambios_usados: number;
  cambios_restantes: number;
  max_cambios: number;
}

interface Vocabulario {
  singular: string;
  plural: string;
  /** Género gramatical, para ajustar artículos y adjetivos ("la casa" → "el departamento"). */
  genero: 'f' | 'm';
  /** Texto para mostrar en las opciones. */
  etiqueta: string;
  /** Ejemplo de cómo se identifica una unidad (lo que antes era la "dirección" de la casa). */
  ejemplo: string;
}

export const OPCIONES_UNIDAD: { valor: TipoUnidad; etiqueta: string }[] = [
  { valor: 'casas', etiqueta: 'Condominio' },
  { valor: 'departamentos', etiqueta: 'Edificio' },
  { valor: 'empresa', etiqueta: 'Empresa' },
];

const VOCABULARIO: Record<TipoUnidad, Vocabulario> = {
  casas: { singular: 'casa', plural: 'casas', genero: 'f', etiqueta: 'Condominio', ejemplo: 'Los Lirios 123' },
  departamentos: { singular: 'departamento', plural: 'departamentos', genero: 'm', etiqueta: 'Edificio', ejemplo: '304' },
  empresa: { singular: 'destino', plural: 'destinos', genero: 'm', etiqueta: 'Empresa', ejemplo: 'Recepción' },
};

const DET_MASCULINO: Record<string, string> = {
  la: 'el', las: 'los', una: 'un', unas: 'unos', esta: 'este', estas: 'estos',
  esa: 'ese', esas: 'esos', otra: 'otro', otras: 'otros', ninguna: 'ningún', cada: 'cada',
};

/**
 * Detecta "casa/casas/vivienda/viviendas" como palabra completa (no dentro de identificadores,
 * rutas ni palabras más largas), con su artículo y un posible adjetivo ("casas nuevas").
 *  1: carácter previo · 2: artículo completo · 3: preposición (de/a) · 4: artículo
 *  5: sustantivo · 6: adjetivo que concuerda en género
 */
const RE_UNIDAD =
  /(^|[^\p{L}\d_/-])((?:(de|a)\s+)?(la|las|una|unas|esta|estas|esa|esas|otra|otras|ninguna|cada)\s+)?(casas?|viviendas?)(?![\p{L}\d_/-])(\s+(?:nuev|registrad|cread|seleccionad|asignad|elegid|mism|eliminad|actualizad)(?:as?))?/giu;

/**
 * En habitaciones y departamentos no existe una "dirección" con calle: se identifica por número.
 * Estas expresiones solo tocan frases que nombran la unidad ("dirección de la casa", "dirección casa"),
 * así la dirección del condominio y otros textos no se alteran.
 */
const RE_DIRECCION_UNIDAD =
  /(?:\b(de\s+)?(la|una|esta)\s+)?\bdirecci[oó]n(?:\s+(?:de\s+(?:la|su|esta|cada)|del))?\s+(?:casa|vivienda)\b/gi;
const ARTICULO_MASCULINO: Record<string, string> = { la: 'el', una: 'un', esta: 'este' };
const RE_DIRECCIONES_UNIDAD = /\bdirecciones\s+de\s+(?:las|sus)\s+(?:casas|viviendas)\b/gi;
const RE_DOMICILIO = /\bdomicilio\b/gi;
const RE_AYUDA_DIRECCION =
  /Calle, avenida o pasaje más el número de la (?:casa|vivienda) \(no la dirección del recinto\)\./g;
const RE_EJEMPLO_CASA = /Los Lirios 123/g;

function conMayuscula(original: string, nuevo: string): string {
  return original[0] === original[0].toUpperCase() ? nuevo[0].toUpperCase() + nuevo.slice(1) : nuevo;
}

/** Solo para empresas: "condominio" → "empresa" (cambia de género), "residente" → "colaborador". */
const RE_ORGANIZACION =
  /(^|[^\p{L}\d_/-])((?:(de|a)\s+)?(el|los|un|unos|este|estos|ese|esos|otro|otros|ningún)\s+|(del|al)\s+)?(condominios?|conjuntos?\s+habitacional(?:es)?)(?![\p{L}\d_/-])(\s+(?:nuev|registrad|cread|seleccionad|asignad|elegid|mism|eliminad|actualizad|preparad|pausad)(?:os?))?/giu;
const RE_RESIDENTE = /(^|[^\p{L}\d_/-])(residentes?|locatarios?)(?![\p{L}\d_/-])/giu;
const RE_ENCARGADO = /(^|[^\p{L}\d_/-])(dueños?|propietarios?)(?![\p{L}\d_/-])/giu;
const RE_FAMILIAR = /(^|[^\p{L}\d_/-])(familiar(?:es)?)(?![\p{L}\d_/-])/giu;
const RE_PARENTESCO = /(^|[^\p{L}\d_/.-])(parentesco)(?![\p{L}\d_/-])/giu;
const DET_FEMENINO: Record<string, string> = {
  el: 'la', los: 'las', un: 'una', unos: 'unas', este: 'esta', estos: 'estas',
  ese: 'esa', esos: 'esas', otro: 'otra', otros: 'otras', ningún: 'ninguna',
};

/** Solo para empresas: "delivery" → "encomienda" (femenino) y "conjunto" → "recinto". */
const RE_DELIVERY =
  /(^|[^\p{L}\d_/.-])((?:(de|a)\s+)?(el|los|un|unos|este|estos|ese|esos)\s+|(del|al)\s+)?(delivery|deliveries)(?![\p{L}\d_/-])/giu;
const RE_CONJUNTO = /(^|[^\p{L}\d_/.-])(?<!\ben\s)(conjuntos?)(?![\p{L}\d_/-])(?!\s+habitacional)/giu;

function traducirDelivery(
  _m: string,
  previo: string,
  articuloCompleto: string | undefined,
  prep: string | undefined,
  articulo: string | undefined,
  contraccion: string | undefined,
  sustantivo: string,
): string {
  let salida = previo;
  if (articuloCompleto) {
    const det = contraccion
      ? contraccion.toLowerCase() === 'del' ? 'de la' : 'a la'
      : `${prep ? prep.toLowerCase() + ' ' : ''}${DET_FEMENINO[articulo!.toLowerCase()]}`;
    salida += igualarMayusculas(articuloCompleto.trim(), det) + ' ';
  }
  return salida + igualarMayusculas(sustantivo, /ies$/i.test(sustantivo) ? 'encomiendas' : 'encomienda');
}

function traducirOrganizacion(texto: string): string {
  return texto
    .replace(RE_DELIVERY, traducirDelivery)
    .replace(RE_CONJUNTO, (_m: string, previo: string, p: string) =>
      previo + igualarMayusculas(p, /s$/i.test(p) ? 'recintos' : 'recinto'),
    )
    .replace(
      RE_ORGANIZACION,
      (
        _m: string,
        previo: string,
        articuloCompleto: string | undefined,
        prep: string | undefined,
        articulo: string | undefined,
        contraccion: string | undefined,
        sustantivo: string,
        adjetivo: string | undefined,
      ) => {
        const plural = /s$/i.test(sustantivo.split(/\s+/)[0]);
        let salida = previo;
        if (articuloCompleto) {
          const det = contraccion
            ? contraccion.toLowerCase() === 'del' ? 'de la' : 'a la'
            : `${prep ? prep.toLowerCase() + ' ' : ''}${DET_FEMENINO[articulo!.toLowerCase()]}`;
          salida += igualarMayusculas(articuloCompleto.trim(), det) + ' ';
        }
        salida += igualarMayusculas(sustantivo, plural ? 'empresas' : 'empresa');
        if (adjetivo) salida += adjetivo.replace(/o(s?)$/i, 'a$1');
        return salida;
      },
    )
    .replace(RE_RESIDENTE, (_m: string, previo: string, p: string) =>
      previo + igualarMayusculas(p, /s$/i.test(p) ? 'colaboradores' : 'colaborador'),
    )
    .replace(RE_FAMILIAR, (_m: string, previo: string, p: string) =>
      previo + igualarMayusculas(p, /es$/i.test(p) ? 'integrantes' : 'integrante'),
    )
    .replace(RE_PARENTESCO, (_m: string, previo: string, p: string) => previo + igualarMayusculas(p, 'cargo'))
    .replace(RE_ENCARGADO, (_m: string, previo: string, p: string) =>
      previo + igualarMayusculas(p, /s$/i.test(p) ? 'encargados' : 'encargado'),
    );
}

const claveCache = 'sentri_tipo_unidad';

function igualarMayusculas(original: string, nuevo: string): string {
  if (original.length > 1 && original === original.toUpperCase()) return nuevo.toUpperCase();
  if (original[0] === original[0].toUpperCase()) return nuevo[0].toUpperCase() + nuevo.slice(1);
  return nuevo;
}

/**
 * Nombre que el administrador eligió para sus unidades (casas, departamentos o, en una empresa,
 * destinos). `t()` reemplaza ese nombre en cualquier texto; el resto de la app lo usa a
 * través del pipe `unidad` y de las alertas/avisos, que lo aplican solos.
 */
@Injectable({ providedIn: 'root' })
export class TerminologiaService {
  private http = inject(HttpClient);
  private alertCtrl = inject(AlertController);
  private apiUrl = `${environment.apiUrl}/condominio/terminologia`;

  /** Tipo vigente. Antes de que el administrador elija (o sin sesión) se muestra "casas". */
  readonly tipo = signal<TipoUnidad | null>(this.leerCache());
  readonly estado = signal<EstadoTerminologia | null>(null);

  private preguntando = false;

  /** Vocabulario vigente (singular/plural en minúscula). */
  get vocab(): Vocabulario {
    return VOCABULARIO[this.tipo() ?? 'casas'];
  }

  // ───────────────────────────── API ─────────────────────────────

  cargar(): Observable<EstadoTerminologia> {
    return this.http.get<EstadoTerminologia>(this.apiUrl).pipe(tap((e) => this.aplicar(e)));
  }

  guardar(tipo: TipoUnidad): Observable<EstadoTerminologia> {
    return this.http.put<EstadoTerminologia>(this.apiUrl, { tipo }).pipe(tap((e) => this.aplicar(e)));
  }

  /** Al cerrar sesión se olvida la elección: otro condominio podría ingresar en el mismo equipo. */
  limpiar(): void {
    try {
      localStorage.removeItem(claveCache);
    } catch {
      /* sin almacenamiento disponible */
    }
    this.tipo.set(null);
    this.estado.set(null);
  }

  /** Refresca la app para que todos los textos queden con el nombre nuevo de inmediato. */
  recargarApp(): void {
    window.location.reload();
  }

  private aplicar(e: EstadoTerminologia): void {
    this.estado.set(e);
    this.tipo.set(e.tipo);
    try {
      if (e.tipo) localStorage.setItem(claveCache, e.tipo);
      else localStorage.removeItem(claveCache);
    } catch {
      /* sin almacenamiento disponible */
    }
  }

  private leerCache(): TipoUnidad | null {
    try {
      const v = localStorage.getItem(claveCache);
      return v === 'casas' || v === 'departamentos' || v === 'empresa' ? v : null;
    } catch {
      return null;
    }
  }

  // ─────────────────── Primera vez del administrador ───────────────────

  /**
   * Si el condominio aún no eligió, muestra una alerta que no se puede cerrar sin elegir.
   * Al confirmar se guarda y se recarga la app. Devuelve true si mostró la alerta.
   */
  async preguntarSiFalta(): Promise<boolean> {
    if (this.preguntando) return false;
    let estado: EstadoTerminologia;
    try {
      estado = await new Promise<EstadoTerminologia>((ok, fail) =>
        this.cargar().subscribe({ next: ok, error: fail }),
      );
    } catch {
      return false; // sin conexión o sin permisos: no se bloquea la pantalla
    }
    if (estado.configurado) return false;

    this.preguntando = true;
    const alerta = await this.alertCtrl.create({
      header: '¿Para qué usarás Registeria?',
      message:
        'Elige el tipo de recinto: "Condominio" (casas), "Edificio" (departamentos) o "Empresa" (las visitas se asignan a destinos). ' +
        'La aplicación adaptará sus textos a tu elección. En una empresa solo ingresan administradores y guardias. ' +
        `Después solo podrás cambiarlo ${estado.max_cambios} veces.`,
      backdropDismiss: false,
      keyboardClose: false,
      inputs: OPCIONES_UNIDAD.map((o) => ({
        type: 'radio' as const,
        label: o.etiqueta,
        value: o.valor,
      })),
      buttons: [
        {
          text: 'Confirmar',
          handler: (valor: TipoUnidad | undefined) => {
            if (!valor) return false; // no se cierra hasta elegir una opción
            this.guardarYRecargar(valor);
            return true;
          },
        },
      ],
    });
    await alerta.present();
    await alerta.onDidDismiss();
    this.preguntando = false;
    return true;
  }

  private guardarYRecargar(tipo: TipoUnidad): void {
    this.guardar(tipo).subscribe({
      next: () => this.recargarApp(),
      error: async () => {
        this.preguntando = false;
        const err = await this.alertCtrl.create({
          header: 'No se pudo guardar',
          message: 'Intenta nuevamente.',
          buttons: ['Aceptar'],
        });
        await err.present();
        await err.onDidDismiss();
        void this.preguntarSiFalta();
      },
    });
  }

  // ───────────────────────────── Traducción ─────────────────────────────

  /** Reemplaza "casa(s)"/"vivienda(s)" por el nombre elegido, cuidando artículos y género. */
  t(texto: string | null | undefined): string {
    if (!texto) return texto ?? '';
    const tipo = this.tipo();
    if (!tipo || tipo === 'casas') return texto;
    const v = VOCABULARIO[tipo];

    // En una empresa la unidad se identifica por su nombre, no por un número
    const identificador = tipo === 'empresa' ? 'nombre' : 'número';

    // Primero la "dirección"/"domicilio" de la unidad → "número de departamento/habitación"
    texto = texto
      .replace(
        RE_AYUDA_DIRECCION,
        () => `Escribe el ${tipo === 'empresa' ? 'nombre' : 'número o nombre'} ${v.genero === 'm' ? 'del' : 'de la'} ${v.singular} (por ejemplo, ${tipo === 'empresa' ? 'Recepción o Bodega 2' : `${v.ejemplo} o Torre A ${v.ejemplo}`}).`,
      )
      .replace(RE_DIRECCION_UNIDAD, (m: string, de: string | undefined, art: string | undefined) => {
        // "la dirección de la casa" → "el número de departamento" (el artículo pasa a masculino)
        const det = art ? ARTICULO_MASCULINO[art.toLowerCase()] : '';
        const prefijo = art ? `${de && det === 'el' ? 'del' : (de ?? '') + det} ` : '';
        return conMayuscula(m, `${prefijo}${identificador} de ${v.singular}`);
      })
      .replace(RE_DIRECCIONES_UNIDAD, (m) => conMayuscula(m, `${identificador}s de ${v.plural}`))
      .replace(RE_DOMICILIO, (m) => conMayuscula(m, `${identificador} de ${v.singular}`))
      .replace(RE_EJEMPLO_CASA, v.ejemplo);

    const traducido = texto.replace(
      RE_UNIDAD,
      (
        _m: string,
        previo: string,
        articuloCompleto: string | undefined,
        prep: string | undefined,
        articulo: string | undefined,
        sustantivo: string,
        adjetivo: string | undefined,
      ) => {
        const plural = /s$/i.test(sustantivo);
        const nuevo = igualarMayusculas(sustantivo, plural ? v.plural : v.singular);
        let salida = previo;

        if (articuloCompleto && articulo) {
          if (v.genero === 'f') {
            salida += articuloCompleto; // "la habitación": el artículo no cambia
          } else {
            const art = articulo.toLowerCase();
            const masc = DET_MASCULINO[art] ?? art;
            let det: string;
            if (prep && art === 'la') det = prep.toLowerCase() === 'de' ? 'del' : 'al';
            else if (prep) det = `${prep} ${masc}`;
            else det = masc;
            // conserva la mayúscula inicial de lo que había
            const primera = (prep ?? articulo)[0];
            det = primera === primera.toUpperCase() ? det[0].toUpperCase() + det.slice(1) : det;
            salida += det + ' ';
          }
        }

        salida += nuevo;

        if (adjetivo) {
          salida += v.genero === 'm' ? adjetivo.replace(/a(s?)$/i, 'o$1') : adjetivo;
        }
        return salida;
      },
    );
    return tipo === 'empresa' ? traducirOrganizacion(traducido) : traducido;
  }

  /**
   * Evita que `t()` cambie una palabra que se debe mostrar tal cual (p. ej. cuando se nombra la
   * opción "Casas" en el mensaje de confirmación). Inserta un espacio invisible dentro de la palabra.
   */
  protegido(texto: string): string {
    return texto.replace(
      /\b(c|v|r|d|p|f|l)(asas?|iviendas?|ondominios?|esidentes?|ocatarios?|ueños?|ropietarios?|amiliar(?:es)?)(?![\p{L}])/giu,
      (_m, inicial: string, resto: string) => inicial + '\u200B' + resto,
    );
  }

  /** Nombre en minúscula: "casa" / "departamento" / "destino". */
  get singular(): string {
    return this.vocab.singular;
  }

  /** Nombre en plural y minúscula. */
  get plural(): string {
    return this.vocab.plural;
  }

  /** Aplica `t()` a las alertas y avisos de la app (incluidos los que arman otros componentes). */
  instalarTraduccionEnAvisos(toastCtrl: ToastController, alertCtrl: AlertController): void {
    const envolver = <T extends { create: (o: any) => Promise<any> }>(ctrl: T) => {
      if ((ctrl as any).__terminologia) return;
      const original = ctrl.create.bind(ctrl);
      ctrl.create = (opciones: any) => {
        if (opciones) {
          const traducida = { ...opciones };
          for (const campo of ['header', 'subHeader', 'message']) {
            if (typeof traducida[campo] === 'string') traducida[campo] = this.t(traducida[campo]);
          }
          if (Array.isArray(traducida.buttons)) {
            traducida.buttons = traducida.buttons.map((b: any) =>
              typeof b === 'string' ? this.t(b) : b && typeof b.text === 'string' ? { ...b, text: this.t(b.text) } : b,
            );
          }
          opciones = traducida;
        }
        return original(opciones);
      };
      (ctrl as any).__terminologia = true;
    };
    envolver(toastCtrl);
    envolver(alertCtrl);

    // confirm() nativo (varias pantallas lo usan para preguntar antes de eliminar)
    const w = window as any;
    if (!w.__terminologiaConfirm) {
      const confirmOriginal = window.confirm.bind(window);
      window.confirm = (mensaje?: string) => confirmOriginal(this.t(mensaje));
      w.__terminologiaConfirm = true;
    }
  }
}
