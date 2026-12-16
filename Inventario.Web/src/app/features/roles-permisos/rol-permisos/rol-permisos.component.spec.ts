import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Permisos } from '../../../core/constants/permisos.constants';
import { AuthService } from '../../../core/services/auth.service';
import { PermisoService } from '../../../core/services/permiso.service';
import { RolService } from '../../../core/services/rol.service';
import {
  Permiso,
  PermisoAsignado,
} from '../../../models/permiso.model';
import {
  AsignarPermisoRespuesta,
  Rol,
  RolPermisoRespuesta,
  RolPermisos,
} from '../../../models/rol.model';
import { RolPermisosComponent } from './rol-permisos.component';

describe('RolPermisosComponent', () => {
  let fixture: ComponentFixture<RolPermisosComponent>;
  let component: RolPermisosComponent;

  const rolMock: Rol = {
    id: 2,
    nombre: 'Consulta Inventario',
    descripcion: 'Permite consultar productos.',
    activo: true,
    fechaCreacion: '2026-11-24T00:00:00Z',
  };

  const asignadoMock: PermisoAsignado = {
    id: 1,
    nombre: 'Ver productos',
    codigo: 'PRODUCTOS_VER',
    descripcion: 'Permite consultar productos.',
    activo: true,
    fechaAsignacion: '2026-12-15T14:00:00Z',
  };

  const disponibleMock: Permiso = {
    id: 15,
    nombre: 'Gestionar usuarios',
    codigo: 'USUARIOS_GESTIONAR',
    descripcion: 'Permite administrar usuarios.',
    activo: true,
    fechaCreacion: '2026-11-23T00:00:00Z',
  };

  const inactivoMock: Permiso = {
    id: 20,
    nombre: 'Permiso de prueba',
    codigo: 'PERMISO_PRUEBA',
    descripcion: 'Permiso temporal.',
    activo: false,
    fechaCreacion: '2026-12-15T14:00:00Z',
  };

  const catalogoMock: Permiso[] = [
    {
      id: asignadoMock.id,
      nombre: asignadoMock.nombre,
      codigo: asignadoMock.codigo,
      descripcion: asignadoMock.descripcion,
      activo: asignadoMock.activo,
      fechaCreacion: '2026-11-23T00:00:00Z',
    },
    disponibleMock,
    inactivoMock,
  ];

  const detalleMock: RolPermisos = {
    id: rolMock.id,
    nombre: rolMock.nombre,
    activo: true,
    cantidadPermisos: 1,
    permisos: [asignadoMock],
  };

  const nuevoAsignadoMock: PermisoAsignado = {
    id: disponibleMock.id,
    nombre: disponibleMock.nombre,
    codigo: disponibleMock.codigo,
    descripcion: disponibleMock.descripcion,
    activo: true,
    fechaAsignacion: '2026-12-15T15:00:00Z',
  };

  const asignacionRespuestaMock: AsignarPermisoRespuesta = {
    mensaje: 'Permiso asignado correctamente.',
    rolId: rolMock.id,
    rol: rolMock.nombre,
    permisoId: disponibleMock.id,
    permiso: disponibleMock.nombre,
    codigo: disponibleMock.codigo,
    fechaAsignacion: nuevoAsignadoMock.fechaAsignacion,
  };

  const eliminacionRespuestaMock: RolPermisoRespuesta = {
    mensaje: 'Permiso quitado correctamente.',
    rolId: rolMock.id,
    rol: rolMock.nombre,
    permisoId: asignadoMock.id,
    permiso: asignadoMock.nombre,
    codigo: asignadoMock.codigo,
  };

  const rolServiceMock = {
    getPermisosDelRol: vi.fn(),
    asignarPermiso: vi.fn(),
    quitarPermiso: vi.fn(),
  };

  const permisoServiceMock = {
    getPermisos: vi.fn(),
  };

  const authServiceMock = {
    hasPermission: vi.fn(),
    hasRole: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    authServiceMock.hasPermission.mockReturnValue(true);
    authServiceMock.hasRole.mockReturnValue(true);

    rolServiceMock.getPermisosDelRol.mockReturnValue(
      of(detalleMock),
    );

    permisoServiceMock.getPermisos.mockReturnValue(
      of(catalogoMock),
    );

    rolServiceMock.asignarPermiso.mockReturnValue(
      of(asignacionRespuestaMock),
    );

    rolServiceMock.quitarPermiso.mockReturnValue(
      of(eliminacionRespuestaMock),
    );

    await TestBed.configureTestingModule({
      imports: [RolPermisosComponent],
      providers: [
        {
          provide: RolService,
          useValue: rolServiceMock,
        },
        {
          provide: PermisoService,
          useValue: permisoServiceMock,
        },
        {
          provide: AuthService,
          useValue: authServiceMock,
        },
      ],
    }).compileComponents();
  });

  function iniciar(rol: Rol = rolMock): void {
    fixture = TestBed.createComponent(RolPermisosComponent);

    component = fixture.componentInstance;

    fixture.componentRef.setInput('rol', rol);

    fixture.detectChanges();
  }

  describe('inicialización y consultas', () => {
    it('debería crear el componente', () => {
      iniciar();

      expect(component).toBeTruthy();
    });

    it('debería consultar los permisos del rol y el catálogo', () => {
      iniciar();

      expect(
        rolServiceMock.getPermisosDelRol,
      ).toHaveBeenCalledExactlyOnceWith(rolMock.id);

      expect(
        permisoServiceMock.getPermisos,
      ).toHaveBeenCalledOnce();

      expect(component.detalle()).toEqual(detalleMock);
      expect(component.catalogo()).toEqual(catalogoMock);
      expect(component.isLoading()).toBe(false);
    });

    it('debería separar los permisos asignados de los disponibles', () => {
      iniciar();

      expect(component.permisosAsignados()).toEqual([
        asignadoMock,
      ]);

      expect(component.permisosDisponibles()).toEqual([
        disponibleMock,
        inactivoMock,
      ]);

      expect(component.cantidadAsignados()).toBe(1);
      expect(component.cantidadDisponibles()).toBe(2);
    });

    it('debería controlar el estado de carga', () => {
      const respuesta = new Subject<RolPermisos>();

      rolServiceMock.getPermisosDelRol.mockReturnValue(
        respuesta.asObservable(),
      );

      iniciar();

      expect(component.isLoading()).toBe(true);

      respuesta.next(detalleMock);
      respuesta.complete();

      expect(component.isLoading()).toBe(false);

      expect(component.detalle()).toEqual(detalleMock);
    });

    it('debería impedir consultas simultáneas', () => {
      const respuesta = new Subject<RolPermisos>();

      rolServiceMock.getPermisosDelRol.mockReturnValue(
        respuesta.asObservable(),
      );

      iniciar();

      component.cargarDatos();

      expect(
        rolServiceMock.getPermisosDelRol,
      ).toHaveBeenCalledOnce();

      respuesta.complete();
    });

    it('debería controlar errores en la carga de datos', () => {
      permisoServiceMock.getPermisos.mockReturnValue(
        throwError(() => new Error('Error de servidor')),
      );

      iniciar();

      expect(component.detalle()).toBeNull();
      expect(component.catalogo()).toEqual([]);
      expect(component.isLoading()).toBe(false);

      expect(component.errorCarga()).toBe(
        'No se pudieron cargar los permisos. Intente nuevamente.',
      );
    });

    it('debería permitir reintentar la consulta', () => {
      rolServiceMock.getPermisosDelRol
        .mockReturnValueOnce(
          throwError(() => new Error('Error de servidor')),
        )
        .mockReturnValueOnce(of(detalleMock));

      iniciar();

      expect(component.errorCarga()).not.toBeNull();

      component.cargarDatos();

      expect(component.errorCarga()).toBeNull();

      expect(component.detalle()).toEqual(detalleMock);
    });
  });

  describe('búsqueda de permisos', () => {
    it('debería buscar permisos asignados por nombre', () => {
      iniciar();

      component.busqueda.set('  VER PRODUCTOS  ');

      expect(component.asignadosFiltrados()).toEqual([
        asignadoMock,
      ]);

      expect(component.disponiblesFiltrados()).toEqual([]);
    });

    it('debería buscar permisos disponibles por código', () => {
      iniciar();

      component.busqueda.set('usuarios_gestionar');

      expect(component.disponiblesFiltrados()).toEqual([
        disponibleMock,
      ]);

      expect(component.asignadosFiltrados()).toEqual([]);
    });

    it('debería buscar permisos por descripción', () => {
      iniciar();

      component.busqueda.set('temporal');

      expect(component.disponiblesFiltrados()).toEqual([
        inactivoMock,
      ]);
    });

    it('debería mostrar todos los permisos con búsqueda vacía', () => {
      iniciar();

      component.busqueda.set('   ');

      expect(component.asignadosFiltrados()).toHaveLength(1);
      expect(component.disponiblesFiltrados()).toHaveLength(2);
    });
  });

  describe('seguridad', () => {
    it('debería consultar el permiso requerido', () => {
      iniciar();

      expect(authServiceMock.hasPermission).toHaveBeenCalledWith(
        Permisos.PermisosGestionar,
      );
    });

    it('debería impedir las consultas a usuarios no autorizados', () => {
      authServiceMock.hasPermission.mockReturnValue(false);

      iniciar();

      expect(component.puedeConsultar()).toBe(false);

      expect(
        rolServiceMock.getPermisosDelRol,
      ).not.toHaveBeenCalled();

      expect(
        permisoServiceMock.getPermisos,
      ).not.toHaveBeenCalled();

      expect(component.errorCarga()).not.toBeNull();
    });

    it('debería permitir solo la consulta a usuarios no administradores', () => {
      authServiceMock.hasRole.mockReturnValue(false);

      iniciar();

      expect(component.puedeConsultar()).toBe(true);
      expect(component.puedeModificar()).toBe(false);

      component.asignarPermiso(disponibleMock);
      component.solicitarQuitarPermiso(asignadoMock);

      expect(
        rolServiceMock.asignarPermiso,
      ).not.toHaveBeenCalled();

      expect(component.permisoParaQuitar()).toBeNull();
    });

    it('debería proteger los permisos del rol Administrador', () => {
      rolServiceMock.getPermisosDelRol.mockReturnValue(
        of({
          ...detalleMock,
          id: 1,
          nombre: 'Administrador',
        }),
      );

      iniciar({
        ...rolMock,
        id: 1,
        nombre: 'Administrador',
      });

      expect(component.rolProtegido()).toBe(true);

      expect(component.puedeQuitarPermiso(asignadoMock)).toBe(
        false,
      );

      component.solicitarQuitarPermiso(asignadoMock);

      expect(component.permisoParaQuitar()).toBeNull();
    });

    it('debería impedir asignaciones a roles inactivos', () => {
      rolServiceMock.getPermisosDelRol.mockReturnValue(
        of({
          ...detalleMock,
          activo: false,
        }),
      );

      iniciar({
        ...rolMock,
        activo: false,
      });

      expect(component.rolActivo()).toBe(false);

      expect(component.puedeAsignarPermiso(disponibleMock)).toBe(
        false,
      );

      component.asignarPermiso(disponibleMock);

      expect(
        rolServiceMock.asignarPermiso,
      ).not.toHaveBeenCalled();
    });

    it('debería impedir asignar permisos inactivos', () => {
      iniciar();

      expect(component.puedeAsignarPermiso(inactivoMock)).toBe(
        false,
      );

      component.asignarPermiso(inactivoMock);

      expect(
        rolServiceMock.asignarPermiso,
      ).not.toHaveBeenCalled();
    });

    it('debería impedir asignar permisos duplicados', () => {
      iniciar();

      component.asignarPermiso(catalogoMock[0]);

      expect(
        rolServiceMock.asignarPermiso,
      ).not.toHaveBeenCalled();
    });
  });

  describe('asignación de permisos', () => {
    it('debería asignar un permiso disponible y actualizar los datos', () => {
      rolServiceMock.getPermisosDelRol
        .mockReturnValueOnce(of(detalleMock))
        .mockReturnValueOnce(
          of({
            ...detalleMock,
            cantidadPermisos: 2,
            permisos: [
              asignadoMock,
              nuevoAsignadoMock,
            ],
          }),
        );

      iniciar();

      component.asignarPermiso(disponibleMock);

      expect(rolServiceMock.asignarPermiso).toHaveBeenCalledWith(
        rolMock.id,
        disponibleMock.id,
      );

      expect(component.successMessage()).toBe(
        'Permiso asignado correctamente.',
      );

      expect(component.cantidadAsignados()).toBe(2);
      expect(component.cantidadDisponibles()).toBe(1);

      expect(
        rolServiceMock.getPermisosDelRol,
      ).toHaveBeenCalledTimes(2);
    });

    it('debería impedir asignaciones simultáneas', () => {
      const respuesta = new Subject<AsignarPermisoRespuesta>();

      rolServiceMock.asignarPermiso.mockReturnValue(
        respuesta.asObservable(),
      );

      iniciar();

      component.asignarPermiso(disponibleMock);
      component.asignarPermiso(disponibleMock);

      expect(component.isSaving()).toBe(true);

      expect(
        rolServiceMock.asignarPermiso,
      ).toHaveBeenCalledOnce();

      respuesta.complete();

      expect(component.isSaving()).toBe(false);
    });

    it.each([
      {
        status: 403,
        error: null,
        mensaje: 'No tiene autorización para realizar esta operación.',
      },
      {
        status: 409,
        error: 'El rol ya tiene asignado este permiso.',
        mensaje: 'El rol ya tiene asignado este permiso.',
      },
      {
        status: 500,
        error: null,
        mensaje:
          'No se pudo completar la operación. Intente nuevamente.',
      },
    ])(
      'debería controlar el error HTTP $status al asignar',
      ({ status, error, mensaje }) => {
        rolServiceMock.asignarPermiso.mockReturnValue(
          throwError(
            () => new HttpErrorResponse({ status, error }),
          ),
        );

        iniciar();

        component.asignarPermiso(disponibleMock);

        expect(component.errorMessage()).toBe(mensaje);
        expect(component.isSaving()).toBe(false);
        expect(component.cantidadAsignados()).toBe(1);
      },
    );
  });

  describe('eliminación de permisos', () => {
    it('debería solicitar confirmación antes de quitar un permiso', () => {
      iniciar();

      component.solicitarQuitarPermiso(asignadoMock);

      expect(component.permisoParaQuitar()).toEqual(asignadoMock);

      expect(rolServiceMock.quitarPermiso).not.toHaveBeenCalled();
    });

    it('debería cancelar la eliminación pendiente', () => {
      iniciar();

      component.solicitarQuitarPermiso(asignadoMock);

      component.cancelarQuitarPermiso();

      expect(component.permisoParaQuitar()).toBeNull();

      expect(rolServiceMock.quitarPermiso).not.toHaveBeenCalled();
    });

    it('debería quitar el permiso y actualizar las listas', () => {
      rolServiceMock.getPermisosDelRol
        .mockReturnValueOnce(of(detalleMock))
        .mockReturnValueOnce(
          of({
            ...detalleMock,
            cantidadPermisos: 0,
            permisos: [],
          }),
        );

      iniciar();

      component.solicitarQuitarPermiso(asignadoMock);

      component.confirmarQuitarPermiso();

      expect(rolServiceMock.quitarPermiso).toHaveBeenCalledWith(
        rolMock.id,
        asignadoMock.id,
      );

      expect(component.successMessage()).toBe(
        'Permiso quitado correctamente.',
      );

      expect(component.cantidadAsignados()).toBe(0);
      expect(component.cantidadDisponibles()).toBe(3);
      expect(component.permisoParaQuitar()).toBeNull();
    });

    it('debería impedir quitar un permiso sin confirmación previa', () => {
      iniciar();

      component.confirmarQuitarPermiso();

      expect(rolServiceMock.quitarPermiso).not.toHaveBeenCalled();
    });

    it('debería controlar errores al quitar un permiso', () => {
      rolServiceMock.quitarPermiso.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 404,
              error: 'El rol no tiene asignado este permiso.',
            }),
        ),
      );

      iniciar();

      component.solicitarQuitarPermiso(asignadoMock);

      component.confirmarQuitarPermiso();

      expect(component.errorMessage()).toBe(
        'El rol no tiene asignado este permiso.',
      );

      expect(component.cantidadAsignados()).toBe(1);
      expect(component.isSaving()).toBe(false);
    });

    it('debería permitir quitar permisos de roles inactivos', () => {
      rolServiceMock.getPermisosDelRol.mockReturnValue(
        of({
          ...detalleMock,
          activo: false,
        }),
      );

      iniciar({
        ...rolMock,
        activo: false,
      });

      expect(component.puedeQuitarPermiso(asignadoMock)).toBe(
        true,
      );
    });
  });

  describe('cierre del modal', () => {
    it('debería emitir el evento de cierre', () => {
      iniciar();

      const cerrado = vi.fn();

      component.cerrado.subscribe(cerrado);

      component.cerrar();

      expect(cerrado).toHaveBeenCalledOnce();
    });

    it('debería cerrar mediante Escape', () => {
      iniciar();

      const cerrado = vi.fn();

      component.cerrado.subscribe(cerrado);

      document.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
        }),
      );

      expect(cerrado).toHaveBeenCalledOnce();
    });

    it('debería impedir el cierre durante una asignación', () => {
      const respuesta = new Subject<AsignarPermisoRespuesta>();

      rolServiceMock.asignarPermiso.mockReturnValue(
        respuesta.asObservable(),
      );

      iniciar();

      const cerrado = vi.fn();

      component.cerrado.subscribe(cerrado);

      component.asignarPermiso(disponibleMock);
      component.cerrar();

      document.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
        }),
      );

      expect(cerrado).not.toHaveBeenCalled();

      respuesta.complete();
    });
  });

  describe('interfaz', () => {
    it('debería mostrar ambas listas de permisos', () => {
      iniciar();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(
        elemento.querySelectorAll('.permission-panel'),
      ).toHaveLength(2);

      expect(elemento.textContent).toContain('Permisos asignados');

      expect(elemento.textContent).toContain('Permisos disponibles');
    });

    it('debería deshabilitar la asignación de permisos inactivos', () => {
      iniciar();

      const elemento: HTMLElement = fixture.nativeElement;

      const boton = elemento.querySelector<HTMLButtonElement>(
        '[aria-label="Asignar permiso Permiso de prueba"]',
      );

      expect(boton?.disabled).toBe(true);
    });

    it('debería ocultar las acciones en modo de solo lectura', () => {
      authServiceMock.hasRole.mockReturnValue(false);

      iniciar();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(
        elemento.querySelectorAll('.permission-action'),
      ).toHaveLength(0);
    });

    it('debería mostrar la confirmación para quitar un permiso', () => {
      iniciar();

      component.solicitarQuitarPermiso(asignadoMock);

      fixture.detectChanges();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(
        elemento.querySelector('.confirmation-box'),
      ).not.toBeNull();
    });
  });
});