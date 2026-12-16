import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Permisos } from '../../../core/constants/permisos.constants';
import { AuthService } from '../../../core/services/auth.service';
import { RolService } from '../../../core/services/rol.service';
import {
  CrearRolRequest,
  Rol,
  RolRespuesta,
} from '../../../models/rol.model';
import { RolFormularioComponent } from './rol-formulario.component';

describe('RolFormularioComponent', () => {
  let fixture: ComponentFixture<RolFormularioComponent>;
  let component: RolFormularioComponent;

  const rolMock: Rol = {
    id: 2,
    nombre: 'Consulta Inventario',
    descripcion: 'Permite consultar productos.',
    activo: true,
    fechaCreacion: '2026-11-24T00:00:00Z',
  };

  const datosMock: CrearRolRequest = {
    nombre: 'Operador Comercial',
    descripcion: 'Permite gestionar operaciones comerciales.',
  };

  const rolCreadoMock: RolRespuesta = {
    mensaje: 'Rol registrado correctamente.',
    id: 8,
    ...datosMock,
    activo: true,
    fechaCreacion: '2026-12-15T14:00:00Z',
  };

  const rolActualizadoMock: RolRespuesta = {
    ...rolMock,
    ...datosMock,
    mensaje: 'Rol actualizado correctamente.',
  };

  const rolServiceMock = {
    crearRol: vi.fn(),
    actualizarRol: vi.fn(),
  };

  const authServiceMock = {
    hasPermission: vi.fn(),
    hasRole: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    authServiceMock.hasPermission.mockReturnValue(true);
    authServiceMock.hasRole.mockReturnValue(true);

    rolServiceMock.crearRol.mockReturnValue(of(rolCreadoMock));

    rolServiceMock.actualizarRol.mockReturnValue(
      of(rolActualizadoMock),
    );

    await TestBed.configureTestingModule({
      imports: [RolFormularioComponent],
      providers: [
        {
          provide: RolService,
          useValue: rolServiceMock,
        },
        {
          provide: AuthService,
          useValue: authServiceMock,
        },
      ],
    }).compileComponents();
  });

  function iniciar(rol: Rol | null = null): void {
    fixture = TestBed.createComponent(RolFormularioComponent);

    component = fixture.componentInstance;

    fixture.componentRef.setInput('rol', rol);

    fixture.detectChanges();
  }

  function completarFormulario(): void {
    component.form.setValue(datosMock);
  }

  describe('inicialización', () => {
    it('debería crear el componente', () => {
      iniciar();

      expect(component).toBeTruthy();
    });

    it('debería iniciar en modo creación', () => {
      iniciar();

      expect(component.esEdicion()).toBe(false);

      expect(component.titulo()).toBe('Nuevo rol');

      expect(component.form.getRawValue()).toEqual({
        nombre: '',
        descripcion: '',
      });
    });

    it('debería iniciar en modo edición', () => {
      iniciar(rolMock);

      expect(component.esEdicion()).toBe(true);

      expect(component.titulo()).toBe('Editar rol');

      expect(component.form.getRawValue()).toEqual({
        nombre: rolMock.nombre,
        descripcion: rolMock.descripcion,
      });
    });

    it('debería iniciar sin errores ni estado de guardado', () => {
      iniciar();

      expect(component.errorMessage()).toBeNull();
      expect(component.isSaving()).toBe(false);
      expect(component.motivoBloqueo()).toBeNull();
    });
  });

  describe('validaciones', () => {
    it.each([
      {
        campo: 'nombre' as const,
        valor: '',
      },
      {
        campo: 'nombre' as const,
        valor: '   ',
      },
      {
        campo: 'nombre' as const,
        valor: 'a'.repeat(101),
      },
      {
        campo: 'descripcion' as const,
        valor: '',
      },
      {
        campo: 'descripcion' as const,
        valor: '   ',
      },
      {
        campo: 'descripcion' as const,
        valor: 'a'.repeat(301),
      },
    ])(
      'debería impedir el guardado con un valor inválido en $campo',
      ({ campo, valor }) => {
        iniciar();
        completarFormulario();

        component.form.controls[campo].setValue(valor);

        component.guardar();

        expect(component.form.invalid).toBe(true);

        expect(component.mostrarError(campo)).toBe(true);

        expect(rolServiceMock.crearRol).not.toHaveBeenCalled();

        expect(
          rolServiceMock.actualizarRol,
        ).not.toHaveBeenCalled();

        expect(component.isSaving()).toBe(false);
      },
    );

    it('debería aceptar un nombre de 100 caracteres', () => {
      iniciar();
      completarFormulario();

      component.form.controls.nombre.setValue(
        'a'.repeat(100),
      );

      expect(component.form.valid).toBe(true);
    });

    it('debería aceptar una descripción de 300 caracteres', () => {
      iniciar();
      completarFormulario();

      component.form.controls.descripcion.setValue(
        'a'.repeat(300),
      );

      expect(component.form.valid).toBe(true);
    });

    it('no debería mostrar un error en un campo sin tocar', () => {
      iniciar();

      expect(component.mostrarError('nombre')).toBe(false);

      expect(component.mostrarError('descripcion')).toBe(false);
    });

    it('debería marcar todos los campos al intentar guardar', () => {
      iniciar();

      component.guardar();

      expect(component.form.controls.nombre.touched).toBe(true);

      expect(
        component.form.controls.descripcion.touched,
      ).toBe(true);
    });
  });

  describe('creación de roles', () => {
    it('debería crear un rol con datos válidos', () => {
      iniciar();
      completarFormulario();

      const guardado = vi.fn();

      component.guardado.subscribe(guardado);

      component.guardar();

      expect(rolServiceMock.crearRol).toHaveBeenCalledExactlyOnceWith(
        datosMock,
      );

      expect(
        rolServiceMock.actualizarRol,
      ).not.toHaveBeenCalled();

      expect(guardado).toHaveBeenCalledExactlyOnceWith(
        rolCreadoMock,
      );

      expect(component.isSaving()).toBe(false);
    });

    it('debería eliminar los espacios alrededor de los campos', () => {
      iniciar();

      component.form.setValue({
        nombre: `  ${datosMock.nombre}  `,
        descripcion: `  ${datosMock.descripcion}  `,
      });

      component.guardar();

      expect(rolServiceMock.crearRol).toHaveBeenCalledWith(
        datosMock,
      );
    });

    it('debería impedir solicitudes simultáneas', () => {
      const respuesta = new Subject<RolRespuesta>();

      rolServiceMock.crearRol.mockReturnValue(
        respuesta.asObservable(),
      );

      iniciar();
      completarFormulario();

      component.guardar();
      component.guardar();

      expect(component.isSaving()).toBe(true);

      expect(rolServiceMock.crearRol).toHaveBeenCalledOnce();

      respuesta.complete();

      expect(component.isSaving()).toBe(false);
    });
  });

  describe('edición de roles', () => {
    it('debería actualizar el rol seleccionado', () => {
      iniciar(rolMock);
      completarFormulario();

      const guardado = vi.fn();

      component.guardado.subscribe(guardado);

      component.guardar();

      expect(
        rolServiceMock.actualizarRol,
      ).toHaveBeenCalledExactlyOnceWith(rolMock.id, datosMock);

      expect(rolServiceMock.crearRol).not.toHaveBeenCalled();

      expect(guardado).toHaveBeenCalledExactlyOnceWith(
        rolActualizadoMock,
      );
    });

    it('debería conservar las mayúsculas del nombre del rol', () => {
      iniciar(rolMock);

      component.form.setValue({
        nombre: 'Supervisor Comercial',
        descripcion: 'Supervisión de operaciones.',
      });

      component.guardar();

      expect(rolServiceMock.actualizarRol).toHaveBeenCalledWith(
        rolMock.id,
        {
          nombre: 'Supervisor Comercial',
          descripcion: 'Supervisión de operaciones.',
        },
      );
    });
  });

  describe('seguridad', () => {
    it('debería comprobar el permiso y el rol de administrador', () => {
      iniciar();

      expect(authServiceMock.hasPermission).toHaveBeenCalledWith(
        Permisos.RolesGestionar,
      );

      expect(authServiceMock.hasRole).toHaveBeenCalledWith(
        'Administrador',
      );
    });

    it('debería impedir la creación sin el permiso requerido', () => {
      authServiceMock.hasPermission.mockReturnValue(false);

      iniciar();
      completarFormulario();

      component.guardar();

      expect(component.motivoBloqueo()).toBe(
        'No tiene autorización para realizar esta operación.',
      );

      expect(rolServiceMock.crearRol).not.toHaveBeenCalled();
    });

    it('debería impedir la edición a un usuario no administrador', () => {
      authServiceMock.hasRole.mockReturnValue(false);

      iniciar(rolMock);
      completarFormulario();

      component.guardar();

      expect(component.motivoBloqueo()).toBe(
        'No tiene autorización para realizar esta operación.',
      );

      expect(
        rolServiceMock.actualizarRol,
      ).not.toHaveBeenCalled();
    });

    it('debería impedir modificar el rol Administrador', () => {
      iniciar({
        ...rolMock,
        id: 1,
        nombre: 'Administrador',
      });

      completarFormulario();

      component.guardar();

      expect(component.motivoBloqueo()).toBe(
        'No se puede modificar el rol Administrador.',
      );

      expect(
        rolServiceMock.actualizarRol,
      ).not.toHaveBeenCalled();
    });

    it('debería impedir modificar un rol inactivo', () => {
      iniciar({
        ...rolMock,
        activo: false,
      });

      completarFormulario();

      component.guardar();

      expect(component.motivoBloqueo()).toBe(
        'No se puede modificar un rol inactivo.',
      );

      expect(
        rolServiceMock.actualizarRol,
      ).not.toHaveBeenCalled();
    });
  });

  describe('manejo de errores', () => {
    it.each([
      {
        status: 0,
        error: null,
        mensaje: 'No se pudo conectar con el servidor.',
      },
      {
        status: 400,
        error: 'El nombre del rol es obligatorio.',
        mensaje: 'El nombre del rol es obligatorio.',
      },
      {
        status: 400,
        error: null,
        mensaje: 'Los datos del rol no son válidos.',
      },
      {
        status: 401,
        error: null,
        mensaje: 'Su sesión no es válida. Inicie sesión nuevamente.',
      },
      {
        status: 403,
        error: null,
        mensaje: 'No tiene autorización para realizar esta operación.',
      },
      {
        status: 404,
        error: null,
        mensaje: 'No se encontró el rol solicitado.',
      },
      {
        status: 409,
        error: 'Ya existe un rol con ese nombre.',
        mensaje: 'Ya existe un rol con ese nombre.',
      },
      {
        status: 409,
        error: {
          mensaje: 'El rol fue modificado por otra operación.',
        },
        mensaje: 'El rol fue modificado por otra operación.',
      },
      {
        status: 409,
        error: null,
        mensaje: 'Existe un conflicto con los datos del rol.',
      },
      {
        status: 500,
        error: null,
        mensaje: 'No se pudo guardar el rol. Intente nuevamente.',
      },
    ])(
      'debería manejar el error HTTP $status',
      ({ status, error, mensaje }) => {
        rolServiceMock.crearRol.mockReturnValue(
          throwError(
            () => new HttpErrorResponse({ status, error }),
          ),
        );

        iniciar();
        completarFormulario();

        const guardado = vi.fn();

        component.guardado.subscribe(guardado);

        component.guardar();

        expect(component.errorMessage()).toBe(mensaje);
        expect(component.isSaving()).toBe(false);

        expect(guardado).not.toHaveBeenCalled();
      },
    );

    it('debería manejar errores durante la edición', () => {
      rolServiceMock.actualizarRol.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 409,
              error: 'No se puede modificar un rol inactivo.',
            }),
        ),
      );

      iniciar(rolMock);
      completarFormulario();

      component.guardar();

      expect(component.errorMessage()).toBe(
        'No se puede modificar un rol inactivo.',
      );

      expect(component.isSaving()).toBe(false);
    });

    it('debería manejar errores desconocidos', () => {
      rolServiceMock.crearRol.mockReturnValue(
        throwError(() => new Error('Error desconocido')),
      );

      iniciar();
      completarFormulario();

      component.guardar();

      expect(component.errorMessage()).toBe(
        'No se pudo guardar el rol. Intente nuevamente.',
      );
    });

    it('debería permitir reintentar el guardado', () => {
      rolServiceMock.crearRol
        .mockReturnValueOnce(
          throwError(
            () =>
              new HttpErrorResponse({
                status: 409,
                error: 'Ya existe un rol con ese nombre.',
              }),
          ),
        )
        .mockReturnValueOnce(of(rolCreadoMock));

      iniciar();
      completarFormulario();

      component.guardar();

      expect(component.errorMessage()).not.toBeNull();

      component.guardar();

      expect(component.errorMessage()).toBeNull();

      expect(rolServiceMock.crearRol).toHaveBeenCalledTimes(2);
    });
  });

  describe('cierre del modal', () => {
    it('debería emitir el evento de cancelación', () => {
      iniciar();

      const cancelado = vi.fn();

      component.cancelado.subscribe(cancelado);

      component.cerrar();

      expect(cancelado).toHaveBeenCalledOnce();
    });

    it('debería cerrar mediante la tecla Escape', () => {
      iniciar();

      const cancelado = vi.fn();

      component.cancelado.subscribe(cancelado);

      document.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
        }),
      );

      expect(cancelado).toHaveBeenCalledOnce();
    });

    it('debería impedir el cierre durante el guardado', () => {
      const respuesta = new Subject<RolRespuesta>();

      rolServiceMock.crearRol.mockReturnValue(
        respuesta.asObservable(),
      );

      iniciar();
      completarFormulario();

      const cancelado = vi.fn();

      component.cancelado.subscribe(cancelado);

      component.guardar();
      component.cerrar();

      document.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
        }),
      );

      expect(component.isSaving()).toBe(true);

      expect(cancelado).not.toHaveBeenCalled();

      respuesta.complete();
    });
  });

  describe('interfaz', () => {
    it('debería mostrar un diálogo accesible', () => {
      iniciar();

      const elemento: HTMLElement = fixture.nativeElement;

      const dialogo = elemento.querySelector('[role="dialog"]');

      expect(dialogo).not.toBeNull();

      expect(dialogo?.getAttribute('aria-modal')).toBe('true');
    });

    it('debería mostrar los campos del formulario', () => {
      iniciar();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(elemento.querySelector('#rol-nombre')).not.toBeNull();

      expect(
        elemento.querySelector('#rol-descripcion'),
      ).not.toBeNull();
    });

    it('debería mostrar la información de creación', () => {
      iniciar();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(
        elemento.querySelector('.information-box')?.textContent,
      ).toContain('sin permisos asignados');
    });

    it('debería ocultar la información de creación al editar', () => {
      iniciar(rolMock);

      const elemento: HTMLElement = fixture.nativeElement;

      expect(
        elemento.querySelector('.information-box'),
      ).toBeNull();
    });

    it('debería deshabilitar el guardado de un rol protegido', () => {
      iniciar({
        ...rolMock,
        id: 1,
      });

      const elemento: HTMLElement = fixture.nativeElement;

      const boton = elemento.querySelector<HTMLButtonElement>(
        'button[type="submit"]',
      );

      expect(boton?.disabled).toBe(true);
    });

    it('debería deshabilitar los botones durante el guardado', () => {
      const respuesta = new Subject<RolRespuesta>();

      rolServiceMock.crearRol.mockReturnValue(
        respuesta.asObservable(),
      );

      iniciar();
      completarFormulario();

      component.guardar();

      fixture.detectChanges();

      const elemento: HTMLElement = fixture.nativeElement;

      const botones = Array.from(
        elemento.querySelectorAll<HTMLButtonElement>(
          '.modal-footer button',
        ),
      );

      expect(botones).toHaveLength(2);

      expect(botones.every((boton) => boton.disabled)).toBe(true);

      expect(elemento.textContent).toContain('Guardando...');

      respuesta.complete();
    });
  });
});