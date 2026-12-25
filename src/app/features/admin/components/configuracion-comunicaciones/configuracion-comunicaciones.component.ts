import { UnidadPipe } from 'src/app/shared/pipes/unidad.pipe';
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import {
  Canal,
  ComunicacionesService,
  ConfigComunicaciones,
  Mensaje,
  Seguridad,
} from 'src/app/core/services/comunicaciones/comunicaciones.service';
import { AlertasService } from 'src/app/core/services/alertas/alertas.service';
import { AuthService } from 'src/app/core/services/auth/auth.service';
import { environment } from 'src/environments/environment';

type Pestana = 'correo' | 'whatsapp' | 'bandeja';

interface Aviso {
  tipo: 'ok' | 'error';
  texto: string;
}

interface FormCorreo {
  email_activo: boolean;
  smtp_host: string;
  smtp_puerto: number;
  smtp_seguridad: Seguridad;
  smtp_usuario: string;
  smtp_password: string;
  remitente_nombre: string;
  remitente_email: string;
  responder_a: string;
  firma: string;
  imap_activo: boolean;
  imap_host: string;
  imap_puerto: number;
  imap_seguridad: Seguridad;
  imap_usuario: string;
  imap_password: string;
  imap_carpeta: string;
}

interface FormWhatsApp {
  wa_activo: boolean;
  wa_phone_number_id: string;
  wa_business_account_id: string;
  wa_token: string;
  wa_app_secret: string;
  wa_verify_token: string;
  wa_plantilla: string;
  wa_plantilla_idioma: string;
}

/** Panel del administrador: correo (SMTP/IMAP), WhatsApp y bandeja de mensajes. */
@Component({
  selector: 'app-configuracion-comunicaciones',
  standalone: true,
  imports: [UnidadPipe, CommonModule, FormsModule],
  templateUrl: './configuracion-comunicaciones.component.html',
  styleUrls: ['./configuracion-comunicaciones.component.scss'],
})
export class ConfiguracionComunicacionesComponent implements OnInit {
  pestana: Pestana = 'correo';
  readonly pestanas: { id: Pestana; nombre: string }[] = [
    { id: 'correo', nombre: 'Correo' },
    { id: 'whatsapp', nombre: 'WhatsApp' },
    { id: 'bandeja', nombre: 'Bandeja de mensajes' },
  ];

  config: ConfigComunicaciones | null = null;
  correo!: FormCorreo;
  wa!: FormWhatsApp;
  webhookUrl = '';
  /** Operación en curso: bloquea los botones. */
  ocupado = '';
  aviso: Aviso | null = null;

  correoPrueba = '';
  telefonoPrueba = '';

  canal: Canal | '' = '';
  mensajes: Mensaje[] = [];
  total = 0;
  sinLeer = 0;
  abierto: number | null = null;
  respuesta = '';
  redactando = false;
  nuevo = { para: '', asunto: '', texto: '' };

  constructor(
    private api: ComunicacionesService,
    private alertas: AlertasService,
    private auth: AuthService,
  ) {}

  ngOnInit(): void {
    this.correoPrueba = this.auth.getUser()?.email ?? '';
    this.cargar();
  }

  cargar(): void {
    this.ejecutar('cargar', this.api.config(), (c) => this.aplicar(c));
  }

  abrirPestana(p: Pestana): void {
    this.pestana = p;
    this.aviso = null;
    if (p === 'bandeja') this.cargarMensajes();
  }

  // ───────────── correo ─────────────

  usarGmail(): void {
    Object.assign(this.correo, {
      smtp_host: 'smtp.gmail.com',
      smtp_puerto: 587,
      smtp_seguridad: 'STARTTLS',
      imap_host: 'imap.gmail.com',
      imap_puerto: 993,
      imap_seguridad: 'SSL',
      imap_carpeta: 'INBOX',
    });
    this.aviso = {
      tipo: 'ok',
      texto:
        'Datos de Gmail completados. Usa tu dirección como usuario y una "contraseña de aplicación" de Google (no tu clave normal). Luego guarda.',
    };
  }

  ajustarPuertoSmtp(): void {
    this.correo.smtp_puerto = this.correo.smtp_seguridad === 'SSL' ? 465 : 587;
  }

  ajustarPuertoImap(): void {
    this.correo.imap_puerto = this.correo.imap_seguridad === 'SSL' ? 993 : 143;
  }

  guardarCorreo(): void {
    const datos: Record<string, unknown> = { ...this.correo };
    // Contraseña vacía = conservar la guardada
    if (!this.correo.smtp_password) delete datos['smtp_password'];
    if (!this.correo.imap_password) delete datos['imap_password'];
    this.ejecutar('guardar', this.api.guardarCorreo(datos), (c) => {
      this.aplicar(c);
      this.aviso = { tipo: 'ok', texto: 'Configuración de correo guardada.' };
    });
  }

  probarEnvio(): void {
    this.ejecutar('probar', this.api.probarCorreo(this.correoPrueba.trim()), (r) => {
      this.aviso = { tipo: 'ok', texto: r.mensaje };
    });
  }

  probarRecepcion(): void {
    this.ejecutar('probar', this.api.probarEntrada(), (r) => {
      this.aviso = { tipo: 'ok', texto: r.mensaje };
    });
  }

  // ───────────── WhatsApp ─────────────

