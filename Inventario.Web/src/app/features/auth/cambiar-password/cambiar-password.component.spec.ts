import { HttpErrorResponse } from '@angular/common/http';
import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { CambiarPasswordResponse } from '../../../models/usuario.model';
import { UsuarioService } from '../../../core/services/usuario.service';
import { CambiarPasswordComponent } from './cambiar-password.component';

describe('CambiarPasswordComponent', () => {
  let component: CambiarPasswordComponent;
  let fixture: ComponentFixture<CambiarPasswordComponent>;

  const passwordActual = 'ContraseñaActual123';
  const passwordNueva = 'ContraseñaNueva456';

  const respuestaMock: CambiarPasswordResponse = {
    mensaje:
      'Contraseña actualizada correctamente. Inicie sesión nuevamente.',
    id: 4,
    nombreUsuario: 'empleado.prueba',
  };

  const usuarioServiceMock = {
    cambiarPassword: vi.fn(),
  };

  function completarFormulario(): void {
    component.passwordActual.set(passwordActual);
    component.passwordNueva.set(passwordNueva);
    component.confirmarPassword.set(passwordNueva);
  }

  beforeEach(async () => {
    usuarioServiceMock.cambiarPassword.mockReset();
    usuarioServiceMock.cambiarPassword.mockReturnValue(
      of(respuestaMock),
    );

    await TestBed.configureTestingModule({
      imports: [CambiarPasswordComponent],
      providers: [
        {
          provide: UsuarioService,
          useValue: usuarioServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(
      CambiarPasswordComponent,
    );

    component = fixture.componentInstance;

    fixture.componentRef.setInput('usuarioId', 4);
    fixture.detectChanges();
  });

  it('debería crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debería iniciar con las contraseñas vacías', () => {
    expect(component.passwordActual()).toBe('');
    expect(component.passwordNueva()).toBe('');
    expect(component.confirmarPassword()).toBe('');
  });

  it('debería iniciar sin estado de guardado', () => {
    expect(component.isSaving()).toBe(false);
    expect(component.guardadoExitoso()).toBe(false);
  });

  it('debería iniciar sin errores', () => {
    expect(component.errorMessage()).toBeNull();
  });

  it('debería iniciar con el formulario inválido', () => {
    expect(component.formularioValido()).toBe(false);
  });

  it('debería requerir la contraseña actual', () => {
    completarFormulario();
    component.passwordActual.set('');

    expect(component.mensajeValidacion()).toBe(
      'La contraseña actual es obligatoria.',
    );
  });

  it('debería rechazar una contraseña actual compuesta por espacios', () => {
    completarFormulario();
    component.passwordActual.set('   ');

    expect(component.formularioValido()).toBe(false);
  });

  it('debería requerir la nueva contraseña', () => {
    completarFormulario();
    component.passwordNueva.set('');

    expect(component.mensajeValidacion()).toBe(
      'La nueva contraseña es obligatoria.',
    );
  });

  it('debería requerir la confirmación', () => {
    completarFormulario();
    component.confirmarPassword.set('');

    expect(component.mensajeValidacion()).toBe(
      'Debes confirmar la nueva contraseña.',
    );
  });

  it('debería rechazar una contraseña de 11 caracteres', () => {
    completarFormulario();

    const password = 'a'.repeat(11);

    component.passwordNueva.set(password);
    component.confirmarPassword.set(password);

    expect(component.longitudValida()).toBe(false);
    expect(component.formularioValido()).toBe(false);
  });

  it('debería aceptar una contraseña de 12 caracteres', () => {
    completarFormulario();

    const password = 'a'.repeat(12);

    component.passwordNueva.set(password);
    component.confirmarPassword.set(password);

    expect(component.longitudValida()).toBe(true);
    expect(component.formularioValido()).toBe(true);
  });

  it('debería aceptar una contraseña de 128 caracteres', () => {
    completarFormulario();

    const password = 'a'.repeat(128);

    component.passwordNueva.set(password);
    component.confirmarPassword.set(password);

    expect(component.formularioValido()).toBe(true);
  });

  it('debería rechazar una contraseña de 129 caracteres', () => {
    completarFormulario();

    const password = 'a'.repeat(129);

    component.passwordNueva.set(password);
    component.confirmarPassword.set(password);

    expect(component.formularioValido()).toBe(false);
  });

  it('debería rechazar contraseñas que no coinciden', () => {
    completarFormulario();

    component.confirmarPassword.set('OtraContraseña123');

    expect(component.passwordsCoinciden()).toBe(false);
    expect(component.formularioValido()).toBe(false);
  });

  it('debería rechazar una contraseña igual a la actual', () => {
    completarFormulario();

    component.passwordNueva.set(passwordActual);
    component.confirmarPassword.set(passwordActual);

    expect(component.passwordDiferente()).toBe(false);
    expect(component.formularioValido()).toBe(false);
  });

  it('debería aceptar un formulario válido', () => {
    completarFormulario();

    expect(component.longitudValida()).toBe(true);
    expect(component.passwordDiferente()).toBe(true);
    expect(component.passwordsCoinciden()).toBe(true);
    expect(component.formularioValido()).toBe(true);
  });

  it('debería iniciar con las contraseñas ocultas', () => {
    expect(component.mostrarPasswordActual()).toBe(false);
    expect(component.mostrarPasswordNueva()).toBe(false);
    expect(component.mostrarConfirmarPassword()).toBe(false);
  });

  it('debería alternar la visibilidad de la contraseña actual', () => {
    component.togglePasswordActual();

    expect(component.mostrarPasswordActual()).toBe(true);

    component.togglePasswordActual();

    expect(component.mostrarPasswordActual()).toBe(false);
  });

  it('debería alternar la visibilidad de la nueva contraseña', () => {
    component.togglePasswordNueva();

    expect(component.mostrarPasswordNueva()).toBe(true);

    component.togglePasswordNueva();

    expect(component.mostrarPasswordNueva()).toBe(false);
  });

  it('debería alternar la visibilidad de la confirmación', () => {
    component.toggleConfirmarPassword();

    expect(component.mostrarConfirmarPassword()).toBe(true);

    component.toggleConfirmarPassword();

    expect(component.mostrarConfirmarPassword()).toBe(false);
  });

  it('no debería guardar un formulario inválido', () => {
    component.guardar();

    expect(component.intentoGuardar()).toBe(true);

    expect(
      usuarioServiceMock.cambiarPassword,
    ).not.toHaveBeenCalled();
  });

  it('no debería guardar con un identificador inválido', () => {
    fixture.componentRef.setInput('usuarioId', 0);
    completarFormulario();

    component.guardar();

    expect(
      usuarioServiceMock.cambiarPassword,
    ).not.toHaveBeenCalled();

    expect(component.errorMessage()).toBe(
      'No se pudo identificar al usuario autenticado.',
    );
  });

  it('debería enviar los datos correctos al servicio', () => {
    completarFormulario();

    component.guardar();

    expect(
      usuarioServiceMock.cambiarPassword,
    ).toHaveBeenCalledWith(4, {
      passwordActual,
      passwordNueva,
      confirmarPassword: passwordNueva,
    });
  });

  it('debería conservar los espacios de las contraseñas válidas', () => {
    component.passwordActual.set(` ${passwordActual} `);
    component.passwordNueva.set(` ${passwordNueva} `);
    component.confirmarPassword.set(` ${passwordNueva} `);

    component.guardar();

    expect(
      usuarioServiceMock.cambiarPassword,
    ).toHaveBeenCalledWith(4, {
      passwordActual: ` ${passwordActual} `,
      passwordNueva: ` ${passwordNueva} `,
      confirmarPassword: ` ${passwordNueva} `,
    });
  });

  it('debería emitir la respuesta después de guardar', () => {
    const emitir = vi.fn();
    component.guardado.subscribe(emitir);

    completarFormulario();

    component.guardar();

    expect(emitir).toHaveBeenCalledWith(respuestaMock);
    expect(component.guardadoExitoso()).toBe(true);
  });

  it('debería limpiar las contraseñas después de guardar', () => {
    completarFormulario();

    component.guardar();

    expect(component.passwordActual()).toBe('');
    expect(component.passwordNueva()).toBe('');
    expect(component.confirmarPassword()).toBe('');
  });

  it('debería ocultar las contraseñas después de guardar', () => {
    completarFormulario();

    component.togglePasswordActual();
    component.togglePasswordNueva();
    component.toggleConfirmarPassword();

    component.guardar();

    expect(component.mostrarPasswordActual()).toBe(false);
    expect(component.mostrarPasswordNueva()).toBe(false);
    expect(component.mostrarConfirmarPassword()).toBe(false);
  });

  it('debería activar el estado de guardado mientras espera', () => {
    const respuesta = new Subject<CambiarPasswordResponse>();

    usuarioServiceMock.cambiarPassword.mockReturnValue(respuesta);

    completarFormulario();
    component.guardar();

    expect(component.isSaving()).toBe(true);

    respuesta.next(respuestaMock);
    respuesta.complete();

    expect(component.isSaving()).toBe(false);
  });

  it('no debería realizar solicitudes simultáneas', () => {
    const respuesta = new Subject<CambiarPasswordResponse>();

    usuarioServiceMock.cambiarPassword.mockReturnValue(respuesta);

    completarFormulario();

    component.guardar();
    component.guardar();

    expect(
      usuarioServiceMock.cambiarPassword,
    ).toHaveBeenCalledTimes(1);

    respuesta.complete();
  });

  it('no debería volver a guardar después de un cambio exitoso', () => {
    completarFormulario();
    component.guardar();

    completarFormulario();
    component.guardar();

    expect(
      usuarioServiceMock.cambiarPassword,
    ).toHaveBeenCalledTimes(1);
  });

  it('no debería cancelar durante el guardado', () => {
    const respuesta = new Subject<CambiarPasswordResponse>();
    const emitir = vi.fn();

    component.cancelado.subscribe(emitir);

    usuarioServiceMock.cambiarPassword.mockReturnValue(respuesta);

    completarFormulario();
    component.guardar();
    component.cancelar();

    expect(emitir).not.toHaveBeenCalled();

    respuesta.complete();
  });

  it('no debería alternar la visibilidad durante el guardado', () => {
    const respuesta = new Subject<CambiarPasswordResponse>();

    usuarioServiceMock.cambiarPassword.mockReturnValue(respuesta);

    completarFormulario();
    component.guardar();

    component.togglePasswordActual();
    component.togglePasswordNueva();
    component.toggleConfirmarPassword();

    expect(component.mostrarPasswordActual()).toBe(false);
    expect(component.mostrarPasswordNueva()).toBe(false);
    expect(component.mostrarConfirmarPassword()).toBe(false);

    respuesta.complete();
  });

  it('debería emitir el evento de cancelación', () => {
    const emitir = vi.fn();
    component.cancelado.subscribe(emitir);

    component.cancelar();

    expect(emitir).toHaveBeenCalledTimes(1);
  });

  it('debería limpiar el formulario al cancelar', () => {
    completarFormulario();

    component.cancelar();

    expect(component.passwordActual()).toBe('');
    expect(component.passwordNueva()).toBe('');
    expect(component.confirmarPassword()).toBe('');
  });

  it('debería cancelar mediante la tecla Escape', () => {
    const emitir = vi.fn();
    component.cancelado.subscribe(emitir);

    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
      }),
    );

    expect(emitir).toHaveBeenCalledTimes(1);
  });

  it('no debería cancelar mediante Escape durante el guardado', () => {
    const respuesta = new Subject<CambiarPasswordResponse>();
    const emitir = vi.fn();

    component.cancelado.subscribe(emitir);

    usuarioServiceMock.cambiarPassword.mockReturnValue(respuesta);

    completarFormulario();
    component.guardar();

    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
      }),
    );

    expect(emitir).not.toHaveBeenCalled();

    respuesta.complete();
  });

  it('debería manejar una contraseña actual incorrecta', () => {
    usuarioServiceMock.cambiarPassword.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: 'La contraseña actual es incorrecta.',
          }),
      ),
    );

    completarFormulario();
    component.guardar();

    expect(component.errorMessage()).toBe(
      'La contraseña actual es incorrecta.',
    );

    expect(component.isSaving()).toBe(false);
    expect(component.guardadoExitoso()).toBe(false);
  });

  it('debería manejar un mensaje JSON del backend', () => {
    usuarioServiceMock.cambiarPassword.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: {
              mensaje: 'Verifique la contraseña.',
            },
          }),
      ),
    );

    completarFormulario();
    component.guardar();

    expect(component.errorMessage()).toBe(
      'Verifique la contraseña.',
    );
  });

  it('debería manejar un error de conexión', () => {
    usuarioServiceMock.cambiarPassword.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 0 }),
      ),
    );

    completarFormulario();
    component.guardar();

    expect(component.errorMessage()).toBe(
      'No se pudo conectar con el servidor.',
    );
  });

  it('debería manejar una sesión expirada', () => {
    usuarioServiceMock.cambiarPassword.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 401 }),
      ),
    );

    completarFormulario();
    component.guardar();

    expect(component.errorMessage()).toBe(
      'La sesión ha expirado. Inicie sesión nuevamente.',
    );
  });

  it('debería manejar un error de autorización', () => {
    usuarioServiceMock.cambiarPassword.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 403 }),
      ),
    );

    completarFormulario();
    component.guardar();

    expect(component.errorMessage()).toBe(
      'No tiene autorización para realizar esta operación.',
    );
  });

  it('debería manejar un usuario no encontrado', () => {
    usuarioServiceMock.cambiarPassword.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 404 }),
      ),
    );

    completarFormulario();
    component.guardar();

    expect(component.errorMessage()).toBe(
      'No se encontró el usuario.',
    );
  });

  it('debería manejar un conflicto sin mensaje específico', () => {
    usuarioServiceMock.cambiarPassword.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 409 }),
      ),
    );

    completarFormulario();
    component.guardar();

    expect(component.errorMessage()).toBe(
      'Existe un conflicto. Intente nuevamente.',
    );
  });

  it('debería manejar un error interno del servidor', () => {
    usuarioServiceMock.cambiarPassword.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 500 }),
      ),
    );

    completarFormulario();
    component.guardar();

    expect(component.errorMessage()).toBe(
      'No se pudo cambiar la contraseña. Intente nuevamente.',
    );
  });

  it('no debería emitir el evento de guardado ante un error', () => {
    const emitir = vi.fn();
    component.guardado.subscribe(emitir);

    usuarioServiceMock.cambiarPassword.mockReturnValue(
      throwError(() => new Error('Error')),
    );

    completarFormulario();
    component.guardar();

    expect(emitir).not.toHaveBeenCalled();
  });

  it('debería permitir reintentar después de un error', () => {
    usuarioServiceMock.cambiarPassword.mockReturnValue(
      throwError(() => new Error('Error')),
    );

    completarFormulario();
    component.guardar();

    usuarioServiceMock.cambiarPassword.mockReturnValue(
      of(respuestaMock),
    );

    component.guardar();

    expect(component.errorMessage()).toBeNull();
    expect(component.guardadoExitoso()).toBe(true);

    expect(
      usuarioServiceMock.cambiarPassword,
    ).toHaveBeenCalledTimes(2);
  });

  it('debería renderizar el título del modal', () => {
    const titulo = fixture.nativeElement.querySelector('h2');

    expect(titulo.textContent).toContain('Cambiar contraseña');
  });

  it('debería renderizar los tres campos de contraseña', () => {
    const inputs = fixture.nativeElement.querySelectorAll(
      'input[type="password"]',
    );

    expect(inputs.length).toBe(3);
  });

  it('debería mostrar el aviso de cierre de sesiones', () => {
    const aviso = fixture.nativeElement.querySelector(
      '.security-notice',
    );

    expect(aviso.textContent).toContain(
      'se cerrarán todas tus sesiones',
    );
  });

  it('debería mostrar la contraseña actual mediante el botón', () => {
    const boton = fixture.nativeElement.querySelector(
      '[aria-label="Mostrar contraseña actual"]',
    ) as HTMLButtonElement;

    boton.click();
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector(
      '#passwordActual',
    ) as HTMLInputElement;

    expect(input.type).toBe('text');
  });

  it('debería mostrar el error de validación en el formulario', () => {
    component.guardar();
    fixture.detectChanges();

    const error = fixture.nativeElement.querySelector(
      '.alert-error',
    );

    expect(error.textContent).toContain(
      'La contraseña actual es obligatoria.',
    );
  });

