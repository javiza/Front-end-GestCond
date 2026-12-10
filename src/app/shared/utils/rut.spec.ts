import { formatearRut, normalizarRut, rutValido } from './rut';
import { RegistrarEmpresasComponent } from '../../features/admin/components/registrar-empresas/registrar-empresas.component';
import { IngresoUsuarioComponent } from '../../features/admin/components/ingreso-usuario/ingreso-usuario.component';
import { RegistrarPersonalComponent } from '../../features/admin/components/registrar-personal/registrar-personal.component';
import { RegistroGuardiaComponent } from '../../features/admin/components/registro-guardia/registro-guardia.component';
import { RegistroVisitasComponent } from '../../features/guardia/components/registro-visitas/registro-visitas.component';

describe('RUT', () => {
  it('rutValido acepta RUT correctos (incluida la K) y rechaza el dígito mal o el largo absurdo', () => {
    expect(rutValido('10.528.943-K')).toBeTrue();
    expect(rutValido('15856137-9')).toBeTrue();
    expect(rutValido('15.856.137-3')).toBeFalse();
    expect(rutValido('1-9')).toBeFalse();
    expect(rutValido('')).toBeFalse();
  });

  it('normalizar y formatear son coherentes', () => {
    expect(normalizarRut('15.856.137-9')).toBe('15856137-9');
    expect(formatearRut('158561379')).toBe('15.856.137-9');
  });

  // Todos los formularios aplican la misma regla (antes cada uno tenía su copia, y algunos aceptaban "1-9").
  const formularios: [string, { prototype: { validarRut(rut: string): boolean } }][] = [
    ['registrar empresas', RegistrarEmpresasComponent],
    ['ingreso usuario', IngresoUsuarioComponent],
    ['registrar personal', RegistrarPersonalComponent],
    ['registro guardia', RegistroGuardiaComponent],
    ['registro visitas', RegistroVisitasComponent],
  ];
  for (const [nombre, clase] of formularios) {
    it(`validarRut de "${nombre}" usa la regla común`, () => {
      const validar = (r: string) => clase.prototype.validarRut.call({}, r);
      expect(validar('10.528.943-K')).toBeTrue();
      expect(validar('15.856.137-9')).toBeTrue();
      expect(validar('15.856.137-3')).toBeFalse();
      expect(validar('1-9')).toBeFalse();
      expect(validar('')).toBeFalse();
    });
  }
});
