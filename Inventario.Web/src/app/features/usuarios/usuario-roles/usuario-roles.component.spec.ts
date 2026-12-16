import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Rol } from '../../../models/rol.model';
import {
  AsignarRolUsuarioResponse,
  QuitarRolUsuarioResponse,
  Usuario,
  UsuarioRol,
  UsuarioRolesResponse,
} from '../../../models/usuario.model';
import { AuthService } from '../../../core/services/auth.service';
import { RolService } from '../../../core/services/rol.service';
import { UsuarioService } from '../../../core/services/usuario.service';
import { UsuarioRolesComponent } from './usuario-roles.component';

describe('UsuarioRolesComponent', () => {
  let component: UsuarioRolesComponent;
  let fixture: ComponentFixture<UsuarioRolesComponent>;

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

  const rolAsignado: UsuarioRol = {
    id: 2,
    nombre: 'Consulta Inventario',
    descripcion: 'Permite consultar el inventario.',
    activo: true,
    fechaAsignacion: '2026-12-14T15:00:00Z',
  };

  const rolesMock: Rol[] = [
    {
      id: 1,
      nombre: 'Administrador',
      descripcion: 'Administración completa del sistema.',
      activo: true,
      fechaCreacion: '2026-11-23T00:00:00Z',
    },
    {
      id: 2,
      nombre: 'Consulta Inventario',
      descripcion: 'Permite consultar el inventario.',
      activo: true,
      fechaCreacion: '2026-11-24T00:00:00Z',
    },
    {
      id: 3,
      nombre: 'Ventas',
      descripcion: 'Permite gestionar ventas.',
      activo: true,
      fechaCreacion: '2026-11-24T00:00:00Z',
    },
    {
      id: 7,
      nombre: 'Rol inactivo',
      descripcion: 'Rol temporal desactivado.',
      activo: false,
      fechaCreacion: '2026-12-14T00:00:00Z',
    },
  ];

  const respuestaRolesMock: UsuarioRolesResponse = {
    id: 4,
    nombre: 'Empleado',
    apellido: 'Prueba',
    nombreUsuario: 'empleado.prueba',
    activo: true,
    cantidadRoles: 1,
    roles: [rolAsignado],
  };

  const respuestaAsignacion: AsignarRolUsuarioResponse = {
    mensaje: 'Rol asignado correctamente.',
    usuarioId: 4,
    nombreUsuario: 'empleado.prueba',
    rolId: 3,
    rol: 'Ventas',
    fechaAsignacion: '2026-12-14T16:00:00Z',
  };

  const respuestaEliminacion: QuitarRolUsuarioResponse = {
    mensaje: 'Rol quitado correctamente.',
    usuarioId: 4,
    nombreUsuario: 'empleado.prueba',
    rolId: 2,
    rol: 'Consulta Inventario',
  };

  const usuarioServiceMock = {
    getRolesDelUsuario: vi.fn(),
    asignarRol: vi.fn(),
    quitarRol: vi.fn(),
  };

  const rolServiceMock = {
    getRoles: vi.fn(),
  };

  const authServiceMock = {
    hasPermission: vi.fn(),
    hasRole: vi.fn(),
  };

  beforeEach(async () => {
    usuarioServiceMock.getRolesDelUsuario.mockReset();
    usuarioServiceMock.asignarRol.mockReset();
    usuarioServiceMock.quitarRol.mockReset();
    rolServiceMock.getRoles.mockReset();
    authServiceMock.hasPermission.mockReset();
    authServiceMock.hasRole.mockReset();

    usuarioServiceMock.getRolesDelUsuario.mockReturnValue(
      of(respuestaRolesMock),
    );

    usuarioServiceMock.asignarRol.mockReturnValue(
      of(respuestaAsignacion),
    );

    usuarioServiceMock.quitarRol.mockReturnValue(
      of(respuestaEliminacion),
    );

    rolServiceMock.getRoles.mockReturnValue(of(rolesMock));

    authServiceMock.hasPermission.mockReturnValue(true);
    authServiceMock.hasRole.mockReturnValue(true);

    await TestBed.configureTestingModule({
      imports: [UsuarioRolesComponent],
      providers: [
        {
          provide: UsuarioService,
          useValue: usuarioServiceMock,
        },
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

    fixture = TestBed.createComponent(UsuarioRolesComponent);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('usuario', usuarioMock);
  });

  describe('inicialización', () => {
    it('debería crear el componente', () => {
      fixture.detectChanges();

      expect(component).toBeTruthy();
    });

    it('debería obtener los roles del usuario al inicializar', () => {
      fixture.detectChanges();

      expect(
        usuarioServiceMock.getRolesDelUsuario,
      ).toHaveBeenCalledWith(4);

      expect(component.rolesAsignados()).toEqual([rolAsignado]);
    });

    it('debería obtener el catálogo de roles activos', () => {
      fixture.detectChanges();

      expect(rolServiceMock.getRoles).toHaveBeenCalledWith({
        activo: true,
      });
    });

    it('debería calcular la cantidad de roles asignados', () => {
      fixture.detectChanges();

      expect(component.cantidadRoles()).toBe(1);
    });

    it('debería excluir los roles ya asignados', () => {
      fixture.detectChanges();

      expect(
        component.rolesDisponibles().some((rol) => rol.id === 2),
      ).toBe(false);
    });

    it('debería excluir los roles inactivos', () => {
      fixture.detectChanges();

      expect(
        component.rolesDisponibles().some((rol) => rol.id === 7),
      ).toBe(false);
    });

    it('debería mostrar solamente los roles activos disponibles', () => {
      fixture.detectChanges();

      expect(
        component.rolesDisponibles().map((rol) => rol.id),
      ).toEqual([1, 3]);
    });

    it('debería comenzar sin ningún rol seleccionado', () => {
      fixture.detectChanges();

      expect(component.rolSeleccionadoId()).toBeNull();
      expect(component.puedeAsignarRol()).toBe(false);
    });

    it('debería manejar un usuario sin roles asignados', () => {
      usuarioServiceMock.getRolesDelUsuario.mockReturnValue(
        of({
          ...respuestaRolesMock,
          cantidadRoles: 0,
          roles: [],
        }),
      );

      fixture.detectChanges();

      expect(component.rolesAsignados()).toEqual([]);
      expect(component.cantidadRoles()).toBe(0);
      expect(component.rolesDisponibles().length).toBe(3);
    });
  });

  describe('permisos', () => {
    it('debería permitir gestionar roles al administrador autorizado', () => {
      fixture.detectChanges();

      expect(component.puedeConsultarRoles()).toBe(true);
      expect(component.puedeGestionarRoles()).toBe(true);

      expect(authServiceMock.hasPermission).toHaveBeenCalledWith(
        'ROLES_GESTIONAR',
      );

      expect(authServiceMock.hasRole).toHaveBeenCalledWith(
        'Administrador',
      );
    });

    it('debería permitir únicamente consultar a un usuario no administrador', () => {
      authServiceMock.hasRole.mockReturnValue(false);

      fixture.detectChanges();

      expect(component.puedeConsultarRoles()).toBe(true);
      expect(component.puedeGestionarRoles()).toBe(false);
      expect(component.rolesAsignados()).toEqual([rolAsignado]);
      expect(rolServiceMock.getRoles).not.toHaveBeenCalled();
    });

    it('no debería consultar los roles sin el permiso correspondiente', () => {
      authServiceMock.hasPermission.mockReturnValue(false);

      fixture.detectChanges();

      expect(
        usuarioServiceMock.getRolesDelUsuario,
      ).not.toHaveBeenCalled();

      expect(rolServiceMock.getRoles).not.toHaveBeenCalled();
      expect(component.puedeGestionarRoles()).toBe(false);

      expect(component.errorMessage()).toBe(
        'No tiene autorización para consultar los roles del usuario.',
      );
    });

    it('no debería permitir asignar un rol sin ser administrador', () => {
      authServiceMock.hasRole.mockReturnValue(false);

      fixture.detectChanges();

      component.seleccionarRol(3);
      component.asignarRol();

      expect(usuarioServiceMock.asignarRol).not.toHaveBeenCalled();
    });

    it('no debería permitir quitar un rol sin ser administrador', () => {
      authServiceMock.hasRole.mockReturnValue(false);

      fixture.detectChanges();

      component.solicitarQuitarRol(rolAsignado);
      component.confirmarQuitarRol();

      expect(usuarioServiceMock.quitarRol).not.toHaveBeenCalled();
      expect(component.rolPendienteQuitar()).toBeNull();
    });
  });

  describe('estado de carga', () => {
    it('debería mantener la carga activa hasta recibir las respuestas', () => {
      const respuesta = new Subject<UsuarioRolesResponse>();

      usuarioServiceMock.getRolesDelUsuario.mockReturnValue(respuesta);

      fixture.detectChanges();

      expect(component.isLoading()).toBe(true);

      respuesta.next(respuestaRolesMock);
      respuesta.complete();

      expect(component.isLoading()).toBe(false);
      expect(component.rolesAsignados()).toEqual([rolAsignado]);
    });

    it('debería evitar consultas simultáneas', () => {
      const respuesta = new Subject<UsuarioRolesResponse>();

      usuarioServiceMock.getRolesDelUsuario.mockReturnValue(respuesta);

      fixture.detectChanges();

      component.cargarRoles();
      component.cargarRoles();

      expect(
        usuarioServiceMock.getRolesDelUsuario,
      ).toHaveBeenCalledTimes(1);

      respuesta.next(respuestaRolesMock);
      respuesta.complete();
    });

    it('debería actualizar los roles mediante una nueva consulta', () => {
      fixture.detectChanges();

      component.cargarRoles();

      expect(
        usuarioServiceMock.getRolesDelUsuario,
      ).toHaveBeenCalledTimes(2);

      expect(rolServiceMock.getRoles).toHaveBeenCalledTimes(2);
    });

    it('debería manejar un error al cargar los roles asignados', () => {
      usuarioServiceMock.getRolesDelUsuario.mockReturnValue(
        throwError(() => new Error('Error de carga')),
      );

      fixture.detectChanges();

      expect(component.errorMessage()).toBe(
        'No se pudieron cargar los roles del usuario.',
      );

      expect(component.isLoading()).toBe(false);
    });

    it('debería manejar un error al cargar el catálogo de roles', () => {
      rolServiceMock.getRoles.mockReturnValue(
        throwError(() => new Error('Error de carga')),
      );

      fixture.detectChanges();

      expect(component.errorMessage()).toBe(
        'No se pudieron cargar los roles del usuario.',
      );
    });

    it('debería limpiar el error al reintentar correctamente', () => {
      usuarioServiceMock.getRolesDelUsuario.mockReturnValue(
        throwError(() => new Error('Error de carga')),
      );

      fixture.detectChanges();

      usuarioServiceMock.getRolesDelUsuario.mockReturnValue(
        of(respuestaRolesMock),
      );

      component.cargarRoles();

      expect(component.errorMessage()).toBeNull();
      expect(component.rolesAsignados()).toEqual([rolAsignado]);
    });
  });

  describe('selección de roles', () => {
    it('debería seleccionar un rol disponible', () => {
      fixture.detectChanges();

      component.seleccionarRol(3);

      expect(component.rolSeleccionadoId()).toBe(3);
      expect(component.puedeAsignarRol()).toBe(true);
    });

    it('no debería seleccionar un rol ya asignado', () => {
      fixture.detectChanges();

      component.seleccionarRol(2);

      expect(component.rolSeleccionadoId()).toBeNull();
      expect(component.puedeAsignarRol()).toBe(false);
    });

    it('no debería seleccionar un rol inactivo', () => {
      fixture.detectChanges();

      component.seleccionarRol(7);

      expect(component.rolSeleccionadoId()).toBeNull();
    });

    it('no debería seleccionar un rol inexistente', () => {
      fixture.detectChanges();

      component.seleccionarRol(999);

      expect(component.rolSeleccionadoId()).toBeNull();
    });

    it('debería permitir limpiar la selección', () => {
      fixture.detectChanges();

      component.seleccionarRol(3);
      component.seleccionarRol(null);

      expect(component.rolSeleccionadoId()).toBeNull();
    });

    it('debería impedir la selección para usuarios inactivos', () => {
      usuarioServiceMock.getRolesDelUsuario.mockReturnValue(
        of({
          ...respuestaRolesMock,
          activo: false,
        }),
      );

      fixture.detectChanges();

      component.seleccionarRol(3);

      expect(component.usuarioActivo()).toBe(false);
      expect(component.rolSeleccionadoId()).toBeNull();
      expect(component.puedeAsignarRol()).toBe(false);
    });
  });

  describe('asignación de roles', () => {
    it('debería asignar el rol seleccionado', () => {
      fixture.detectChanges();

      component.seleccionarRol(3);
      component.asignarRol();

      expect(usuarioServiceMock.asignarRol).toHaveBeenCalledTimes(1);
      expect(usuarioServiceMock.asignarRol).toHaveBeenCalledWith(4, 3);
    });

    it('debería incorporar el nuevo rol al listado', () => {
      fixture.detectChanges();

      component.seleccionarRol(3);
      component.asignarRol();

      expect(component.rolesAsignados().length).toBe(2);

      expect(
        component.rolesAsignados().some((rol) => rol.id === 3),
      ).toBe(true);
    });

    it('debería retirar el rol asignado del catálogo disponible', () => {
      fixture.detectChanges();

      component.seleccionarRol(3);
      component.asignarRol();

      expect(
        component.rolesDisponibles().some((rol) => rol.id === 3),
      ).toBe(false);
    });

    it('debería mostrar el mensaje de asignación exitosa', () => {
      fixture.detectChanges();

      component.seleccionarRol(3);
      component.asignarRol();

      expect(component.successMessage()).toBe(
        'Rol asignado correctamente.',
      );
    });

    it('debería limpiar la selección después de asignar', () => {
      fixture.detectChanges();

      component.seleccionarRol(3);
      component.asignarRol();

      expect(component.rolSeleccionadoId()).toBeNull();
    });

    it('no debería asignar sin seleccionar un rol', () => {
      fixture.detectChanges();

      component.asignarRol();

      expect(usuarioServiceMock.asignarRol).not.toHaveBeenCalled();
    });

    it('no debería asignar roles duplicados', () => {
      fixture.detectChanges();

      component.seleccionarRol(2);
      component.asignarRol();

      expect(usuarioServiceMock.asignarRol).not.toHaveBeenCalled();
    });

    it('no debería asignar roles inactivos', () => {
      fixture.detectChanges();

      component.seleccionarRol(7);
      component.asignarRol();

      expect(usuarioServiceMock.asignarRol).not.toHaveBeenCalled();
    });

    it('no debería asignar roles a usuarios inactivos', () => {
      usuarioServiceMock.getRolesDelUsuario.mockReturnValue(
        of({
          ...respuestaRolesMock,
          activo: false,
        }),
      );

      fixture.detectChanges();

      component.rolSeleccionadoId.set(3);
      component.asignarRol();

      expect(usuarioServiceMock.asignarRol).not.toHaveBeenCalled();
    });

    it('debería evitar asignaciones simultáneas', () => {
      const respuesta = new Subject<AsignarRolUsuarioResponse>();

      usuarioServiceMock.asignarRol.mockReturnValue(respuesta);

      fixture.detectChanges();

      component.seleccionarRol(3);
      component.asignarRol();
      component.asignarRol();

      expect(component.isSaving()).toBe(true);
      expect(usuarioServiceMock.asignarRol).toHaveBeenCalledTimes(1);

      respuesta.next(respuestaAsignacion);
      respuesta.complete();

      expect(component.isSaving()).toBe(false);
    });

    it('debería manejar un conflicto durante la asignación', () => {
      usuarioServiceMock.asignarRol.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 409,
              error: 'El usuario ya tiene asignado este rol.',
            }),
        ),
      );

      fixture.detectChanges();

      component.seleccionarRol(3);
      component.asignarRol();

      expect(component.errorMessage()).toBe(
        'El usuario ya tiene asignado este rol.',
      );

      expect(component.cantidadRoles()).toBe(1);
      expect(component.isSaving()).toBe(false);
    });

    it('debería impedir asignaciones mientras hay una eliminación pendiente', () => {
      fixture.detectChanges();

      component.seleccionarRol(3);
      component.solicitarQuitarRol(rolAsignado);
      component.asignarRol();

      expect(usuarioServiceMock.asignarRol).not.toHaveBeenCalled();
    });
  });

  describe('eliminación de roles', () => {
    it('debería solicitar confirmación antes de quitar un rol', () => {
      fixture.detectChanges();

      component.solicitarQuitarRol(rolAsignado);

      expect(component.rolPendienteQuitar()).toEqual(rolAsignado);
      expect(usuarioServiceMock.quitarRol).not.toHaveBeenCalled();
    });

    it('debería cancelar la eliminación del rol', () => {
      fixture.detectChanges();

      component.solicitarQuitarRol(rolAsignado);
      component.cancelarQuitarRol();

      expect(component.rolPendienteQuitar()).toBeNull();
      expect(usuarioServiceMock.quitarRol).not.toHaveBeenCalled();
    });

    it('debería quitar el rol después de confirmar', () => {
      fixture.detectChanges();

      component.solicitarQuitarRol(rolAsignado);
      component.confirmarQuitarRol();

      expect(usuarioServiceMock.quitarRol).toHaveBeenCalledWith(4, 2);
    });

    it('debería retirar el rol eliminado del listado', () => {
      fixture.detectChanges();

      component.solicitarQuitarRol(rolAsignado);
      component.confirmarQuitarRol();

      expect(component.rolesAsignados()).toEqual([]);
      expect(component.cantidadRoles()).toBe(0);
    });

    it('debería devolver un rol activo eliminado al catálogo disponible', () => {
      fixture.detectChanges();

      component.solicitarQuitarRol(rolAsignado);
      component.confirmarQuitarRol();

      expect(
        component.rolesDisponibles().some((rol) => rol.id === 2),
      ).toBe(true);
    });

    it('debería mostrar el mensaje de eliminación exitosa', () => {
      fixture.detectChanges();

      component.solicitarQuitarRol(rolAsignado);
      component.confirmarQuitarRol();

      expect(component.successMessage()).toBe(
        'Rol quitado correctamente.',
      );

      expect(component.rolPendienteQuitar()).toBeNull();
    });

    it('no debería quitar un rol sin confirmación previa', () => {
      fixture.detectChanges();

      component.confirmarQuitarRol();

      expect(usuarioServiceMock.quitarRol).not.toHaveBeenCalled();
    });

    it('no debería solicitar la eliminación de un rol no asignado', () => {
      fixture.detectChanges();

      component.solicitarQuitarRol({
        ...rolAsignado,
        id: 999,
      });

      expect(component.rolPendienteQuitar()).toBeNull();
    });

    it('debería permitir quitar roles de un usuario inactivo', () => {
      usuarioServiceMock.getRolesDelUsuario.mockReturnValue(
        of({
          ...respuestaRolesMock,
          activo: false,
        }),
      );

      fixture.detectChanges();

      component.solicitarQuitarRol(rolAsignado);
      component.confirmarQuitarRol();

      expect(usuarioServiceMock.quitarRol).toHaveBeenCalledWith(4, 2);
    });

    it('debería permitir quitar un rol inactivo asignado', () => {
      const rolInactivo = {
        ...rolAsignado,
        activo: false,
      };

      usuarioServiceMock.getRolesDelUsuario.mockReturnValue(
        of({
          ...respuestaRolesMock,
          roles: [rolInactivo],
        }),
      );

      fixture.detectChanges();

      component.solicitarQuitarRol(rolInactivo);
      component.confirmarQuitarRol();

      expect(usuarioServiceMock.quitarRol).toHaveBeenCalledWith(4, 2);
    });

    it('debería evitar eliminaciones simultáneas', () => {
      const respuesta = new Subject<QuitarRolUsuarioResponse>();

      usuarioServiceMock.quitarRol.mockReturnValue(respuesta);

      fixture.detectChanges();

      component.solicitarQuitarRol(rolAsignado);
      component.confirmarQuitarRol();
      component.confirmarQuitarRol();

      expect(usuarioServiceMock.quitarRol).toHaveBeenCalledTimes(1);

      respuesta.next(respuestaEliminacion);
      respuesta.complete();

      expect(component.isSaving()).toBe(false);
    });

    it('debería impedir cancelar una eliminación en curso', () => {
      const respuesta = new Subject<QuitarRolUsuarioResponse>();

      usuarioServiceMock.quitarRol.mockReturnValue(respuesta);

      fixture.detectChanges();

      component.solicitarQuitarRol(rolAsignado);
      component.confirmarQuitarRol();
      component.cancelarQuitarRol();

      expect(component.rolPendienteQuitar()).toEqual(rolAsignado);

      respuesta.next(respuestaEliminacion);
      respuesta.complete();
    });

    it('debería mostrar el error de protección del último administrador', () => {
      usuarioServiceMock.quitarRol.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 409,
              error:
                'No se puede quitar el rol al último administrador activo.',
            }),
        ),
      );

      fixture.detectChanges();

      component.solicitarQuitarRol(rolAsignado);
      component.confirmarQuitarRol();

      expect(component.errorMessage()).toBe(
        'No se puede quitar el rol al último administrador activo.',
      );

      expect(component.rolesAsignados()).toEqual([rolAsignado]);
      expect(component.isSaving()).toBe(false);
    });
  });

  describe('manejo de errores', () => {
    it.each([
      {
        status: 401,
        esperado: 'Su sesión no es válida. Inicie sesión nuevamente.',
      },
      {
        status: 403,
        esperado: 'No tiene autorización para realizar esta operación.',
      },
      {
        status: 404,
        esperado: 'No se encontró el usuario o el rol solicitado.',
      },
      {
        status: 409,
        esperado: 'Existe un conflicto con la asignación del rol.',
      },
      {
        status: 0,
        esperado: 'No se pudo conectar con el servidor.',
      },
      {
        status: 500,
        esperado: 'No se pudo asignar el rol.',
      },
    ])(
      'debería manejar el error HTTP $status',
      ({ status, esperado }) => {
        usuarioServiceMock.asignarRol.mockReturnValue(
          throwError(
            () =>
              new HttpErrorResponse({
                status,
              }),
          ),
        );

        fixture.detectChanges();

        component.seleccionarRol(3);
        component.asignarRol();

        expect(component.errorMessage()).toBe(esperado);
        expect(component.isSaving()).toBe(false);
      },
    );

    it('debería manejar mensajes de error en formato JSON', () => {
      usuarioServiceMock.asignarRol.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 409,
              error: {
                mensaje: 'El rol ya está asignado.',
              },
            }),
        ),
      );

      fixture.detectChanges();

      component.seleccionarRol(3);
      component.asignarRol();

      expect(component.errorMessage()).toBe(
        'El rol ya está asignado.',
      );
    });

    it('debería limpiar los errores al reintentar una asignación', () => {
      usuarioServiceMock.asignarRol.mockReturnValue(
        throwError(() => new Error('Error inesperado')),
      );

      fixture.detectChanges();

      component.seleccionarRol(3);
      component.asignarRol();

      expect(component.errorMessage()).not.toBeNull();

      usuarioServiceMock.asignarRol.mockReturnValue(
        of(respuestaAsignacion),
      );

      component.asignarRol();

      expect(component.errorMessage()).toBeNull();
      expect(component.successMessage()).toBe(
        'Rol asignado correctamente.',
      );
    });
  });

  describe('formato de fechas', () => {
    it('debería formatear fechas en horario argentino de 24 horas', () => {
      expect(
        component.formatearFecha('2026-12-14T17:30:00Z'),
      ).toContain('14:30');
    });

    it('debería interpretar las fechas sin zona horaria como UTC', () => {
      expect(
        component.formatearFecha('2026-12-14T17:30:00'),
      ).toContain('14:30');
    });

    it.each([null, '', 'fecha inválida'])(
      'debería manejar una fecha inválida o inexistente',
      (fecha) => {
        expect(component.formatearFecha(fecha)).toBe('Sin registro');
      },
    );
  });

  describe('cierre del modal', () => {
    it('debería emitir el evento cerrado', () => {
      fixture.detectChanges();

      const cerrar = vi.fn();

      component.cerrado.subscribe(cerrar);
      component.cerrar();

      expect(cerrar).toHaveBeenCalledTimes(1);
    });

    it('debería cerrar mediante el botón Cerrar', () => {
      fixture.detectChanges();

      const cerrar = vi.fn();

      component.cerrado.subscribe(cerrar);

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector('.close-button');

      boton.click();

      expect(cerrar).toHaveBeenCalledTimes(1);
    });

    it('debería cerrar mediante la tecla Escape', () => {
      fixture.detectChanges();

      const cerrar = vi.fn();

      component.cerrado.subscribe(cerrar);

      document.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
        }),
      );

      expect(cerrar).toHaveBeenCalledTimes(1);
    });

    it('no debería cerrar durante una asignación', () => {
      const respuesta = new Subject<AsignarRolUsuarioResponse>();

      usuarioServiceMock.asignarRol.mockReturnValue(respuesta);

      fixture.detectChanges();

      const cerrar = vi.fn();

      component.cerrado.subscribe(cerrar);
      component.seleccionarRol(3);
      component.asignarRol();
      component.cerrar();

      expect(cerrar).not.toHaveBeenCalled();

      respuesta.next(respuestaAsignacion);
      respuesta.complete();
    });

    it('no debería cerrar con Escape durante una eliminación', () => {
      const respuesta = new Subject<QuitarRolUsuarioResponse>();

      usuarioServiceMock.quitarRol.mockReturnValue(respuesta);

      fixture.detectChanges();

      const cerrar = vi.fn();

      component.cerrado.subscribe(cerrar);
      component.solicitarQuitarRol(rolAsignado);
      component.confirmarQuitarRol();

      document.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
        }),
      );

      expect(cerrar).not.toHaveBeenCalled();

      respuesta.next(respuestaEliminacion);
      respuesta.complete();
    });
  });

  describe('interfaz y accesibilidad', () => {
    it('debería mostrar el título del modal', () => {
      fixture.detectChanges();

      const titulo: HTMLElement =
        fixture.nativeElement.querySelector('h2');

      expect(titulo.textContent).toContain('Roles del usuario');
    });

    it('debería mostrar la información del usuario', () => {
      fixture.detectChanges();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(elemento.textContent).toContain('Empleado Prueba');
      expect(elemento.textContent).toContain('empleado.prueba');
    });

    it('debería mostrar los roles asignados', () => {
      fixture.detectChanges();

      const tarjeta: HTMLElement =
        fixture.nativeElement.querySelector('.role-card');

      expect(tarjeta.textContent).toContain('Consulta Inventario');
      expect(tarjeta.textContent).toContain(
        'Permite consultar el inventario.',
      );
    });

    it('debería mostrar el estado vacío cuando no hay roles asignados', () => {
      usuarioServiceMock.getRolesDelUsuario.mockReturnValue(
        of({
          ...respuestaRolesMock,
          cantidadRoles: 0,
          roles: [],
        }),
      );

      fixture.detectChanges();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(elemento.textContent).toContain('Sin roles asignados');
    });

    it('debería ocultar las opciones de administración a usuarios no administradores', () => {
      authServiceMock.hasRole.mockReturnValue(false);

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.remove-button'),
      ).toBeNull();

      expect(
        fixture.nativeElement.querySelector('.assignment-section'),
      ).toBeNull();
    });

    it('debería mostrar la advertencia para usuarios inactivos', () => {
      usuarioServiceMock.getRolesDelUsuario.mockReturnValue(
        of({
          ...respuestaRolesMock,
          activo: false,
        }),
      );

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain(
        'No se pueden asignar nuevos roles a un usuario inactivo.',
      );

      expect(
        fixture.nativeElement.querySelector('#rolDisponible'),
      ).toBeNull();
    });

    it('debería mostrar un mensaje cuando no hay roles disponibles', () => {
      rolServiceMock.getRoles.mockReturnValue(of([]));

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain(
        'No hay roles activos disponibles para asignar.',
      );
    });

    it('debería mostrar la confirmación al solicitar quitar un rol', () => {
      fixture.detectChanges();

      component.solicitarQuitarRol(rolAsignado);
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.remove-confirmation'),
      ).not.toBeNull();
    });

    it('debería identificar el modal como diálogo', () => {
      fixture.detectChanges();

      const dialogo: HTMLElement =
        fixture.nativeElement.querySelector('[role="dialog"]');

      expect(dialogo).not.toBeNull();
      expect(dialogo.getAttribute('aria-modal')).toBe('true');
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