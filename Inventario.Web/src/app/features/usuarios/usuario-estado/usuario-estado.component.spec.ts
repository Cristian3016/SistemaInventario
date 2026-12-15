import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  Usuario,
  UsuarioEstadoResponse,
} from '../../../models/usuario.model';
import { UsuarioService } from '../../../core/services/usuario.service';
import { UsuarioEstadoComponent } from './usuario-estado.component';

describe('UsuarioEstadoComponent', () => {
  let component: UsuarioEstadoComponent;
  let fixture: ComponentFixture<UsuarioEstadoComponent>;

  const usuarioActivo: Usuario = {
    id: 4,
    nombre: 'Empleado',
    apellido: 'Prueba',
    nombreUsuario: 'empleado.prueba',
    email: 'empleado.prueba@example.com',
    activo: true,
    fechaCreacion: '2026-12-14T14:07:30Z',
    ultimoAcceso: null,
  };

  const usuarioInactivo: Usuario = {
    ...usuarioActivo,
    activo: false,
  };

  const respuestaActivacion: UsuarioEstadoResponse = {
    mensaje: 'Usuario activado correctamente.',
    id: 4,
    nombreUsuario: 'empleado.prueba',
    activo: true,
  };

  const respuestaDesactivacion: UsuarioEstadoResponse = {
    mensaje: 'Usuario desactivado correctamente.',
    id: 4,
    nombreUsuario: 'empleado.prueba',
    activo: false,
  };

  const usuarioServiceMock = {
    activarUsuario: vi.fn(),
    desactivarUsuario: vi.fn(),
  };

  beforeEach(async () => {
    usuarioServiceMock.activarUsuario.mockReset();
    usuarioServiceMock.desactivarUsuario.mockReset();

    usuarioServiceMock.activarUsuario.mockReturnValue(
      of(respuestaActivacion),
    );

    usuarioServiceMock.desactivarUsuario.mockReturnValue(
      of(respuestaDesactivacion),
    );

    await TestBed.configureTestingModule({
      imports: [UsuarioEstadoComponent],
      providers: [
        {
          provide: UsuarioService,
          useValue: usuarioServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UsuarioEstadoComponent);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('usuario', usuarioActivo);
  });

  function iniciarActivacion(): void {
    fixture.componentRef.setInput('usuario', usuarioInactivo);
    fixture.detectChanges();
  }

  function iniciarDesactivacion(): void {
    fixture.componentRef.setInput('usuario', usuarioActivo);
    fixture.detectChanges();
  }

  describe('inicialización', () => {
    it('debería crear el componente', () => {
      fixture.detectChanges();

      expect(component).toBeTruthy();
    });

    it('debería iniciar sin errores', () => {
      fixture.detectChanges();

      expect(component.errorMessage()).toBeNull();
    });

    it('debería iniciar sin estar procesando', () => {
      fixture.detectChanges();

      expect(component.isSaving()).toBe(false);
    });

    it('debería obtener el nombre completo del usuario', () => {
      fixture.detectChanges();

      expect(component.nombreCompleto()).toBe('Empleado Prueba');
    });

    it('debería configurar la activación para un usuario inactivo', () => {
      iniciarActivacion();

      expect(component.esActivacion()).toBe(true);
      expect(component.titulo()).toBe('Activar usuario');
    });

    it('debería configurar la desactivación para un usuario activo', () => {
      iniciarDesactivacion();

      expect(component.esActivacion()).toBe(false);
      expect(component.titulo()).toBe('Desactivar usuario');
    });
  });

  describe('activación', () => {
    it('debería activar el usuario seleccionado', () => {
      iniciarActivacion();

      component.confirmar();

      expect(usuarioServiceMock.activarUsuario).toHaveBeenCalledTimes(1);
      expect(usuarioServiceMock.activarUsuario).toHaveBeenCalledWith(4);
      expect(
        usuarioServiceMock.desactivarUsuario,
      ).not.toHaveBeenCalled();
    });

    it('debería emitir el resultado de activación', () => {
      iniciarActivacion();

      const emitir = vi.fn();

      component.guardado.subscribe(emitir);
      component.confirmar();

      expect(emitir).toHaveBeenCalledWith(respuestaActivacion);
    });

    it('debería mostrar el estado de guardado mientras activa', () => {
      iniciarActivacion();

      const respuesta = new Subject<UsuarioEstadoResponse>();

      usuarioServiceMock.activarUsuario.mockReturnValue(respuesta);

      component.confirmar();

      expect(component.isSaving()).toBe(true);

      respuesta.next(respuestaActivacion);
      respuesta.complete();

      expect(component.isSaving()).toBe(false);
    });

    it('debería utilizar el ID del usuario recibido', () => {
      fixture.componentRef.setInput('usuario', {
        ...usuarioInactivo,
        id: 10,
      });

      fixture.detectChanges();
      component.confirmar();

      expect(usuarioServiceMock.activarUsuario).toHaveBeenCalledWith(10);
    });
  });

  describe('desactivación', () => {
    it('debería desactivar el usuario seleccionado', () => {
      iniciarDesactivacion();

      component.confirmar();

      expect(usuarioServiceMock.desactivarUsuario).toHaveBeenCalledTimes(1);
      expect(usuarioServiceMock.desactivarUsuario).toHaveBeenCalledWith(4);
      expect(usuarioServiceMock.activarUsuario).not.toHaveBeenCalled();
    });

    it('debería emitir el resultado de desactivación', () => {
      iniciarDesactivacion();

      const emitir = vi.fn();

      component.guardado.subscribe(emitir);
      component.confirmar();

      expect(emitir).toHaveBeenCalledWith(respuestaDesactivacion);
    });

    it('debería mostrar el estado de guardado mientras desactiva', () => {
      iniciarDesactivacion();

      const respuesta = new Subject<UsuarioEstadoResponse>();

      usuarioServiceMock.desactivarUsuario.mockReturnValue(respuesta);

      component.confirmar();

      expect(component.isSaving()).toBe(true);

      respuesta.next(respuestaDesactivacion);
      respuesta.complete();

      expect(component.isSaving()).toBe(false);
    });

    it('no debería desactivar al usuario antes de confirmar', () => {
      iniciarDesactivacion();

      expect(
        usuarioServiceMock.desactivarUsuario,
      ).not.toHaveBeenCalled();
    });

    it('debería utilizar el ID del usuario recibido', () => {
      fixture.componentRef.setInput('usuario', {
        ...usuarioActivo,
        id: 12,
      });

      fixture.detectChanges();
      component.confirmar();

      expect(usuarioServiceMock.desactivarUsuario).toHaveBeenCalledWith(12);
    });
  });

  describe('control de solicitudes', () => {
    it('debería impedir dos solicitudes de activación simultáneas', () => {
      iniciarActivacion();

      const respuesta = new Subject<UsuarioEstadoResponse>();

      usuarioServiceMock.activarUsuario.mockReturnValue(respuesta);

      component.confirmar();
      component.confirmar();

      expect(usuarioServiceMock.activarUsuario).toHaveBeenCalledTimes(1);

      respuesta.next(respuestaActivacion);
      respuesta.complete();
    });

    it('debería impedir dos solicitudes de desactivación simultáneas', () => {
      iniciarDesactivacion();

      const respuesta = new Subject<UsuarioEstadoResponse>();

      usuarioServiceMock.desactivarUsuario.mockReturnValue(respuesta);

      component.confirmar();
      component.confirmar();

      expect(usuarioServiceMock.desactivarUsuario).toHaveBeenCalledTimes(1);

      respuesta.next(respuestaDesactivacion);
      respuesta.complete();
    });

    it('debería deshabilitar los botones mientras procesa', () => {
      iniciarDesactivacion();

      const respuesta = new Subject<UsuarioEstadoResponse>();

      usuarioServiceMock.desactivarUsuario.mockReturnValue(respuesta);

      component.confirmar();
      fixture.detectChanges();

      const cancelar: HTMLButtonElement =
        fixture.nativeElement.querySelector('.btn-secondary');

      const confirmar: HTMLButtonElement =
        fixture.nativeElement.querySelector('.btn-danger');

      expect(cancelar.disabled).toBe(true);
      expect(confirmar.disabled).toBe(true);
      expect(confirmar.textContent).toContain('Procesando...');

      respuesta.next(respuestaDesactivacion);
      respuesta.complete();
    });

    it('debería habilitar nuevamente los botones después de un error', () => {
      iniciarDesactivacion();

      usuarioServiceMock.desactivarUsuario.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 409,
              error: 'El usuario ya se encuentra desactivado.',
            }),
        ),
      );

      component.confirmar();
      fixture.detectChanges();

      const cancelar: HTMLButtonElement =
        fixture.nativeElement.querySelector('.btn-secondary');

      const confirmar: HTMLButtonElement =
        fixture.nativeElement.querySelector('.btn-danger');

      expect(cancelar.disabled).toBe(false);
      expect(confirmar.disabled).toBe(false);
    });
  });

  describe('cierre del modal', () => {
    it('debería emitir el evento cancelado', () => {
      fixture.detectChanges();

      const cancelar = vi.fn();

      component.cancelado.subscribe(cancelar);
      component.cerrar();

      expect(cancelar).toHaveBeenCalledTimes(1);
    });

    it('debería cerrar mediante el botón Cancelar', () => {
      fixture.detectChanges();

      const cancelar = vi.fn();

      component.cancelado.subscribe(cancelar);

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector('.btn-secondary');

      boton.click();

      expect(cancelar).toHaveBeenCalledTimes(1);
    });

    it('debería cerrar mediante la tecla Escape', () => {
      fixture.detectChanges();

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

    it('no debería realizar cambios al cancelar', () => {
      fixture.detectChanges();

      component.cerrar();

      expect(usuarioServiceMock.activarUsuario).not.toHaveBeenCalled();
      expect(usuarioServiceMock.desactivarUsuario).not.toHaveBeenCalled();
    });

    it('no debería permitir cerrar durante el guardado', () => {
      iniciarDesactivacion();

      const respuesta = new Subject<UsuarioEstadoResponse>();
      const cancelar = vi.fn();

      usuarioServiceMock.desactivarUsuario.mockReturnValue(respuesta);

      component.cancelado.subscribe(cancelar);
      component.confirmar();
      component.cerrar();

      expect(cancelar).not.toHaveBeenCalled();

      respuesta.next(respuestaDesactivacion);
      respuesta.complete();
    });

    it('no debería cerrar con Escape mientras procesa', () => {
      iniciarActivacion();

      const respuesta = new Subject<UsuarioEstadoResponse>();
      const cancelar = vi.fn();

      usuarioServiceMock.activarUsuario.mockReturnValue(respuesta);

      component.cancelado.subscribe(cancelar);
      component.confirmar();

      document.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
        }),
      );

      expect(cancelar).not.toHaveBeenCalled();

      respuesta.next(respuestaActivacion);
      respuesta.complete();
    });
  });

  describe('manejo de errores', () => {
    it.each([
      {
        status: 401,
        error: null,
        esperado: 'Su sesión no es válida. Inicie sesión nuevamente.',
      },
      {
        status: 403,
        error: null,
        esperado:
          'No tiene autorización para cambiar el estado de este usuario.',
      },
      {
        status: 404,
        error: null,
        esperado: 'Usuario no encontrado.',
      },
      {
        status: 409,
        error: 'El usuario ya se encuentra desactivado.',
        esperado: 'El usuario ya se encuentra desactivado.',
      },
      {
        status: 409,
        error: 'No se puede desactivar al último administrador activo.',
        esperado: 'No se puede desactivar al último administrador activo.',
      },
      {
        status: 409,
        error: null,
        esperado:
          'No se pudo cambiar el estado del usuario debido a un conflicto.',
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
          'No se pudo cambiar el estado del usuario. Intente nuevamente.',
      },
    ])(
      'debería manejar el error HTTP $status',
      ({ status, error, esperado }) => {
        iniciarDesactivacion();

        usuarioServiceMock.desactivarUsuario.mockReturnValue(
          throwError(
            () =>
              new HttpErrorResponse({
                status,
                error,
              }),
          ),
        );

        component.confirmar();

        expect(component.errorMessage()).toBe(esperado);
        expect(component.isSaving()).toBe(false);
      },
    );

    it('debería manejar un mensaje de error en formato JSON', () => {
      iniciarActivacion();

      usuarioServiceMock.activarUsuario.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 409,
              error: {
                mensaje: 'El usuario ya se encuentra activado.',
              },
            }),
        ),
      );

      component.confirmar();

      expect(component.errorMessage()).toBe(
        'El usuario ya se encuentra activado.',
      );
    });

    it('debería manejar errores inesperados', () => {
      iniciarDesactivacion();

      usuarioServiceMock.desactivarUsuario.mockReturnValue(
        throwError(() => new Error('Error inesperado')),
      );

      component.confirmar();

      expect(component.errorMessage()).toBe(
        'No se pudo cambiar el estado del usuario. Intente nuevamente.',
      );
    });

    it('no debería emitir el evento guardado después de un error', () => {
      iniciarDesactivacion();

      const emitir = vi.fn();

      usuarioServiceMock.desactivarUsuario.mockReturnValue(
        throwError(() => new Error('Error inesperado')),
      );

      component.guardado.subscribe(emitir);
      component.confirmar();

      expect(emitir).not.toHaveBeenCalled();
    });

    it('debería limpiar el error al reintentar correctamente', () => {
      iniciarActivacion();

      usuarioServiceMock.activarUsuario.mockReturnValue(
        throwError(() => new Error('Error inesperado')),
      );

      component.confirmar();

      expect(component.errorMessage()).not.toBeNull();

      usuarioServiceMock.activarUsuario.mockReturnValue(
        of(respuestaActivacion),
      );

      component.confirmar();

      expect(component.errorMessage()).toBeNull();
      expect(component.isSaving()).toBe(false);
    });

    it('debería mostrar el error en el modal', () => {
      iniciarDesactivacion();

      usuarioServiceMock.desactivarUsuario.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 409,
              error: 'No se puede desactivar al último administrador activo.',
            }),
        ),
      );

      component.confirmar();
      fixture.detectChanges();

      const alerta: HTMLElement =
        fixture.nativeElement.querySelector('.error-alert');

      expect(alerta.textContent).toContain(
        'No se puede desactivar al último administrador activo.',
      );
    });
  });

  describe('interfaz', () => {
    it('debería mostrar el título de activación', () => {
      iniciarActivacion();

      const titulo: HTMLElement =
        fixture.nativeElement.querySelector('h2');

      expect(titulo.textContent).toContain('Activar usuario');
    });

    it('debería mostrar el título de desactivación', () => {
      iniciarDesactivacion();

      const titulo: HTMLElement =
        fixture.nativeElement.querySelector('h2');

      expect(titulo.textContent).toContain('Desactivar usuario');
    });

    it('debería mostrar la información del usuario', () => {
      fixture.detectChanges();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(elemento.textContent).toContain('Empleado Prueba');
      expect(elemento.textContent).toContain('empleado.prueba');
      expect(elemento.textContent).toContain('empleado.prueba@example.com');
    });

    it('debería mostrar el estado de usuario activo', () => {
      iniciarDesactivacion();

      const estado: HTMLElement =
        fixture.nativeElement.querySelector('.status-badge');

      expect(estado.textContent).toContain('Activo');
      expect(estado.classList.contains('status-badge--active')).toBe(true);
    });

    it('debería mostrar el estado de usuario inactivo', () => {
      iniciarActivacion();

      const estado: HTMLElement =
        fixture.nativeElement.querySelector('.status-badge');

      expect(estado.textContent).toContain('Inactivo');
      expect(estado.classList.contains('status-badge--inactive')).toBe(true);
    });

    it('debería advertir sobre la revocación de sesiones', () => {
      iniciarDesactivacion();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(elemento.textContent).toContain(
        'Sus sesiones activas serán revocadas.',
      );
    });

    it('debería informar que la cuenta podrá volver a iniciar sesión', () => {
      iniciarActivacion();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(elemento.textContent).toContain(
        'El usuario podrá volver a iniciar sesión',
      );
    });

    it('debería mostrar un botón verde para activar', () => {
      iniciarActivacion();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector('.btn-success');

      expect(boton).not.toBeNull();
      expect(boton.textContent).toContain('Activar usuario');
    });

    it('debería mostrar un botón rojo para desactivar', () => {
      iniciarDesactivacion();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector('.btn-danger');

      expect(boton).not.toBeNull();
      expect(boton.textContent).toContain('Desactivar usuario');
    });

    it('debería activar mediante el botón de confirmación', () => {
      iniciarActivacion();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector('.btn-success');

      boton.click();

      expect(usuarioServiceMock.activarUsuario).toHaveBeenCalledWith(4);
    });

    it('debería desactivar mediante el botón de confirmación', () => {
      iniciarDesactivacion();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector('.btn-danger');

      boton.click();

      expect(usuarioServiceMock.desactivarUsuario).toHaveBeenCalledWith(4);
    });
  });

  describe('accesibilidad', () => {
    it('debería identificar el modal como diálogo', () => {
      fixture.detectChanges();

      const dialogo: HTMLElement =
        fixture.nativeElement.querySelector('[role="dialog"]');

      expect(dialogo).not.toBeNull();
      expect(dialogo.getAttribute('aria-modal')).toBe('true');
    });

    it('debería asociar correctamente el título y la descripción', () => {
      fixture.detectChanges();

      const dialogo: HTMLElement =
        fixture.nativeElement.querySelector('[role="dialog"]');

      expect(dialogo.getAttribute('aria-labelledby')).toBe(
        'usuario-estado-titulo',
      );

      expect(dialogo.getAttribute('aria-describedby')).toBe(
        'usuario-estado-descripcion',
      );
    });

    it('debería mostrar dos botones en el pie del modal', () => {
      fixture.detectChanges();

      const botones =
        fixture.nativeElement.querySelectorAll('.modal-footer button');

      expect(botones.length).toBe(2);
    });

    it('no debería mostrar un botón X superior', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelectorAll('.modal-header button')
          .length,
      ).toBe(0);
    });
  });
});