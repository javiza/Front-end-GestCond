import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { TerminologiaService } from 'src/app/core/services/terminologia/terminologia.service';
import { IngresoUsuarioComponent } from './ingreso-usuario.component';

describe('IngresoUsuarioComponent', () => {
  let usuarios: any;
  let alertas: any;
  let c: IngresoUsuarioComponent;

  beforeEach(() => {
    usuarios = jasmine.createSpyObj('Usuarios', ['findAll', 'create', 'update', 'remove']);
    usuarios.findAll.and.returnValue(of([]));
    usuarios.create.and.returnValue(of({}));
    usuarios.update.and.returnValue(of({}));
    usuarios.remove.and.returnValue(of(undefined));
    alertas = jasmine.createSpyObj('Alertas', ['advertencia', 'exito', 'error', 'confirmar']);
    TestBed.configureTestingModule({
      providers: [{ provide: TerminologiaService, useValue: { tipo: () => 'casa' } }],
    });
    c = TestBed.runInInjectionContext(() => new IngresoUsuarioComponent(usuarios, alertas));
  });

  const llenar = () =>
    Object.assign(c, { aceptaDatos: true, nombre: ' Ana ', rut: '11.111.111-1', email: 'ana@x.cl', password: 'Clave.123' });

  it('no crea sin la aceptación de datos personales', async () => {
    llenar();
    c.aceptaDatos = false;
    await c.ingresarUsuario();
    expect(c.intentoSinAceptar).toBeTrue();
    expect(usuarios.create).not.toHaveBeenCalled();
  });

  it('rechaza RUT, correo y contraseña inválidos', async () => {
    for (const malo of [{ rut: '11111111-2' }, { email: 'ana' }, { password: 'corta' }, { password: '' }]) {
      llenar();
      Object.assign(c, malo);
      await c.ingresarUsuario();
    }
    expect(usuarios.create).not.toHaveBeenCalled();
  });

  it('crea un administrador con los datos limpios', async () => {
    llenar();
    await c.ingresarUsuario();
    expect(usuarios.create).toHaveBeenCalledWith({
      nombre: 'Ana', email: 'ana@x.cl', rol: 'administrador', rut: '11111111-1', password: 'Clave.123',
    });
    expect(c.nombre).toBe('');
  });

  it('al editar sin contraseña no la envía', async () => {
    c.editarUsuario({ id: 7, nombre: 'Ana', email: 'ana@x.cl', rut: '11111111-1' } as any);
    await c.ingresarUsuario();
    expect('password' in usuarios.update.calls.mostRecent().args[1]).toBeFalse();
  });

  it('solo lista administradores', async () => {
    usuarios.findAll.and.returnValue(of([{ rol: 'administrador', nombre: 'A' }, { rol: 'guardia', nombre: 'G' }]));
    await c.cargarUsuarios();
    expect(c.usuarios.map((u) => u.nombre)).toEqual(['A']);
  });

  it('elimina solo si se confirma', async () => {
    alertas.confirmar.and.resolveTo(false);
    await c.eliminarUsuario({ id: 7, nombre: 'Ana' } as any);
    expect(usuarios.remove).not.toHaveBeenCalled();
    alertas.confirmar.and.resolveTo(true);
    await c.eliminarUsuario({ id: 7, nombre: 'Ana' } as any);
    expect(usuarios.remove).toHaveBeenCalledWith(7);
  });
});
