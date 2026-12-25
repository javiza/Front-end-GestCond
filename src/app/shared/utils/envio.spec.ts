import { ClavesDeEnvio, sinRespuesta } from './envio';

describe('Claves de envío', () => {
  it('repite la clave al reintentar y la cambia con otros datos o tras el éxito', () => {
    const claves = new ClavesDeEnvio();
    const primera = claves.para({ id: 1, nombre: 'Ana' });
    expect(claves.para({ id: 1, nombre: 'Ana' })).toBe(primera);
    expect(claves.para({ id: 1, nombre: 'Pedro' })).not.toBe(primera);
    claves.olvidar({ id: 1, nombre: 'Ana' });
    expect(claves.para({ id: 1, nombre: 'Ana' })).not.toBe(primera);
  });

  it('distingue la falta de respuesta de un rechazo del servidor', () => {
    expect(sinRespuesta({ name: 'TimeoutError' })).toBeTrue();
    expect(sinRespuesta({ status: 0 })).toBeTrue();
    expect(sinRespuesta({ status: 409 })).toBeFalse();
  });
});
