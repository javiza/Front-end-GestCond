import { AfterViewInit, Directive, ElementRef, OnDestroy, Renderer2 } from '@angular/core';

const OJO =
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
  '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
const OJO_TACHADO = OJO.replace('</svg>', '<path d="M3 3l18 18"/></svg>');

/** Agrega a un campo de contraseña el botón (ojo) para mostrarla u ocultarla. */
@Directive({ selector: 'input[appVerPassword]', standalone: true })
export class VerPasswordDirective implements AfterViewInit, OnDestroy {
  private quitarClick?: () => void;

  constructor(
    private readonly el: ElementRef<HTMLInputElement>,
    private readonly r: Renderer2,
  ) {}

  ngAfterViewInit(): void {
    const input = this.el.nativeElement;
    const caja = this.r.createElement('span');
    const boton = this.r.createElement('button');
    this.r.setStyle(caja, 'position', 'relative');
    this.r.setStyle(caja, 'display', 'block');
    this.r.insertBefore(input.parentNode, caja, input);
    this.r.appendChild(caja, input);
    this.r.setStyle(input, 'width', '100%');
    this.r.setStyle(input, 'padding-right', '3rem');

    this.r.setAttribute(boton, 'type', 'button');
    const estilos: Record<string, string> = {
      position: 'absolute',
      top: '50%',
      right: '0.25rem',
      transform: 'translateY(-50%)',
      width: '2.75rem',
      height: '2.75rem',
      display: 'flex',
      'align-items': 'center',
      'justify-content': 'center',
      background: 'transparent',
      border: '0',
      color: 'inherit',
      cursor: 'pointer',
    };
    Object.entries(estilos).forEach(([k, v]) => boton.style.setProperty(k, v));
    this.pintar(boton, false);
    this.quitarClick = this.r.listen(boton, 'click', (e: Event) => {
      e.preventDefault();
      const ver = input.type === 'password';
      input.type = ver ? 'text' : 'password';
      this.pintar(boton, ver);
    });
    this.r.appendChild(caja, boton);
  }

  ngOnDestroy(): void {
    this.quitarClick?.();
  }

  private pintar(boton: HTMLButtonElement, visible: boolean): void {
    boton.innerHTML = visible ? OJO_TACHADO : OJO;
    boton.setAttribute('aria-label', visible ? 'Ocultar contraseña' : 'Mostrar contraseña');
    boton.setAttribute('aria-pressed', String(visible));
  }
}
