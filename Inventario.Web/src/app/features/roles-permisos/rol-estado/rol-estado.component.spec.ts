import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Permisos } from '../../../core/constants/permisos.constants';
import { AuthService } from '../../../core/services/auth.service';
import { RolService } from '../../../core/services/rol.service';
import { EstadoRolRespuesta, Rol } from '../../../models/rol.model';
import { RolEstadoComponent } from './rol-estado.component';

describe('RolEstadoComponent', () => {
  let fixture: ComponentFixture<RolEstadoComponent>;
  let component: RolEstadoComponent;

  const rolActivoMock: Rol = {
    id: 2,
    nombre: 'Consulta Inventario',
    descripcion: 'Permite consultar productos.',
    activo: true,
    fechaCreacion: '2026-11-24T00:00:00Z',
  };

  const rolInactivoMock: Rol = {
    ...rolActivoMock,
    activo: false,
  };

  const rolActivadoMock: EstadoRolRespuesta = {
    mensaje: 'Rol activado correctamente.',
    id: rolActivoMock.id,
    nombre: rolActivoMock.nombre,
    activo: true,
  };

  const rolDesactivadoMock: EstadoRolRespuesta = {
    mensaje: 'Rol desactivado correctamente.',
    id: rolActivoMock.id,
    nombre: rolActivoMock.nombre,
    activo: false,
  };

  const rolServiceMock = {
    activarRol: vi.fn(),
    desactivarRol: vi.fn(),
  };

  const authServiceMock = {
    hasPermission: vi.fn(),
    hasRole: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    authServiceMock.hasPermission.mockReturnValue(true);
    authServiceMock.hasRole.mockReturnValue(true);

    rolServiceMock.activarRol.mockReturnValue(
      of(rolActivadoMock),
    );

    rolServiceMock.desactivarRol.mockReturnValue(
      of(rolDesactivadoMock),
    );

    await TestBed.configureTestingModule({
      imports: [RolEstadoComponent],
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

  function iniciar(rol: Rol = rolActivoMock): void {
    fixture = TestBed.createComponent(RolEstadoComponent);

    component = fixture.componentInstance;

    fixture.componentRef.setInput('rol', rol);

    fixture.detectChanges();
  }

  describe('inicialización', () => {
    it('debería crear el componente', () => {
      iniciar();

      expect(component).toBeTruthy();
    });

    it('debería iniciar en modo desactivación con un rol activo', () => {
      iniciar();

      expect(component.esDesactivacion()).toBe(true);

      expect(component.titulo()).toBe('Desactivar rol');

      expect(component.isSaving()).toBe(false);

      expect(component.errorMessage()).toBeNull();
    });

    it('debería iniciar en modo activación con un rol inactivo', () => {
      iniciar(rolInactivoMock);

      expect(component.esDesactivacion()).toBe(false);

      expect(component.titulo()).toBe('Activar rol');
    });
  });

  describe('cambio de estado', () => {
    it('debería desactivar un rol activo', () => {
      iniciar();

      const guardado = vi.fn();

      component.guardado.subscribe(guardado);

      component.confirmar();

      expect(
        rolServiceMock.desactivarRol,
      ).toHaveBeenCalledExactlyOnceWith(rolActivoMock.id);

      expect(rolServiceMock.activarRol).not.toHaveBeenCalled();

      expect(guardado).toHaveBeenCalledExactlyOnceWith(
        rolDesactivadoMock,
      );

      expect(component.isSaving()).toBe(false);
    });

    it('debería activar un rol inactivo', () => {
      iniciar(rolInactivoMock);

      const guardado = vi.fn();

      component.guardado.subscribe(guardado);

      component.confirmar();

      expect(
        rolServiceMock.activarRol,
      ).toHaveBeenCalledExactlyOnceWith(rolInactivoMock.id);

      expect(
        rolServiceMock.desactivarRol,
      ).not.toHaveBeenCalled();

      expect(guardado).toHaveBeenCalledExactlyOnceWith(
        rolActivadoMock,
      );
    });

    it('debería impedir solicitudes simultáneas', () => {
      const respuesta = new Subject<EstadoRolRespuesta>();

      rolServiceMock.desactivarRol.mockReturnValue(
        respuesta.asObservable(),
      );

      iniciar();

      component.confirmar();
      component.confirmar();

      expect(component.isSaving()).toBe(true);

      expect(
        rolServiceMock.desactivarRol,
      ).toHaveBeenCalledOnce();

      respuesta.complete();

      expect(component.isSaving()).toBe(false);
    });

    it('debería permitir reintentar después de un error', () => {
      rolServiceMock.desactivarRol
        .mockReturnValueOnce(
          throwError(
            () =>
              new HttpErrorResponse({
                status: 409,
                error: 'Existe una operación simultánea.',
              }),
          ),
        )
        .mockReturnValueOnce(of(rolDesactivadoMock));

      iniciar();

      component.confirmar();

      expect(component.errorMessage()).not.toBeNull();

      component.confirmar();

      expect(component.errorMessage()).toBeNull();

      expect(
        rolServiceMock.desactivarRol,
      ).toHaveBeenCalledTimes(2);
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

    it('debería bloquear la operación sin el permiso requerido', () => {
      authServiceMock.hasPermission.mockReturnValue(false);

      iniciar();

      component.confirmar();

      expect(component.motivoBloqueo()).toBe(
        'No tiene autorización para realizar esta operación.',
      );

      expect(
        rolServiceMock.desactivarRol,
      ).not.toHaveBeenCalled();
    });

    it('debería bloquear la operación a usuarios no administradores', () => {
      authServiceMock.hasRole.mockReturnValue(false);

      iniciar(rolInactivoMock);

      component.confirmar();

      expect(component.motivoBloqueo()).toBe(
        'No tiene autorización para realizar esta operación.',
      );

      expect(rolServiceMock.activarRol).not.toHaveBeenCalled();
    });

    it('debería proteger el rol Administrador', () => {
      iniciar({
        ...rolActivoMock,
        id: 1,
        nombre: 'Administrador',
      });

      component.confirmar();

      expect(component.motivoBloqueo()).toBe(
        'No se puede cambiar el estado del rol Administrador.',
      );

      expect(
        rolServiceMock.desactivarRol,
      ).not.toHaveBeenCalled();

      expect(rolServiceMock.activarRol).not.toHaveBeenCalled();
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
        error: 'El ID del rol debe ser mayor que cero.',
        mensaje: 'El ID del rol debe ser mayor que cero.',
      },
      {
        status: 400,
        error: null,
        mensaje: 'La solicitud no es válida.',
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
        error: 'El rol ya se encuentra desactivado.',
        mensaje: 'El rol ya se encuentra desactivado.',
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
        mensaje: 'Existe un conflicto con el estado del rol.',
      },
      {
        status: 500,
        error: null,
        mensaje:
          'No se pudo cambiar el estado del rol. Intente nuevamente.',
      },
    ])(
      'debería manejar el error HTTP $status',
      ({ status, error, mensaje }) => {
        rolServiceMock.desactivarRol.mockReturnValue(
          throwError(
            () => new HttpErrorResponse({ status, error }),
          ),
        );

        iniciar();

        const guardado = vi.fn();

        component.guardado.subscribe(guardado);

        component.confirmar();

        expect(component.errorMessage()).toBe(mensaje);

        expect(component.isSaving()).toBe(false);

        expect(guardado).not.toHaveBeenCalled();
      },
    );

    it('debería manejar un error durante la activación', () => {
      rolServiceMock.activarRol.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 409,
              error: 'El rol ya se encuentra activado.',
            }),
        ),
      );

      iniciar(rolInactivoMock);

      component.confirmar();

      expect(component.errorMessage()).toBe(
        'El rol ya se encuentra activado.',
      );
    });

    it('debería manejar errores desconocidos', () => {
      rolServiceMock.desactivarRol.mockReturnValue(
        throwError(() => new Error('Error desconocido')),
      );

      iniciar();

      component.confirmar();

      expect(component.errorMessage()).toBe(
        'No se pudo cambiar el estado del rol. Intente nuevamente.',
      );
    });
  });

  describe('cierre del modal', () => {
    it('debería emitir la cancelación', () => {
      iniciar();

      const cancelado = vi.fn();

      component.cancelado.subscribe(cancelado);

      component.cerrar();

      expect(cancelado).toHaveBeenCalledOnce();
    });

    it('debería cerrar mediante Escape', () => {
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

    it('debería impedir el cierre mientras procesa la solicitud', () => {
      const respuesta = new Subject<EstadoRolRespuesta>();

      rolServiceMock.desactivarRol.mockReturnValue(
        respuesta.asObservable(),
      );

      iniciar();

      const cancelado = vi.fn();

      component.cancelado.subscribe(cancelado);

      component.confirmar();
      component.cerrar();

      document.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
        }),
      );

      expect(cancelado).not.toHaveBeenCalled();

      respuesta.complete();
    });
  });

  describe('interfaz', () => {
    it('debería mostrar los datos del rol seleccionado', () => {
      iniciar();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(elemento.textContent).toContain(rolActivoMock.nombre);

      expect(elemento.textContent).toContain(
        rolActivoMock.descripcion,
      );
    });

    it('debería mostrar el botón de desactivación', () => {
      iniciar();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(
        elemento.querySelector('.btn-danger')?.textContent,
      ).toContain('Desactivar rol');
    });

    it('debería mostrar el botón de activación', () => {
      iniciar(rolInactivoMock);

      const elemento: HTMLElement = fixture.nativeElement;

      expect(
        elemento.querySelector('.btn-success')?.textContent,
      ).toContain('Activar rol');
    });

    it('debería deshabilitar la confirmación del rol Administrador', () => {
      iniciar({
        ...rolActivoMock,
        id: 1,
      });

      const elemento: HTMLElement = fixture.nativeElement;

      const boton = elemento.querySelector<HTMLButtonElement>(
        '.btn-danger',
      );

      expect(boton?.disabled).toBe(true);
    });

    it('debería deshabilitar los botones durante la solicitud', () => {
      const respuesta = new Subject<EstadoRolRespuesta>();

      rolServiceMock.desactivarRol.mockReturnValue(
        respuesta.asObservable(),
      );

      iniciar();

      component.confirmar();

      fixture.detectChanges();

      const elemento: HTMLElement = fixture.nativeElement;

      const botones = Array.from(
        elemento.querySelectorAll<HTMLButtonElement>(
          '.modal-footer button',
        ),
      );

      expect(botones).toHaveLength(2);

      expect(botones.every((boton) => boton.disabled)).toBe(true);

      expect(elemento.textContent).toContain('Procesando...');

      respuesta.complete();
    });
  });
});