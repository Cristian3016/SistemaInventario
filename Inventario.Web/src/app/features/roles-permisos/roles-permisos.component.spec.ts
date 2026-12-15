import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Permisos } from '../../core/constants/permisos.constants';
import { AuthService } from '../../core/services/auth.service';
import { PermisoService } from '../../core/services/permiso.service';
import { RolService } from '../../core/services/rol.service';
import { Permiso } from '../../models/permiso.model';
import { Rol } from '../../models/rol.model';
import { RolesPermisosComponent } from './roles-permisos.component';

describe('RolesPermisosComponent', () => {
  let component: RolesPermisosComponent;
  let fixture: ComponentFixture<RolesPermisosComponent>;

  const rolesMock: Rol[] = [
    {
      id: 1,
      nombre: 'Administrador',
      descripcion: 'Administración completa.',
      activo: true,
      fechaCreacion: '2026-11-23T00:00:00Z',
    },
    {
      id: 2,
      nombre: 'Consulta Inventario',
      descripcion: 'Permite consultar productos.',
      activo: true,
      fechaCreacion: '2026-11-24T00:00:00Z',
    },
    {
      id: 7,
      nombre: 'Rol de prueba',
      descripcion: 'Rol temporal.',
      activo: false,
      fechaCreacion: '2026-12-15T14:00:00Z',
    },
  ];

  const permisosMock: Permiso[] = [
    {
      id: 1,
      nombre: 'Ver productos',
      codigo: 'PRODUCTOS_VER',
      descripcion: 'Permite consultar productos.',
      activo: true,
      fechaCreacion: '2026-11-23T00:00:00Z',
    },
    {
      id: 15,
      nombre: 'Gestionar usuarios',
      codigo: 'USUARIOS_GESTIONAR',
      descripcion: 'Permite administrar usuarios.',
      activo: true,
      fechaCreacion: '2026-11-23T00:00:00Z',
    },
    {
      id: 20,
      nombre: 'Permiso de prueba',
      codigo: 'PERMISO_PRUEBA',
      descripcion: 'Permiso temporal.',
      activo: false,
      fechaCreacion: '2026-12-15T14:00:00Z',
    },
  ];

  const rolServiceMock = {
    getRoles: vi.fn(),
  };

  const permisoServiceMock = {
    getPermisos: vi.fn(),
  };

  const authServiceMock = {
    hasPermission: vi.fn(),
    hasRole: vi.fn(),
  };

  const permisosCompletos = [
    Permisos.RolesGestionar,
    Permisos.PermisosGestionar,
  ];

  beforeEach(async () => {
    vi.resetAllMocks();

    rolServiceMock.getRoles.mockReturnValue(of(rolesMock));

    permisoServiceMock.getPermisos.mockReturnValue(
      of(permisosMock),
    );

    authServiceMock.hasRole.mockReturnValue(true);

    await TestBed.configureTestingModule({
      imports: [RolesPermisosComponent],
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

  function iniciar(
    permisos: readonly string[] = permisosCompletos,
  ): void {
    authServiceMock.hasPermission.mockImplementation(
      (permiso: string) => permisos.includes(permiso),
    );

    fixture = TestBed.createComponent(RolesPermisosComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();
  }

  describe('inicialización', () => {
    it('debería crear el componente', () => {
      iniciar();

      expect(component).toBeTruthy();
    });

    it('debería cargar roles inicialmente', () => {
      iniciar();

      expect(component.vistaActiva()).toBe('roles');

      expect(rolServiceMock.getRoles).toHaveBeenCalledOnce();

      expect(
        permisoServiceMock.getPermisos,
      ).not.toHaveBeenCalled();

      expect(component.registros()).toEqual(rolesMock);
    });

    it('debería permitir el acceso únicamente a roles', () => {
      iniciar([Permisos.RolesGestionar]);

      expect(component.puedeConsultarRoles()).toBe(true);
      expect(component.puedeConsultarPermisos()).toBe(false);
      expect(component.puedeAcceder()).toBe(true);
    });

    it('debería cargar permisos cuando no puede consultar roles', () => {
      iniciar([Permisos.PermisosGestionar]);

      expect(component.vistaActiva()).toBe('permisos');

      expect(rolServiceMock.getRoles).not.toHaveBeenCalled();

      expect(
        permisoServiceMock.getPermisos,
      ).toHaveBeenCalledOnce();

      expect(component.registros()).toEqual(permisosMock);
    });

    it('debería impedir las consultas sin permisos', () => {
      iniciar([]);

      expect(component.puedeAcceder()).toBe(false);
      expect(component.registros()).toEqual([]);

      expect(rolServiceMock.getRoles).not.toHaveBeenCalled();

      expect(
        permisoServiceMock.getPermisos,
      ).not.toHaveBeenCalled();
    });
  });

  describe('navegación', () => {
    it('debería cambiar a la vista de permisos', () => {
      iniciar();

      component.cambiarVista('permisos');

      expect(component.vistaActiva()).toBe('permisos');
      expect(component.registros()).toEqual(permisosMock);

      expect(
        permisoServiceMock.getPermisos,
      ).toHaveBeenCalledOnce();
    });

    it('debería regresar a la vista de roles', () => {
      iniciar();

      component.cambiarVista('permisos');
      component.cambiarVista('roles');

      expect(component.vistaActiva()).toBe('roles');
      expect(component.registros()).toEqual(rolesMock);
      expect(rolServiceMock.getRoles).toHaveBeenCalledTimes(2);
    });

    it('debería impedir el acceso a una vista no autorizada', () => {
      iniciar([Permisos.RolesGestionar]);

      component.cambiarVista('permisos');

      expect(component.vistaActiva()).toBe('roles');

      expect(
        permisoServiceMock.getPermisos,
      ).not.toHaveBeenCalled();
    });

    it('debería impedir el acceso a roles sin autorización', () => {
      iniciar([Permisos.PermisosGestionar]);

      component.cambiarVista('roles');

      expect(component.vistaActiva()).toBe('permisos');
      expect(rolServiceMock.getRoles).not.toHaveBeenCalled();
    });

    it('debería evitar recargar la vista actual', () => {
      iniciar();

      component.cambiarVista('roles');

      expect(rolServiceMock.getRoles).toHaveBeenCalledOnce();
    });

    it('debería limpiar los filtros al cambiar de vista', () => {
      iniciar();

      component.busqueda.set('Administrador');
      component.filtroEstado.set('activos');

      component.cambiarVista('permisos');

      expect(component.busqueda()).toBe('');
      expect(component.filtroEstado()).toBe('todos');
    });
  });

  describe('seguridad', () => {
    it('debería permitir modificaciones al administrador autorizado', () => {
      iniciar();

      expect(component.puedeModificarRoles()).toBe(true);

      expect(component.puedeModificarPermisos()).toBe(true);
    });

    it('debería impedir modificaciones a usuarios no administradores', () => {
      authServiceMock.hasRole.mockReturnValue(false);

      iniciar();

      expect(component.puedeModificarRoles()).toBe(false);

      expect(component.puedeModificarPermisos()).toBe(false);
    });

    it('debería exigir el permiso de roles al administrador', () => {
      iniciar([Permisos.PermisosGestionar]);

      expect(component.puedeModificarRoles()).toBe(false);

      expect(component.puedeModificarPermisos()).toBe(true);
    });

    it('debería exigir el permiso de permisos al administrador', () => {
      iniciar([Permisos.RolesGestionar]);

      expect(component.puedeModificarRoles()).toBe(true);

      expect(component.puedeModificarPermisos()).toBe(false);
    });
  });

  describe('carga de datos', () => {
    it('debería actualizar los roles', () => {
      iniciar();

      component.cargarDatos();

      expect(rolServiceMock.getRoles).toHaveBeenCalledTimes(2);
    });

    it('debería actualizar los permisos', () => {
      iniciar();

      component.cambiarVista('permisos');
      component.cargarDatos();

      expect(
        permisoServiceMock.getPermisos,
      ).toHaveBeenCalledTimes(2);
    });

    it('debería controlar el estado de carga', () => {
      const respuesta = new Subject<Rol[]>();

      rolServiceMock.getRoles.mockReturnValue(
        respuesta.asObservable(),
      );

      iniciar();

      expect(component.isLoading()).toBe(true);

      respuesta.next(rolesMock);
      respuesta.complete();

      expect(component.isLoading()).toBe(false);
      expect(component.registros()).toEqual(rolesMock);
    });

    it('debería impedir solicitudes simultáneas', () => {
      const respuesta = new Subject<Rol[]>();

      rolServiceMock.getRoles.mockReturnValue(
        respuesta.asObservable(),
      );

      iniciar();

      component.cargarDatos();
      component.cambiarVista('permisos');

      expect(rolServiceMock.getRoles).toHaveBeenCalledOnce();

      expect(
        permisoServiceMock.getPermisos,
      ).not.toHaveBeenCalled();

      respuesta.complete();
    });

    it('debería controlar un error al consultar roles', () => {
      rolServiceMock.getRoles.mockReturnValue(
        throwError(() => new Error('Error de servidor')),
      );

      iniciar();

      expect(component.isLoading()).toBe(false);

      expect(component.errorMessage()).toBe(
        'No se pudieron cargar los roles. Intente nuevamente.',
      );
    });

    it('debería controlar un error al consultar permisos', () => {
      permisoServiceMock.getPermisos.mockReturnValue(
        throwError(() => new Error('Error de servidor')),
      );

      iniciar([Permisos.PermisosGestionar]);

      expect(component.isLoading()).toBe(false);

      expect(component.errorMessage()).toBe(
        'No se pudieron cargar los permisos. Intente nuevamente.',
      );
    });

    it('debería permitir reintentar después de un error', () => {
      rolServiceMock.getRoles
        .mockReturnValueOnce(
          throwError(() => new Error('Error de servidor')),
        )
        .mockReturnValueOnce(of(rolesMock));

      iniciar();

      expect(component.errorMessage()).not.toBeNull();

      component.cargarDatos();

      expect(component.errorMessage()).toBeNull();
      expect(component.registros()).toEqual(rolesMock);
    });
  });

  describe('indicadores', () => {
    it('debería calcular los indicadores de roles', () => {
      iniciar();

      expect(component.totalRegistros()).toBe(3);
      expect(component.registrosActivos()).toBe(2);
      expect(component.registrosInactivos()).toBe(1);
    });

    it('debería calcular los indicadores de permisos', () => {
      iniciar();

      component.cambiarVista('permisos');

      expect(component.totalRegistros()).toBe(3);
      expect(component.registrosActivos()).toBe(2);
      expect(component.registrosInactivos()).toBe(1);
    });

    it('debería calcular indicadores con una lista vacía', () => {
      rolServiceMock.getRoles.mockReturnValue(of([]));

      iniciar();

      expect(component.totalRegistros()).toBe(0);
      expect(component.registrosActivos()).toBe(0);
      expect(component.registrosInactivos()).toBe(0);
    });
  });

  describe('filtros', () => {
    it('debería mostrar todos los registros inicialmente', () => {
      iniciar();

      expect(component.registrosFiltrados()).toEqual(rolesMock);
    });

    it('debería filtrar los registros activos', () => {
      iniciar();

      component.filtroEstado.set('activos');

      expect(component.registrosFiltrados()).toEqual([
        rolesMock[0],
        rolesMock[1],
      ]);
    });

    it('debería filtrar los registros inactivos', () => {
      iniciar();

      component.filtroEstado.set('inactivos');

      expect(component.registrosFiltrados()).toEqual([
        rolesMock[2],
      ]);
    });

    it('debería buscar por nombre', () => {
      iniciar();

      component.busqueda.set('  ADMINISTRADOR  ');

      expect(component.registrosFiltrados()).toEqual([
        rolesMock[0],
      ]);
    });

    it('debería buscar por descripción', () => {
      iniciar();

      component.busqueda.set('consultar productos');

      expect(component.registrosFiltrados()).toEqual([
        rolesMock[1],
      ]);
    });

    it('debería buscar permisos por código', () => {
      iniciar();

      component.cambiarVista('permisos');
      component.busqueda.set('usuarios_gestionar');

      expect(component.registrosFiltrados()).toEqual([
        permisosMock[1],
      ]);
    });

    it('debería combinar búsqueda y estado', () => {
      iniciar();

      component.busqueda.set('prueba');
      component.filtroEstado.set('inactivos');

      expect(component.registrosFiltrados()).toEqual([
        rolesMock[2],
      ]);
    });

    it('debería devolver una lista vacía cuando no hay coincidencias', () => {
      iniciar();

      component.busqueda.set('inexistente');

      expect(component.registrosFiltrados()).toEqual([]);
    });

    it('debería restablecer los filtros', () => {
      iniciar();

      component.busqueda.set('Administrador');
      component.filtroEstado.set('activos');

      component.limpiarFiltros();

      expect(component.busqueda()).toBe('');
      expect(component.filtroEstado()).toBe('todos');

      expect(component.registrosFiltrados()).toEqual(rolesMock);
    });

    it('debería conservar los indicadores al aplicar filtros', () => {
      iniciar();

      component.filtroEstado.set('inactivos');

      expect(component.registrosFiltrados()).toHaveLength(1);

      expect(component.totalRegistros()).toBe(3);
      expect(component.registrosActivos()).toBe(2);
      expect(component.registrosInactivos()).toBe(1);
    });
  });

  describe('formato de fechas', () => {
    it('debería formatear una fecha UTC', () => {
      iniciar();

      const fecha = '2026-12-15T14:00:00Z';

      const esperado = new Intl.DateTimeFormat('es-AR', {
        dateStyle: 'short',
        timeStyle: 'short',
        hourCycle: 'h23',
        timeZone: 'America/Argentina/Cordoba',
      }).format(new Date(fecha));

      expect(component.formatearFecha(fecha)).toBe(esperado);
    });

    it('debería interpretar las fechas sin zona horaria como UTC', () => {
      iniciar();

      expect(
        component.formatearFecha('2026-12-15T14:00:00'),
      ).toBe(
        component.formatearFecha('2026-12-15T14:00:00Z'),
      );
    });

    it.each([null, '', 'fecha inválida'])(
      'debería manejar una fecha inválida o inexistente: %s',
      (fecha) => {
        iniciar();

        expect(component.formatearFecha(fecha)).toBe(
          'Sin registro',
        );
      },
    );
  });

  describe('interfaz', () => {
    it('debería mostrar el título del módulo', () => {
      iniciar();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(elemento.querySelector('h1')?.textContent).toContain(
        'Roles y permisos',
      );
    });

    it('debería mostrar el listado de roles', () => {
      iniciar();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(elemento.querySelectorAll('tbody tr')).toHaveLength(3);

      expect(elemento.textContent).toContain('Administrador');
    });

    it('debería identificar al rol Administrador como protegido', () => {
      iniciar();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(
        elemento.querySelector('.protected-badge')?.textContent,
      ).toContain('Protegido');
    });

    it('debería mostrar los códigos en la vista de permisos', () => {
      iniciar();

      component.cambiarVista('permisos');

      fixture.detectChanges();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(elemento.querySelectorAll('.codigo-badge')).toHaveLength(3);

      expect(elemento.textContent).toContain('PRODUCTOS_VER');
    });

    it('debería ocultar la vista de permisos sin autorización', () => {
      iniciar([Permisos.RolesGestionar]);

      const elemento: HTMLElement = fixture.nativeElement;

      expect(elemento.querySelectorAll('.view-button')).toHaveLength(1);
    });

    it('debería mostrar un mensaje de acceso denegado', () => {
      iniciar([]);

      const elemento: HTMLElement = fixture.nativeElement;

      expect(elemento.querySelector('[role="alert"]')?.textContent)
        .toContain('No tenés los permisos necesarios');
    });

    it('debería mostrar el estado de carga', () => {
      rolServiceMock.getRoles.mockReturnValue(
        new Subject<Rol[]>(),
      );

      iniciar();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(elemento.querySelector('.loading-state')).not.toBeNull();
    });

    it('debería mostrar el estado vacío', () => {
      rolServiceMock.getRoles.mockReturnValue(of([]));

      iniciar();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(elemento.querySelector('.empty-state')).not.toBeNull();
    });
  });
});