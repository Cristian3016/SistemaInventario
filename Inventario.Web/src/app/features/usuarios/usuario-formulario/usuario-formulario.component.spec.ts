import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  Usuario,
  UsuarioResponse,
} from '../../../models/usuario.model';
import { UsuarioService } from '../../../core/services/usuario.service';
import { UsuarioFormularioComponent } from './usuario-formulario.component';

describe('UsuarioFormularioComponent', () => {
  let component: UsuarioFormularioComponent;
  let fixture: ComponentFixture<UsuarioFormularioComponent>;

  const usuarioMock: Usuario = {
    id: 4,
    nombre: 'Empleado',
    apellido: 'Prueba',
    nombreUsuario: 'empleado.prueba',
    email: 'empleado.prueba@example.com',
    activo: true,
    fechaCreacion: '2026-12-14T14:07:30Z',
    ultimoAcceso: null,
  };

  const datosValidos = {
    nombre: 'Empleado',
    apellido: 'Prueba',
    nombreUsuario: 'empleado.prueba',
    email: 'empleado.prueba@example.com',
    password: 'EmpleadoPrueba2026!',
  };

  const respuestaCreacion: UsuarioResponse = {
    ...usuarioMock,
    mensaje: 'Usuario registrado correctamente.',
  };

  const respuestaEdicion: UsuarioResponse = {
    ...usuarioMock,
    nombre: 'Empleado Actualizado',
    mensaje: 'Usuario actualizado correctamente.',
  };

  const usuarioServiceMock = {
    crearUsuario: vi.fn(),
    actualizarUsuario: vi.fn(),
  };

  beforeEach(async () => {
    usuarioServiceMock.crearUsuario.mockReset();
    usuarioServiceMock.actualizarUsuario.mockReset();

    usuarioServiceMock.crearUsuario.mockReturnValue(
      of(respuestaCreacion),
    );

    usuarioServiceMock.actualizarUsuario.mockReturnValue(
      of(respuestaEdicion),
    );

    await TestBed.configureTestingModule({
      imports: [UsuarioFormularioComponent],
      providers: [
        {
          provide: UsuarioService,
          useValue: usuarioServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UsuarioFormularioComponent);
    component = fixture.componentInstance;
  });

  function iniciarCreacion(): void {
    fixture.detectChanges();
  }

  function iniciarEdicion(): void {
    fixture.componentRef.setInput('usuario', usuarioMock);
    fixture.detectChanges();
  }

  function completarFormulario(): void {
    component.form.setValue(datosValidos);
  }

  describe('inicialización', () => {
    it('debería crear el componente', () => {
      iniciarCreacion();

      expect(component).toBeTruthy();
    });

    it('debería iniciar en modo creación', () => {
      iniciarCreacion();

      expect(component.esEdicion()).toBe(false);
      expect(component.titulo()).toBe('Nuevo usuario');
    });

    it('debería iniciar con el formulario vacío', () => {
      iniciarCreacion();

      expect(component.form.getRawValue()).toEqual({
        nombre: '',
        apellido: '',
        nombreUsuario: '',
        email: '',
        password: '',
      });
    });

    it('debería iniciar en modo edición', () => {
      iniciarEdicion();

      expect(component.esEdicion()).toBe(true);
      expect(component.titulo()).toBe('Editar usuario');
    });

    it('debería cargar los datos del usuario en edición', () => {
      iniciarEdicion();

      expect(component.form.getRawValue()).toEqual({
        nombre: usuarioMock.nombre,
        apellido: usuarioMock.apellido,
        nombreUsuario: usuarioMock.nombreUsuario,
        email: usuarioMock.email,
        password: '',
      });
    });

    it('debería mostrar la contraseña durante la creación', () => {
      iniciarCreacion();

      expect(
        fixture.nativeElement.querySelector('#usuario-password'),
      ).not.toBeNull();
    });

    it('debería ocultar el campo contraseña durante la edición', () => {
      iniciarEdicion();

      expect(
        fixture.nativeElement.querySelector('#usuario-password'),
      ).toBeNull();
    });

    it('no debería requerir contraseña durante la edición', () => {
      iniciarEdicion();

      expect(component.form.controls.password.valid).toBe(true);
      expect(component.form.valid).toBe(true);
    });
  });

  describe('validaciones', () => {
    it('debería rechazar un formulario vacío', () => {
      iniciarCreacion();

      expect(component.form.invalid).toBe(true);

      component.guardar();

      expect(usuarioServiceMock.crearUsuario).not.toHaveBeenCalled();
      expect(usuarioServiceMock.actualizarUsuario).not.toHaveBeenCalled();
    });

    it('debería aceptar un formulario válido', () => {
      iniciarCreacion();
      completarFormulario();

      expect(component.form.valid).toBe(true);
    });

    it.each(['', '   ', 'a'.repeat(101)])(
      'debería rechazar el nombre inválido %s',
      (nombre) => {
        iniciarCreacion();
        completarFormulario();

        component.form.controls.nombre.setValue(nombre);

        expect(component.form.controls.nombre.invalid).toBe(true);
      },
    );

    it.each(['', '   ', 'a'.repeat(101)])(
      'debería rechazar el apellido inválido %s',
      (apellido) => {
        iniciarCreacion();
        completarFormulario();

        component.form.controls.apellido.setValue(apellido);

        expect(component.form.controls.apellido.invalid).toBe(true);
      },
    );

    it.each([
      '',
      'abc',
      'a'.repeat(51),
      'usuario prueba',
      'usuario@prueba',
      'usuarioñ',
    ])(
      'debería rechazar el nombre de usuario inválido %s',
      (nombreUsuario) => {
        iniciarCreacion();
        completarFormulario();

        component.form.controls.nombreUsuario.setValue(nombreUsuario);

        expect(component.form.controls.nombreUsuario.invalid).toBe(true);
      },
    );

    it.each([
      'usuario',
      'usuario.prueba',
      'usuario_prueba',
      'usuario-prueba',
      'Usuario2026',
      'abcd',
      'a'.repeat(50),
    ])(
      'debería aceptar el nombre de usuario válido %s',
      (nombreUsuario) => {
        iniciarCreacion();
        completarFormulario();

        component.form.controls.nombreUsuario.setValue(nombreUsuario);

        expect(component.form.controls.nombreUsuario.valid).toBe(true);
      },
    );

    it.each([
      '',
      'correo-invalido',
      'usuario@',
      'usuario@dominio',
      'usuario @example.com',
    ])(
      'debería rechazar el correo inválido %s',
      (email) => {
        iniciarCreacion();
        completarFormulario();

        component.form.controls.email.setValue(email);

        expect(component.form.controls.email.invalid).toBe(true);
      },
    );

    it.each([
      '',
      '12345678901',
      ' '.repeat(12),
      'a'.repeat(129),
    ])(
      'debería rechazar la contraseña inválida %s',
      (password) => {
        iniciarCreacion();
        completarFormulario();

        component.form.controls.password.setValue(password);

        expect(component.form.controls.password.invalid).toBe(true);
      },
    );

    it.each([
      'a'.repeat(12),
      'a'.repeat(128),
      'EmpleadoPrueba2026!',
    ])(
      'debería aceptar una contraseña válida',
      (password) => {
        iniciarCreacion();
        completarFormulario();

        component.form.controls.password.setValue(password);

        expect(component.form.controls.password.valid).toBe(true);
      },
    );

    it('debería mostrar errores después de marcar los campos', () => {
      iniciarCreacion();

      expect(component.mostrarError('nombre')).toBe(false);

      component.form.controls.nombre.markAsTouched();

      expect(component.mostrarError('nombre')).toBe(true);
    });

    it('debería marcar todos los campos al intentar guardar', () => {
      iniciarCreacion();

      component.guardar();

      expect(component.form.controls.nombre.touched).toBe(true);
      expect(component.form.controls.apellido.touched).toBe(true);
      expect(component.form.controls.nombreUsuario.touched).toBe(true);
      expect(component.form.controls.email.touched).toBe(true);
      expect(component.form.controls.password.touched).toBe(true);
    });
  });

  describe('creación de usuario', () => {
    it('debería crear el usuario con los datos correctos', () => {
      iniciarCreacion();
      completarFormulario();

      component.guardar();

      expect(usuarioServiceMock.crearUsuario).toHaveBeenCalledTimes(1);
      expect(usuarioServiceMock.crearUsuario).toHaveBeenCalledWith(
        datosValidos,
      );
      expect(usuarioServiceMock.actualizarUsuario).not.toHaveBeenCalled();
    });

    it('debería normalizar los datos antes de crear el usuario', () => {
      iniciarCreacion();

      component.form.setValue({
        nombre: '  Empleado  ',
        apellido: '  Prueba  ',
        nombreUsuario: 'EMPLEADO.PRUEBA',
        email: 'EMPLEADO.PRUEBA@EXAMPLE.COM',
        password: datosValidos.password,
      });

      component.guardar();

      expect(usuarioServiceMock.crearUsuario).toHaveBeenCalledWith(
        datosValidos,
      );
    });

    it('no debería modificar la contraseña ingresada', () => {
      iniciarCreacion();
      completarFormulario();

      const password = ' EmpleadoPrueba2026! ';

      component.form.controls.password.setValue(password);
      component.guardar();

      expect(usuarioServiceMock.crearUsuario).toHaveBeenCalledWith({
        ...datosValidos,
        password,
      });
    });

    it('debería emitir el evento guardado', () => {
      iniciarCreacion();
      completarFormulario();

      const emitir = vi.fn();

      component.guardado.subscribe(emitir);
      component.guardar();

      expect(emitir).toHaveBeenCalledWith(respuestaCreacion);
      expect(component.isSaving()).toBe(false);
    });
  });

  describe('edición de usuario', () => {
    it('debería actualizar el usuario seleccionado', () => {
      iniciarEdicion();

      component.form.controls.nombre.setValue('Empleado Actualizado');
      component.guardar();

      expect(usuarioServiceMock.actualizarUsuario).toHaveBeenCalledWith(
        4,
        {
          nombre: 'Empleado Actualizado',
          apellido: 'Prueba',
          nombreUsuario: 'empleado.prueba',
          email: 'empleado.prueba@example.com',
        },
      );

      expect(usuarioServiceMock.crearUsuario).not.toHaveBeenCalled();
    });

    it('no debería enviar la contraseña durante la edición', () => {
      iniciarEdicion();

      component.form.controls.password.setValue('OtraPassword2026!');
      component.guardar();

      const datosEnviados =
        usuarioServiceMock.actualizarUsuario.mock.calls[0][1];

      expect(datosEnviados).not.toHaveProperty('password');
    });

    it('debería emitir el resultado de la actualización', () => {
      iniciarEdicion();

      const emitir = vi.fn();

      component.guardado.subscribe(emitir);
      component.guardar();

      expect(emitir).toHaveBeenCalledWith(respuestaEdicion);
    });
  });

  describe('estado de guardado', () => {
    it('debería activar el estado de guardado durante la solicitud', () => {
      iniciarCreacion();
      completarFormulario();

      const respuesta = new Subject<UsuarioResponse>();

      usuarioServiceMock.crearUsuario.mockReturnValue(respuesta);

      component.guardar();

      expect(component.isSaving()).toBe(true);

      respuesta.next(respuestaCreacion);
      respuesta.complete();

      expect(component.isSaving()).toBe(false);
    });

    it('debería impedir solicitudes simultáneas', () => {
      iniciarCreacion();
      completarFormulario();

      const respuesta = new Subject<UsuarioResponse>();

      usuarioServiceMock.crearUsuario.mockReturnValue(respuesta);

      component.guardar();
      component.guardar();

      expect(usuarioServiceMock.crearUsuario).toHaveBeenCalledTimes(1);

      respuesta.next(respuestaCreacion);
      respuesta.complete();
    });

    it('debería deshabilitar los botones durante el guardado', () => {
      iniciarCreacion();
      completarFormulario();

      const respuesta = new Subject<UsuarioResponse>();

      usuarioServiceMock.crearUsuario.mockReturnValue(respuesta);

      component.guardar();
      fixture.detectChanges();

      const cancelar: HTMLButtonElement =
        fixture.nativeElement.querySelector('.btn-secondary');

      const guardar: HTMLButtonElement =
        fixture.nativeElement.querySelector('.btn-primary');

      expect(cancelar.disabled).toBe(true);
      expect(guardar.disabled).toBe(true);

      respuesta.next(respuestaCreacion);
      respuesta.complete();
    });
  });

  describe('cierre del formulario', () => {
    it('debería emitir el evento cancelado', () => {
      iniciarCreacion();

      const cancelar = vi.fn();

      component.cancelado.subscribe(cancelar);
      component.cerrar();

      expect(cancelar).toHaveBeenCalledTimes(1);
    });

    it('debería cerrar mediante el botón Cancelar', () => {
      iniciarCreacion();

      const cancelar = vi.fn();

      component.cancelado.subscribe(cancelar);

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector('.btn-secondary');

      boton.click();

      expect(cancelar).toHaveBeenCalledTimes(1);
    });

    it('debería cerrar mediante la tecla Escape', () => {
      iniciarCreacion();

      const cancelar = vi.fn();

      component.cancelado.subscribe(cancelar);

      document.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
        }),
      );

      expect(cancelar).toHaveBeenCalledTimes(1);
    });

    it('no debería permitir el cierre durante el guardado', () => {
      iniciarCreacion();
      completarFormulario();

      const respuesta = new Subject<UsuarioResponse>();
      const cancelar = vi.fn();

      usuarioServiceMock.crearUsuario.mockReturnValue(respuesta);

      component.cancelado.subscribe(cancelar);
      component.guardar();
      component.cerrar();

      expect(cancelar).not.toHaveBeenCalled();

      respuesta.next(respuestaCreacion);
      respuesta.complete();
    });

    it('no debería cerrar con Escape durante el guardado', () => {
      iniciarCreacion();
      completarFormulario();

      const respuesta = new Subject<UsuarioResponse>();
      const cancelar = vi.fn();

      usuarioServiceMock.crearUsuario.mockReturnValue(respuesta);

      component.cancelado.subscribe(cancelar);
      component.guardar();

      document.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
        }),
      );

      expect(cancelar).not.toHaveBeenCalled();

      respuesta.next(respuestaCreacion);
      respuesta.complete();
    });
  });

  describe('visibilidad de contraseña', () => {
    it('debería ocultar la contraseña inicialmente', () => {
      iniciarCreacion();

      expect(component.mostrarPassword()).toBe(false);
    });

    it('debería alternar la visibilidad de la contraseña', () => {
      iniciarCreacion();

      component.alternarPassword();

      expect(component.mostrarPassword()).toBe(true);

      component.alternarPassword();

      expect(component.mostrarPassword()).toBe(false);
    });

    it('debería cambiar el tipo del campo contraseña', () => {
      iniciarCreacion();

      const input: HTMLInputElement =
        fixture.nativeElement.querySelector('#usuario-password');

      expect(input.type).toBe('password');

      component.alternarPassword();
      fixture.detectChanges();

      expect(input.type).toBe('text');
    });

    it('no debería alternar la contraseña durante el guardado', () => {
      iniciarCreacion();
      completarFormulario();

      const respuesta = new Subject<UsuarioResponse>();

      usuarioServiceMock.crearUsuario.mockReturnValue(respuesta);

      component.guardar();
      component.alternarPassword();

      expect(component.mostrarPassword()).toBe(false);

      respuesta.next(respuestaCreacion);
      respuesta.complete();
    });
  });

  describe('manejo de errores', () => {
    it.each([
      {
        status: 400,
        error: 'El nombre es obligatorio.',
        esperado: 'El nombre es obligatorio.',
      },
      {
        status: 401,
        error: null,
        esperado:
          'Su sesión no es válida. Inicie sesión nuevamente.',
      },
      {
        status: 403,
        error: null,
        esperado:
          'No tiene autorización para realizar esta operación.',
      },
      {
        status: 404,
        error: null,
        esperado: 'No se encontró el usuario solicitado.',
      },
      {
        status: 409,
        error: 'El nombre de usuario ya está registrado.',
        esperado: 'El nombre de usuario ya está registrado.',
      },
      {
        status: 409,
        error: 'El correo electrónico ya está registrado.',
        esperado: 'El correo electrónico ya está registrado.',
      },
      {
        status: 409,
        error: null,
        esperado: 'Existe un conflicto con los datos del usuario.',
      },
      {
        status: 0,
        error: null,
        esperado: 'No se pudo conectar con el servidor.',
      },
      {
        status: 500,
        error: null,
        esperado:
          'No se pudo guardar el usuario. Intente nuevamente.',
      },
    ])(
      'debería manejar el error HTTP $status',
      ({ status, error, esperado }) => {
        iniciarCreacion();
        completarFormulario();

        usuarioServiceMock.crearUsuario.mockReturnValue(
          throwError(
            () =>
              new HttpErrorResponse({
                status,
                error,
              }),
          ),
        );

        component.guardar();

        expect(component.errorMessage()).toBe(esperado);
        expect(component.isSaving()).toBe(false);
      },
    );

    it('debería manejar un error con mensaje en formato JSON', () => {
      iniciarCreacion();
      completarFormulario();

      usuarioServiceMock.crearUsuario.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 400,
              error: {
                mensaje: 'Datos inválidos.',
              },
            }),
        ),
      );

      component.guardar();

      expect(component.errorMessage()).toBe('Datos inválidos.');
    });

    it('no debería emitir guardado si ocurre un error', () => {
      iniciarCreacion();
      completarFormulario();

      const emitir = vi.fn();

      usuarioServiceMock.crearUsuario.mockReturnValue(
        throwError(() => new Error('Error inesperado')),
      );

      component.guardado.subscribe(emitir);
      component.guardar();

      expect(emitir).not.toHaveBeenCalled();
      expect(component.isSaving()).toBe(false);
    });

    it('debería limpiar el error al reintentar correctamente', () => {
      iniciarCreacion();
      completarFormulario();

      usuarioServiceMock.crearUsuario.mockReturnValue(
        throwError(() => new Error('Error inesperado')),
      );

      component.guardar();

      expect(component.errorMessage()).not.toBeNull();

      usuarioServiceMock.crearUsuario.mockReturnValue(
        of(respuestaCreacion),
      );

      component.guardar();

      expect(component.errorMessage()).toBeNull();
      expect(component.isSaving()).toBe(false);
    });
  });

  describe('accesibilidad', () => {
    it('debería identificar el modal como diálogo', () => {
      iniciarCreacion();

      const dialogo: HTMLElement =
        fixture.nativeElement.querySelector('[role="dialog"]');

      expect(dialogo).not.toBeNull();
      expect(dialogo.getAttribute('aria-modal')).toBe('true');
    });

    it('debería mostrar el título del formulario', () => {
      iniciarCreacion();

      const titulo: HTMLElement = fixture.nativeElement.querySelector(
        '#usuario-formulario-titulo',
      );

      expect(titulo.textContent).toContain('Nuevo usuario');
    });

    it('debería mostrar el botón Cancelar', () => {
      iniciarCreacion();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector('.btn-secondary');

      expect(boton.textContent).toContain('Cancelar');
    });

    it('debería mostrar Crear usuario en modo creación', () => {
      iniciarCreacion();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector('.btn-primary');

      expect(boton.textContent).toContain('Crear usuario');
    });

    it('debería mostrar Guardar cambios en modo edición', () => {
      iniciarEdicion();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector('.btn-primary');

      expect(boton.textContent).toContain('Guardar cambios');
    });
  });
});