  guardarWhatsApp(): void {
    const datos: Record<string, unknown> = { ...this.wa };
    for (const campo of ['wa_token', 'wa_app_secret', 'wa_verify_token']) {
      if (!datos[campo]) delete datos[campo];
    }
    this.ejecutar('guardar', this.api.guardarWhatsApp(datos), (c) => {
      this.aplicar(c);
      this.aviso = { tipo: 'ok', texto: 'Configuración de WhatsApp guardada.' };
    });
  }

  probarWhatsApp(): void {
    this.ejecutar('probar', this.api.probarWhatsApp(this.telefonoPrueba.replace(/\s/g, '')), (r) => {
      this.aviso = { tipo: 'ok', texto: r.mensaje };
    });
  }

  copiar(texto: string): void {
    navigator.clipboard?.writeText(texto).then(
      () => (this.aviso = { tipo: 'ok', texto: 'Copiado.' }),
      () => (this.aviso = { tipo: 'error', texto: 'No se pudo copiar: selecciónalo y cópialo a mano.' }),
    );
  }

  // ───────────── bandeja ─────────────

  cargarMensajes(mas = false): void {
    this.ejecutar(
      'bandeja',
      this.api.mensajes(this.canal, mas ? this.mensajes.length : 0),
      (b) => {
        this.mensajes = mas ? [...this.mensajes, ...b.mensajes] : b.mensajes;
        this.total = b.total;
        this.sinLeer = b.sin_leer;
      },
      !mas,
    );
  }

  filtrar(): void {
    this.abierto = null;
    this.cargarMensajes();
  }

  revisarCorreo(): void {
    this.ejecutar('sincronizar', this.api.sincronizar(), (r) => {
      this.cargarMensajes();
      this.aviso = {
        tipo: 'ok',
        texto: r.nuevos ? `Llegaron ${r.nuevos} correo(s) nuevo(s).` : 'No hay correos nuevos.',
      };
    });
  }

  abrir(m: Mensaje): void {
    this.abierto = this.abierto === m.id ? null : m.id;
    this.respuesta = '';
    if (this.abierto && m.direccion === 'ENTRANTE' && !m.leido) {
      this.api.marcarLeido(m.id).subscribe({
        next: () => {
          m.leido = true;
          this.sinLeer = Math.max(0, this.sinLeer - 1);
        },
        error: () => {}, // se volverá a marcar al abrirlo otra vez
      });
    }
  }

  responder(m: Mensaje): void {
    const texto = this.respuesta.trim();
    if (!texto) return;
    this.ejecutar('responder', this.api.responder(m.id, texto), () => {
      this.respuesta = '';
      this.abierto = null;
      this.cargarMensajes();
      this.aviso = { tipo: 'ok', texto: 'Respuesta enviada.' };
    });
  }

  enviarNuevo(): void {
    const { para, asunto, texto } = this.nuevo;
    if (!para.trim() || !asunto.trim() || !texto.trim()) {
      this.aviso = { tipo: 'error', texto: 'Completa destinatario, asunto y mensaje.' };
      return;
    }
    this.ejecutar('enviar', this.api.nuevoCorreo(para.trim(), asunto.trim(), texto), () => {
      this.nuevo = { para: '', asunto: '', texto: '' };
      this.redactando = false;
      this.cargarMensajes();
      this.aviso = { tipo: 'ok', texto: 'Correo enviado.' };
    });
  }

  // ───────────── comunes ─────────────

  private ejecutar<T>(
    operacion: string,
    peticion: Observable<T>,
    alTerminar: (r: T) => void,
    limpiarAviso = true,
  ): void {
    this.ocupado = operacion;
    // Al recargar la bandeja tras enviar se conserva el mensaje de confirmación
    if (limpiarAviso && operacion !== 'bandeja') this.aviso = null;
    peticion.subscribe({
      next: (r) => {
        this.ocupado = '';
        alTerminar(r);
      },
      error: (e) => {
        this.ocupado = '';
        this.aviso = { tipo: 'error', texto: this.alertas.mensajeDeError(e) };
      },
    });
  }

  private aplicar(c: ConfigComunicaciones): void {
    this.config = c;
    const e = c.correo;
    this.correo = {
      email_activo: e.email_activo,
      smtp_host: e.smtp_host ?? '',
      smtp_puerto: e.smtp_puerto,
      smtp_seguridad: e.smtp_seguridad,
      smtp_usuario: e.smtp_usuario ?? '',
      smtp_password: '',
      remitente_nombre: e.remitente_nombre ?? '',
      remitente_email: e.remitente_email ?? '',
      responder_a: e.responder_a ?? '',
      firma: e.firma ?? '',
      imap_activo: e.imap_activo,
      imap_host: e.imap_host ?? '',
      imap_puerto: e.imap_puerto,
      imap_seguridad: e.imap_seguridad,
      imap_usuario: e.imap_usuario ?? '',
      imap_password: '',
      imap_carpeta: e.imap_carpeta,
    };
    const w = c.whatsapp;
    this.wa = {
      wa_activo: w.wa_activo,
      wa_phone_number_id: w.wa_phone_number_id ?? '',
      wa_business_account_id: w.wa_business_account_id ?? '',
      wa_token: '',
      wa_app_secret: '',
      wa_verify_token: '',
      wa_plantilla: w.wa_plantilla ?? '',
      wa_plantilla_idioma: w.wa_plantilla_idioma,
    };
    // Si el servidor no conoce su dirección pública se usa la de la app
    this.webhookUrl = w.webhook_url.startsWith('http')
      ? w.webhook_url
      : `${environment.apiUrl}${w.webhook_url}`;
  }
}
