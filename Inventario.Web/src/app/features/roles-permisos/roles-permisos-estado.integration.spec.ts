import { Overlay } from '@angular/cdk/overlay';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { of, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Permisos } from '../../core/constants/permisos.constants';
import { AuthService } from '../../core/services/auth.service';
import { PermisoService } from '../../core/services/permiso.service';
import { RolService } from '../../core/services/rol.service';
import {
  Permiso,
  PermisoAsignado,
} from '../../models/permiso.model';
import { Rol, RolPermisos } from '../../models/rol.model';
import { RolesPermisosComponent } from './roles-permisos.component';
import { RolPermisosComponent } from './rol-permisos/rol-permisos.component';

describe('RolesPermisosComponent - Integración permisos', () => {
  let fixture: ComponentFixture<RolesPermisosComponent>;
  let component: RolesPermisosComponent;

  const administradorMock: Rol = {
    id: 1,
    nombre: 'Administrador',
    descripcion: 'Administración completa.',
    activo: true,
    fechaCreacion: '2026-11-23T00:00:00Z',
  };

  const rolMock: Rol = {
    id: 2,
    nombre: 'Consulta Inventario',
    descripcion: 'Permite consultar productos.',
    activo: true,
    fechaCreacion: '2026-11-24T00:00:00Z',
  };

  const rolInactivoMock: Rol = {
    ...rolMock,
    id: 7,
    nombre: 'Rol inactivo',
    activo: false,
  };

  const rolesMock = [
    administradorMock,
    rolMock,
    rolInactivoMock,
  ];

  const permisoAsignadoMock: PermisoAsignado = {
    id: 1,
    nombre: 'Ver productos',
    codigo: 'PRODUCTOS_VER',
    descripcion: 'Permite consultar productos.',
    activo: true,
    fechaAsignacion: '2026-12-15T14:00:00Z',
  };

  const permisoDisponibleMock: Permiso = {
    id: 15,
    nombre: 'Gestionar usuarios',
    codigo: 'USUARIOS_GESTIONAR',
    descripcion: 'Permite administrar usuarios.',
    activo: true,
    fechaCreacion: '2026-11-23T00:00:00Z',
  };

  const detalleMock: RolPermisos = {
    id: rolMock.id,
    nombre: rolMock.nombre,
    activo: true,
    cantidadPermisos: 1,
    permisos: [permisoAsignadoMock],
  };

  const rolServiceMock = {
    getRoles: vi.fn(),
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

  const scrollStrategyMock = {
    enable: vi.fn(),
    disable: vi.fn(),
  };

  const overlayMock = {
    scrollStrategies: {
      block: vi.fn(),
    },
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    authServiceMock.hasPermission.mockReturnValue(true);
    authServiceMock.hasRole.mockReturnValue(true);

    rolServiceMock.getRoles.mockReturnValue(of(rolesMock));

    rolServiceMock.getPermisosDelRol.mockImplementation(
      (id: number) => {
        const rol = rolesMock.find((registro) => registro.id === id);

        return of({
          ...detalleMock,
          id,
          nombre: rol?.nombre ?? rolMock.nombre,
          activo: rol?.activo ?? true,
        });
      },
    );

    permisoServiceMock.getPermisos.mockReturnValue(
      of([
        {
          id: permisoAsignadoMock.id,
          nombre: permisoAsignadoMock.nombre,
          codigo: permisoAsignadoMock.codigo,
          descripcion: permisoAsignadoMock.descripcion,
          activo: true,
          fechaCreacion: '2026-11-23T00:00:00Z',
        },
        permisoDisponibleMock,
      ]),
    );

    overlayMock.scrollStrategies.block.mockReturnValue(
      scrollStrategyMock,
    );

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
        {
          provide: Overlay,
          useValue: overlayMock,
        },
      ],
    }).compileComponents();
  });

  function iniciar(): void {
    fixture = TestBed.createComponent(RolesPermisosComponent);

    component = fixture.componentInstance;

    fixture.detectChanges();
  }

  function obtenerModal(): RolPermisosComponent {
    fixture.detectChanges();

    return fixture.debugElement.query(
      By.directive(RolPermisosComponent),
    ).componentInstance as RolPermisosComponent;
  }

  describe('apertura del modal', () => {
    it('debería abrir el modal de permisos del rol seleccionado', () => {
      iniciar();

      component.abrirPermisosRol(rolMock);

      const modal = obtenerModal();

      expect(component.modalAbierto()).toBe(true);

      expect(component.rolPermisosSeleccionado()).toEqual(
        rolMock,
      );

      expect(modal.rol()).toEqual(rolMock);

      expect(
        rolServiceMock.getPermisosDelRol,
      ).toHaveBeenCalledExactlyOnceWith(rolMock.id);

      expect(scrollStrategyMock.enable).toHaveBeenCalledOnce();
    });

    it('debería permitir consultar los permisos del Administrador', () => {
      iniciar();

      component.abrirPermisosRol(administradorMock);

      const modal = obtenerModal();

      expect(modal.rolProtegido()).toBe(true);

      expect(component.modalAbierto()).toBe(true);

      expect(
        rolServiceMock.getPermisosDelRol,
      ).toHaveBeenCalledWith(administradorMock.id);
    });

    it('debería permitir consultar los permisos de roles inactivos', () => {
      iniciar();

      component.abrirPermisosRol(rolInactivoMock);

      const modal = obtenerModal();

      expect(modal.rolActivo()).toBe(false);

      expect(component.modalAbierto()).toBe(true);
    });

    it('debería impedir la apertura sin permisos de gestión de permisos', () => {
      authServiceMock.hasPermission.mockImplementation(
        (permiso: string) => permiso === Permisos.RolesGestionar,
      );

      iniciar();

      component.abrirPermisosRol(rolMock);

      expect(component.modalAbierto()).toBe(false);

      expect(
        rolServiceMock.getPermisosDelRol,
      ).not.toHaveBeenCalled();
    });

    it('debería impedir la apertura desde el catálogo de permisos', () => {
      iniciar();

      component.cambiarVista('permisos');

      component.abrirPermisosRol(rolMock);

      expect(component.modalAbierto()).toBe(false);
    });

    it('debería impedir la apertura durante la carga', () => {
      const respuesta = new Subject<Rol[]>();

      rolServiceMock.getRoles.mockReturnValue(
        respuesta.asObservable(),
      );

      iniciar();

      component.abrirPermisosRol(rolMock);

      expect(component.modalAbierto()).toBe(false);

      respuesta.complete();
    });

    it('debería impedir abrir el modal con otro formulario abierto', () => {
      iniciar();

      component.abrirNuevoRol();
      component.abrirPermisosRol(rolMock);

      expect(component.mostrarFormulario()).toBe(true);

      expect(component.rolPermisosSeleccionado()).toBeNull();
    });

    it('debería impedir abrir otro modal simultáneamente', () => {
      iniciar();

      component.abrirPermisosRol(rolMock);

      component.abrirNuevoRol();
      component.abrirCambioEstadoRol(rolMock);

      expect(component.mostrarFormulario()).toBe(false);

      expect(component.rolEstadoSeleccionado()).toBeNull();

      expect(component.rolPermisosSeleccionado()).toEqual(
        rolMock,
      );
    });
  });

  describe('control de acceso', () => {
    it('debería permitir la consulta en modo de solo lectura', () => {
      authServiceMock.hasRole.mockReturnValue(false);

      iniciar();

      component.abrirPermisosRol(rolMock);

      const modal = obtenerModal();

      expect(modal.puedeConsultar()).toBe(true);

      expect(modal.puedeModificar()).toBe(false);

      expect(component.puedeVerAccionesRoles()).toBe(true);
    });

    it('debería ocultar las acciones sin permisos ni autorización', () => {
      authServiceMock.hasRole.mockReturnValue(false);

      authServiceMock.hasPermission.mockImplementation(
        (permiso: string) => permiso === Permisos.RolesGestionar,
      );

      iniciar();

      expect(component.puedeVerAccionesRoles()).toBe(false);

      const elemento: HTMLElement = fixture.nativeElement;

      expect(
        elemento.querySelectorAll('.table-actions'),
      ).toHaveLength(0);
    });

    it('debería impedir modificar permisos al usuario no administrador', () => {
      authServiceMock.hasRole.mockReturnValue(false);

      iniciar();

      component.abrirPermisosRol(rolMock);

      const modal = obtenerModal();

      modal.asignarPermiso(permisoDisponibleMock);

      modal.solicitarQuitarPermiso(permisoAsignadoMock);

      expect(
        rolServiceMock.asignarPermiso,
      ).not.toHaveBeenCalled();

      expect(modal.permisoParaQuitar()).toBeNull();
    });
  });

  describe('bloqueo y cierre', () => {
    it('debería impedir actualizar o cambiar de vista con el modal abierto', () => {
      iniciar();

      component.abrirPermisosRol(rolMock);

      component.cargarDatos();

      component.cambiarVista('permisos');

      expect(rolServiceMock.getRoles).toHaveBeenCalledOnce();

      expect(component.vistaActiva()).toBe('roles');
    });

    it('debería cerrar el modal y liberar el desplazamiento', () => {
      iniciar();

      component.abrirPermisosRol(rolMock);

      component.cerrarPermisosRol();

      expect(component.modalAbierto()).toBe(false);

      expect(component.rolPermisosSeleccionado()).toBeNull();

      expect(scrollStrategyMock.disable).toHaveBeenCalledOnce();
    });

    it('debería cerrar al recibir el evento del componente hijo', () => {
      iniciar();

      component.abrirPermisosRol(rolMock);

      const modal = obtenerModal();

      modal.cerrar();

      fixture.detectChanges();

      expect(component.modalAbierto()).toBe(false);

      expect(
        fixture.debugElement.query(
          By.directive(RolPermisosComponent),
        ),
      ).toBeNull();
    });

    it('debería ignorar el cierre de un modal inexistente', () => {
      iniciar();

      component.cerrarPermisosRol();

      expect(scrollStrategyMock.disable).not.toHaveBeenCalled();
    });
  });

  describe('interfaz', () => {
    it('debería mostrar el botón de permisos para cada rol', () => {
      iniciar();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(
        elemento.querySelectorAll('.action-button--permissions'),
      ).toHaveLength(3);
    });

    it('debería abrir el modal mediante el botón Gestionar permisos', () => {
      iniciar();

      const elemento: HTMLElement = fixture.nativeElement;

      const boton = elemento.querySelector<HTMLButtonElement>(
        '[aria-label="Gestionar permisos de Consulta Inventario"]',
      );

      boton?.click();

      fixture.detectChanges();

      expect(component.rolPermisosSeleccionado()).toEqual(
        rolMock,
      );
    });

    it('debería mostrar solo el botón de permisos en modo de consulta', () => {
      authServiceMock.hasRole.mockReturnValue(false);

      iniciar();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(
        elemento.querySelectorAll('.action-button--permissions'),
      ).toHaveLength(3);

      expect(
        elemento.querySelectorAll('.action-button--edit'),
      ).toHaveLength(0);

      expect(
        elemento.querySelectorAll('.action-button--deactivate'),
      ).toHaveLength(0);

      expect(
        elemento.querySelectorAll('.action-button--activate'),
      ).toHaveLength(0);
    });
  });
});