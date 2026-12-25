import { SharedQrService } from './shared-qr.service';

describe('SharedQrService', () => {
  it('entrega el último QR a quien se suscribe y lo olvida al limpiar', () => {
    const s = new SharedQrService();
    const vistos: unknown[] = [];
    s.setQrData('QR-1');
    s.qrData$.subscribe((d) => vistos.push(d));
    expect(s.getQrData()).toBe('QR-1');
    s.clearQrData();
    expect(vistos).toEqual(['QR-1', null]);
  });
});
