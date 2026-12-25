import { TestBed } from '@angular/core/testing';
import { Router, UrlTree } from '@angular/router';
import { PUEDE_COMPRAR, soloWebGuard } from './compras';

describe('compras en la app de teléfono', () => {
  const entrar = (puede: boolean) => {
    const inicio = {} as UrlTree;
    TestBed.configureTestingModule({
      providers: [
        { provide: PUEDE_COMPRAR, useValue: puede },
        { provide: Router, useValue: { parseUrl: () => inicio } },
      ],
    });
    const r = TestBed.runInInjectionContext(() => soloWebGuard({} as any, {} as any));
    return { r, inicio };
  };

  it('en la web deja entrar al registro', () => {
    expect(entrar(true).r).toBeTrue();
  });

  it('en el teléfono devuelve al inicio', () => {
    const { r, inicio } = entrar(false);
    expect(r).toBe(inicio);
  });
});
