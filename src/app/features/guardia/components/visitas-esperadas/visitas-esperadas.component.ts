import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TerminologiaService } from 'src/app/core/services/terminologia/terminologia.service';
import { mensajeError } from 'src/app/shared/utils/errores';
import { normalizarRut } from 'src/app/shared/utils/rut';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Observable, timeout } from 'rxjs';
import { ClavesDeEnvio, ESPERA_REGISTRO_MS, sinRespuesta } from 'src/app/shared/utils/envio';
import { QrValidacionService, VisitaEsperada } from 'src/app/core/services/qr-validacion/qr-validacion.service';
import { VisitasEsperadasService } from './visitas-esperadas.service';

/** Aviso al guardia: visitas programadas para hoy, con su hora prevista de llegada. */
@Component({
  selector: 'app-visitas-esperadas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './visitas-esperadas.component.html',
  styleUrls: ['./visitas-esperadas.component.scss'],
})
export class VisitasEsperadasComponent implements OnInit, OnDestroy {
  lista$: Observable<VisitaEsperada[]>;

  /** En empresa no hay locatarios ni QR: el guardia anota y confirma las visitas. */
  get esEmpresa(): boolean {
    return this.terminos.tipo() === 'empresa';
  }

  private claves = new ClavesDeEnvio();
  formAbierto = false;
  ocupado = false;
  error = '';
  nueva = this.visitaVacia();

  constructor(
    private service: VisitasEsperadasService,
    private qr: QrValidacionService,
    private terminos: TerminologiaService,
  ) {
    this.lista$ = this.service.lista$;
  }

  ngOnInit() {
    this.service.iniciar();
  }

  ngOnDestroy() {
    this.service.detener();
  }

  actualizar() {
    this.service.refrescar();
  }

  abrirForm() {
    this.nueva = this.visitaVacia();
    this.error = '';
    this.formAbierto = true;
  }

  anotar() {
    const n = this.nueva;
    if (!n.nombre_visita.trim() || !n.coordinado_con.trim() || !n.lugar_destino.trim() || !n.llegada) {
      this.error = 'Completa nombre, con quién se coordinó, destino y hora.';
      return;
    }
    this.enviar(
      this.qr.anotarTelefonica({
        nombre_visita: n.nombre_visita.trim(),
        coordinado_con: n.coordinado_con.trim(),
        lugar_destino: n.lugar_destino.trim(),
        llegada_desde: new Date(n.llegada).toISOString(),
        ...(n.rut.trim() ? { rut: normalizarRut(n.rut) } : {}),
        ...(n.patente.trim() ? { patente: n.patente.trim() } : {}),
      }),
      'No se pudo anotar la visita.',
    );
  }

  llego(v: VisitaEsperada) {
    if (!confirm(`¿Registrar el ingreso de ${v.nombre_visita}?`)) return;
    const peticion = this.qr.confirmarLlegada(v.id, this.claves.para(v.id)).pipe(timeout(ESPERA_REGISTRO_MS));
    this.enviar(peticion, 'No se pudo registrar el ingreso.', true);
  }

  quitar(v: VisitaEsperada) {
    if (!confirm(`¿Quitar la visita de ${v.nombre_visita}?`)) return;
    this.enviar(this.qr.quitarTelefonica(v.id), 'No se pudo quitar la visita.');
  }

  private enviar(peticion: Observable<unknown>, fallo: string, repetible = false) {
    if (this.ocupado) return;
    this.ocupado = true;
    this.error = '';
    peticion.subscribe({
      next: () => {
        this.ocupado = false;
        this.formAbierto = false;
        this.service.refrescar();
      },
      error: (e) => {
        this.ocupado = false;
        this.error = repetible && sinRespuesta(e)
          ? 'No se pudo confirmar por falta de señal. Vuelve a intentarlo: la llegada no se duplicará.'
          : mensajeError(e, fallo);
      },
    });
  }

  /** Por defecto, ahora (en hora local, como pide el campo datetime-local). */
  private visitaVacia() {
    const d = new Date(Date.now() - new Date().getTimezoneOffset() * 60_000);
    return {
      nombre_visita: '',
      rut: '',
      patente: '',
      coordinado_con: '',
      lugar_destino: '',
      llegada: d.toISOString().slice(0, 16),
    };
  }

  hora(iso?: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  etiqueta(v: VisitaEsperada): string {
    return v.estado_horario === 'dentro'
      ? 'Ahora'
      : v.estado_horario === 'despues'
        ? 'Atrasada'
        : 'Pendiente';
  }

  ahora(lista: VisitaEsperada[]): number {
    return lista.filter((v) => v.estado_horario === 'dentro').length;
  }

  trackId(_: number, v: VisitaEsperada) {
    return v.id;
  }
}