it('debería deshabilitar los campos durante el guardado', async () => {
  const respuesta = new Subject<CambiarPasswordResponse>();

  usuarioServiceMock.cambiarPassword.mockReturnValue(respuesta);

  completarFormulario();

  component.guardar();

  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();

  const inputs: HTMLInputElement[] = Array.from(
    fixture.nativeElement.querySelectorAll('input'),
  );

  expect(component.isSaving()).toBe(true);
  expect(inputs.length).toBe(3);
  expect(inputs.every(input => input.disabled)).toBe(true);

  respuesta.complete();
});

  it('debería deshabilitar los botones durante el guardado', () => {
    const respuesta = new Subject<CambiarPasswordResponse>();

    usuarioServiceMock.cambiarPassword.mockReturnValue(respuesta);

    completarFormulario();
    component.guardar();
    fixture.detectChanges();

    const botones: HTMLButtonElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    );

    expect(botones.every(boton => boton.disabled)).toBe(true);

    respuesta.complete();
  });

  it('debería cancelar mediante el botón Cancelar', () => {
    const emitir = vi.fn();
    component.cancelado.subscribe(emitir);

    const boton = fixture.nativeElement.querySelector(
      '.btn-secondary',
    ) as HTMLButtonElement;

    boton.click();

    expect(emitir).toHaveBeenCalledTimes(1);
  });

  it('debería tener los atributos de accesibilidad del modal', () => {
    const modal = fixture.nativeElement.querySelector(
      '[role="dialog"]',
    );

    expect(modal).not.toBeNull();
    expect(modal.getAttribute('aria-modal')).toBe('true');
    expect(modal.getAttribute('aria-labelledby')).toBe(
      'password-modal-title',
    );
  });
});