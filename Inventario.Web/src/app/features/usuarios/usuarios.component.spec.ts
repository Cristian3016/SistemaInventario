import { Overlay } from '@angular/cdk/overlay';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  Usuario,
  UsuarioResponse,
  UsuarioEstadoResponse,
  UsuarioRolesResponse,
  UsuarioPermisosResponse,
} from '../../models/usuario.model';

import { AuthService } from '../../core/services/auth.service';
import { UsuarioService } from '../../core/services/usuario.service';
import { UsuariosComponent } from './usuarios.component';
import { RolService } from '../../core/services/rol.service';



describe('UsuariosComponent', () => {
  let component: UsuariosComponent;
  let fixture: ComponentFixture<UsuariosComponent>;

  const usuariosMock: Usuario[] = [
    {
      id: 2,
      nombre: 'Administrador',
      apellido: 'Sistema',
      nombreUsuario: 'admin',
      email: 'admin@example.com',
      activo: true,
      fechaCreacion: '2026-11-24T03:46:35Z',
      ultimoAcceso: '2026-12-14T14:05:54Z',
    },
    {
      id: 4,
      nombre: 'Empleado',
      apellido: 'Prueba',
      nombreUsuario: 'empleado.prueba',
      email: 'empleado.prueba@example.com',
      activo: true,
      fechaCreacion: '2026-12-14T14:07:30Z',
      ultimoAcceso: null,
    },
    {
      id: 5,
      nombre: 'Usuario',
      apellido: 'Inactivo',
      nombreUsuario: 'usuario.inactivo',
      email: 'inactivo@example.com',
      activo: false,
      fechaCreacion: '2026-12-14T15:00:00Z',
      ultimoAcceso: null,
    },
  ];

const usuarioServiceMock = {
  getUsuarios: vi.fn(),
  getUsuarioPorId: vi.fn(),
  activarUsuario: vi.fn(),
  desactivarUsuario: vi.fn(),
  getRolesDelUsuario: vi.fn(),
  getPermisosDelUsuario: vi.fn(),
};
const rolServiceMock = {
  getRoles: vi.fn(),
};

const respuestaRolesMock: UsuarioRolesResponse = {
  id: 4,
  nombre: 'Empleado',
  apellido: 'Prueba',
  nombreUsuario: 'empleado.prueba',
  activo: true,
  cantidadRoles: 0,
  roles: [],
};
const respuestaPermisosMock: UsuarioPermisosResponse = {
  id: 4,
  nombre: 'Empleado',
  apellido: 'Prueba',
  nombreUsuario: 'empleado.prueba',
  activo: true,
  cantidadPermisos: 1,
  permisos: [
    {
      id: 1,
      nombre: 'Consultar productos',
      codigo: 'PRODUCTOS_VER',
      descripcion: 'Permite consultar los productos del sistema.',
    },
  ],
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
      block: vi.fn(() => scrollStrategyMock),
    },
  };

beforeEach(async () => {
  usuarioServiceMock.getUsuarios.mockReset();
  usuarioServiceMock.getUsuarioPorId.mockReset();
  usuarioServiceMock.activarUsuario.mockReset();
  usuarioServiceMock.desactivarUsuario.mockReset();
  usuarioServiceMock.getRolesDelUsuario.mockReset();
  usuarioServiceMock.getPermisosDelUsuario.mockReset();
  usuarioServiceMock.getPermisosDelUsuario.mockReturnValue(
  of(respuestaPermisosMock),
);
  rolServiceMock.getRoles.mockReset();

  usuarioServiceMock.getUsuarios.mockReturnValue(of(usuariosMock));
  usuarioServiceMock.getUsuarioPorId.mockReturnValue(of(usuariosMock[1]));

  usuarioServiceMock.activarUsuario.mockReturnValue(
    of({
      mensaje: 'Usuario activado correctamente.',
      id: 5,
      nombreUsuario: 'usuario.inactivo',
      activo: true,
    } satisfies UsuarioEstadoResponse),
  );

  usuarioServiceMock.desactivarUsuario.mockReturnValue(
    of({
      mensaje: 'Usuario desactivado correctamente.',
      id: 4,
      nombreUsuario: 'empleado.prueba',
      activo: false,
    } satisfies UsuarioEstadoResponse),
  );

  usuarioServiceMock.getRolesDelUsuario.mockReturnValue(
    of(respuestaRolesMock),
  );

  rolServiceMock.getRoles.mockReturnValue(of([]));

  authServiceMock.hasPermission.mockReset();
  authServiceMock.hasRole.mockReset();

  authServiceMock.hasPermission.mockReturnValue(true);
  authServiceMock.hasRole.mockReturnValue(true);

  scrollStrategyMock.enable.mockClear();
  scrollStrategyMock.disable.mockClear();
  overlayMock.scrollStrategies.block.mockClear();

  await TestBed.configureTestingModule({
    imports: [UsuariosComponent],
    providers: [
      {
        provide: UsuarioService,
        useValue: usuarioServiceMock,
      },
      {
        provide: AuthService,
        useValue: authServiceMock,
      },
      {
        provide: RolService,
        useValue: rolServiceMock,
      },
      {
        provide: Overlay,
        useValue: overlayMock,
      },
    ],
  }).compileComponents();

  fixture = TestBed.createComponent(UsuariosComponent);
  component = fixture.componentInstance;
});

  it('debería crear el componente', () => {
    fixture.detectChanges();

    expect(component).toBeTruthy();
  });

  it('debería cargar los usuarios al inicializar', () => {
    fixture.detectChanges();

    expect(usuarioServiceMock.getUsuarios).toHaveBeenCalledTimes(1);
    expect(component.usuarios()).toEqual(usuariosMock);
    expect(component.isLoading()).toBe(false);
  });

  it('debería calcular el total de usuarios', () => {
    fixture.detectChanges();

    expect(component.totalUsuarios()).toBe(3);
  });

  it('debería calcular los usuarios activos', () => {
    fixture.detectChanges();

    expect(component.usuariosActivos()).toBe(2);
  });

  it('debería calcular los usuarios inactivos', () => {
    fixture.detectChanges();

    expect(component.usuariosInactivos()).toBe(1);
  });

  it('debería mostrar todos los usuarios inicialmente', () => {
    fixture.detectChanges();

    expect(component.usuariosFiltrados()).toEqual(usuariosMock);
  });

  it('debería filtrar usuarios activos', () => {
    fixture.detectChanges();

    component.filtroEstado.set('activos');

    expect(component.usuariosFiltrados().length).toBe(2);
    expect(
      component.usuariosFiltrados().every((usuario) => usuario.activo),
    ).toBe(true);
  });

  it('debería filtrar usuarios inactivos', () => {
    fixture.detectChanges();

    component.filtroEstado.set('inactivos');

    expect(component.usuariosFiltrados().length).toBe(1);
    expect(component.usuariosFiltrados()[0].activo).toBe(false);
  });

  it('debería buscar por nombre', () => {
    fixture.detectChanges();

    component.busqueda.set('Empleado');

    expect(component.usuariosFiltrados()).toEqual([usuariosMock[1]]);
  });

  it('debería buscar por apellido', () => {
    fixture.detectChanges();

    component.busqueda.set('Sistema');

    expect(component.usuariosFiltrados()).toEqual([usuariosMock[0]]);
  });

  it('debería buscar por nombre completo', () => {
    fixture.detectChanges();

    component.busqueda.set('Empleado Prueba');

    expect(component.usuariosFiltrados()).toEqual([usuariosMock[1]]);
  });

  it('debería buscar por nombre de usuario', () => {
    fixture.detectChanges();

    component.busqueda.set('empleado.prueba');

    expect(component.usuariosFiltrados()).toEqual([usuariosMock[1]]);
  });

  it('debería buscar por correo electrónico', () => {
    fixture.detectChanges();

    component.busqueda.set('admin@example.com');

    expect(component.usuariosFiltrados()).toEqual([usuariosMock[0]]);
  });

  it('debería ignorar mayúsculas y minúsculas', () => {
    fixture.detectChanges();

    component.busqueda.set('EMPLEADO');

    expect(component.usuariosFiltrados()).toEqual([usuariosMock[1]]);
  });

  it('debería ignorar espacios alrededor de la búsqueda', () => {
    fixture.detectChanges();

    component.busqueda.set('  empleado  ');

    expect(component.usuariosFiltrados()).toEqual([usuariosMock[1]]);
  });

  it('debería combinar búsqueda y estado', () => {
    fixture.detectChanges();

    component.busqueda.set('usuario');
    component.filtroEstado.set('inactivos');

    expect(component.usuariosFiltrados()).toEqual([usuariosMock[2]]);
  });

  it('debería devolver una lista vacía si no hay coincidencias', () => {
    fixture.detectChanges();

    component.busqueda.set('usuario inexistente');

    expect(component.usuariosFiltrados()).toEqual([]);
  });

  it('debería mantener los indicadores al aplicar filtros', () => {
    fixture.detectChanges();

    component.filtroEstado.set('inactivos');

    expect(component.usuariosFiltrados().length).toBe(1);
    expect(component.totalUsuarios()).toBe(3);
    expect(component.usuariosActivos()).toBe(2);
    expect(component.usuariosInactivos()).toBe(1);
  });

  it('debería limpiar los filtros', () => {
    fixture.detectChanges();

    component.busqueda.set('empleado');
    component.filtroEstado.set('activos');

    component.limpiarFiltros();

    expect(component.busqueda()).toBe('');
    expect(component.filtroEstado()).toBe('todos');
    expect(component.usuariosFiltrados().length).toBe(3);
  });

  it('debería actualizar los usuarios', () => {
    fixture.detectChanges();

    usuarioServiceMock.getUsuarios.mockReturnValue(of([usuariosMock[0]]));

    component.cargarUsuarios();

    expect(usuarioServiceMock.getUsuarios).toHaveBeenCalledTimes(2);
    expect(component.usuarios()).toEqual([usuariosMock[0]]);
  });

  it('debería activar el estado de carga mientras espera la respuesta', () => {
    const respuesta = new Subject<Usuario[]>();

    usuarioServiceMock.getUsuarios.mockReturnValue(respuesta);

    fixture.detectChanges();

    expect(component.isLoading()).toBe(true);

    respuesta.next(usuariosMock);
    respuesta.complete();

    expect(component.isLoading()).toBe(false);
    expect(component.usuarios()).toEqual(usuariosMock);
  });

  it('debería evitar solicitudes simultáneas', () => {
    const respuesta = new Subject<Usuario[]>();

    usuarioServiceMock.getUsuarios.mockReturnValue(respuesta);

    fixture.detectChanges();

    component.cargarUsuarios();
    component.cargarUsuarios();

    expect(usuarioServiceMock.getUsuarios).toHaveBeenCalledTimes(1);

    respuesta.next(usuariosMock);
    respuesta.complete();
  });

  it('debería manejar un error de carga', () => {
    usuarioServiceMock.getUsuarios.mockReturnValue(
      throwError(() => new Error('Error de carga')),
    );

    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'No se pudieron cargar los usuarios. Intente nuevamente.',
    );
    expect(component.isLoading()).toBe(false);
    expect(component.usuarios()).toEqual([]);
  });

  it('debería limpiar el error al reintentar correctamente', () => {
    usuarioServiceMock.getUsuarios.mockReturnValue(
      throwError(() => new Error('Error de carga')),
    );

    fixture.detectChanges();

    usuarioServiceMock.getUsuarios.mockReturnValue(of(usuariosMock));

    component.cargarUsuarios();

    expect(component.errorMessage()).toBeNull();
    expect(component.usuarios()).toEqual(usuariosMock);
  });

  it('debería formatear una fecha en horario argentino de 24 horas', () => {
    expect(
      component.formatearFecha('2026-12-14T17:30:00Z'),
    ).toContain('14:30');
  });

  it('debería interpretar como UTC una fecha sin zona horaria', () => {
    expect(
      component.formatearFecha('2026-12-14T17:30:00'),
    ).toContain('14:30');
  });

  it('debería manejar fechas nulas', () => {
    expect(component.formatearFecha(null)).toBe('Sin registro');
  });

  it('debería manejar fechas inválidas', () => {
    expect(component.formatearFecha('fecha invalida')).toBe('Sin registro');
  });

  it('debería mostrar el título del módulo', () => {
    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;
    const titulo = elemento.querySelector('h1');

    expect(titulo).not.toBeNull();
    expect(titulo?.textContent).toContain('Usuarios');
  });

  describe('permisos', () => {
    it('debería permitir gestionar usuarios con el permiso correspondiente', () => {
      fixture.detectChanges();

      expect(component.puedeGestionarUsuarios()).toBe(true);
      expect(authServiceMock.hasPermission).toHaveBeenCalledWith(
        'USUARIOS_GESTIONAR',
      );
    });

    it('debería permitir crear usuarios a un administrador autorizado', () => {
      fixture.detectChanges();

      expect(component.puedeCrearUsuario()).toBe(true);
      expect(authServiceMock.hasRole).toHaveBeenCalledWith(
        'Administrador',
      );
    });

    it('no debería permitir crear usuarios sin rol administrador', () => {
      authServiceMock.hasRole.mockReturnValue(false);

      fixture.detectChanges();

      expect(component.puedeGestionarUsuarios()).toBe(true);
      expect(component.puedeCrearUsuario()).toBe(false);
    });

    it('no debería permitir crear usuarios sin el permiso correspondiente', () => {
      authServiceMock.hasPermission.mockReturnValue(false);

      fixture.detectChanges();

      expect(component.puedeGestionarUsuarios()).toBe(false);
      expect(component.puedeCrearUsuario()).toBe(false);
    });

    it('debería mostrar Nuevo usuario al administrador', () => {
      fixture.detectChanges();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector('.header-actions .btn-primary');

      expect(boton).not.toBeNull();
      expect(boton.textContent).toContain('Nuevo usuario');
    });

    it('debería ocultar Nuevo usuario a usuarios no administradores', () => {
      authServiceMock.hasRole.mockReturnValue(false);

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.header-actions .btn-primary'),
      ).toBeNull();
    });
  });

  describe('creación de usuarios', () => {
    it('debería iniciar con el formulario cerrado', () => {
      fixture.detectChanges();

      expect(component.mostrarFormulario()).toBe(false);
      expect(component.modalAbierto()).toBe(false);
      expect(component.usuarioSeleccionado()).toBeNull();
    });

    it('debería abrir el formulario de nuevo usuario', () => {
      fixture.detectChanges();

      component.abrirNuevoUsuario();

      expect(component.mostrarFormulario()).toBe(true);
      expect(component.modalAbierto()).toBe(true);
      expect(component.usuarioSeleccionado()).toBeNull();
    });

    it('debería bloquear el desplazamiento al abrir el formulario', () => {
      fixture.detectChanges();

      component.abrirNuevoUsuario();

      expect(scrollStrategyMock.enable).toHaveBeenCalledTimes(1);
    });

    it('debería limpiar el mensaje de éxito al abrir el formulario', () => {
      fixture.detectChanges();

      component.successMessage.set('Operación correcta.');
      component.abrirNuevoUsuario();

      expect(component.successMessage()).toBeNull();
    });

    it('no debería abrir el formulario si no es administrador', () => {
      authServiceMock.hasRole.mockReturnValue(false);

      fixture.detectChanges();

      component.abrirNuevoUsuario();

      expect(component.mostrarFormulario()).toBe(false);
      expect(scrollStrategyMock.enable).not.toHaveBeenCalled();
    });

    it('no debería abrir el formulario sin permisos', () => {
      authServiceMock.hasPermission.mockReturnValue(false);

      fixture.detectChanges();

      component.abrirNuevoUsuario();

      expect(component.mostrarFormulario()).toBe(false);
    });

    it('no debería abrir el formulario durante la carga', () => {
      fixture.detectChanges();

      component.isLoading.set(true);
      component.abrirNuevoUsuario();

      expect(component.mostrarFormulario()).toBe(false);
    });

    it('no debería abrir dos formularios simultáneamente', () => {
      fixture.detectChanges();

      component.abrirNuevoUsuario();
      component.abrirNuevoUsuario();

      expect(scrollStrategyMock.enable).toHaveBeenCalledTimes(1);
    });

    it('debería mostrar el componente de formulario', () => {
      fixture.detectChanges();

      component.abrirNuevoUsuario();
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('app-usuario-formulario'),
      ).not.toBeNull();
    });
  });

  describe('edición de usuarios', () => {
    it('debería abrir el formulario con el usuario seleccionado', () => {
      fixture.detectChanges();

      component.abrirEditarUsuario(usuariosMock[1]);

      expect(component.mostrarFormulario()).toBe(true);
      expect(component.usuarioSeleccionado()).toEqual(usuariosMock[1]);
      expect(scrollStrategyMock.enable).toHaveBeenCalledTimes(1);
    });

    it('no debería permitir editar usuarios inactivos', () => {
      fixture.detectChanges();

      component.abrirEditarUsuario(usuariosMock[2]);

      expect(component.mostrarFormulario()).toBe(false);
      expect(component.usuarioSeleccionado()).toBeNull();
    });

    it('no debería permitir editar sin permiso', () => {
      authServiceMock.hasPermission.mockReturnValue(false);

      fixture.detectChanges();

      component.abrirEditarUsuario(usuariosMock[1]);

      expect(component.mostrarFormulario()).toBe(false);
    });

    it('no debería abrir la edición durante la carga', () => {
      fixture.detectChanges();

      component.isLoading.set(true);
      component.abrirEditarUsuario(usuariosMock[1]);

      expect(component.mostrarFormulario()).toBe(false);
    });

    it('no debería abrir la edición con otro modal abierto', () => {
      fixture.detectChanges();

      component.abrirNuevoUsuario();
      component.abrirEditarUsuario(usuariosMock[1]);

      expect(component.usuarioSeleccionado()).toBeNull();
      expect(scrollStrategyMock.enable).toHaveBeenCalledTimes(1);
    });

    it('debería deshabilitar Editar para usuarios inactivos', () => {
      fixture.detectChanges();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '[aria-label="Editar usuario usuario.inactivo"]',
        );

      expect(boton.disabled).toBe(true);
    });

    it('debería habilitar Editar para usuarios activos', () => {
      fixture.detectChanges();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '[aria-label="Editar usuario empleado.prueba"]',
        );

      expect(boton.disabled).toBe(false);
    });

    it('debería abrir la edición sin rol administrador si tiene permiso', () => {
      authServiceMock.hasRole.mockReturnValue(false);

      fixture.detectChanges();

      component.abrirEditarUsuario(usuariosMock[1]);

      expect(component.mostrarFormulario()).toBe(true);
      expect(component.usuarioSeleccionado()).toEqual(usuariosMock[1]);
    });
  });

  describe('cierre del formulario', () => {
    it('debería cerrar el formulario', () => {
      fixture.detectChanges();

      component.abrirNuevoUsuario();
      component.cerrarFormulario();

      expect(component.mostrarFormulario()).toBe(false);
      expect(component.modalAbierto()).toBe(false);
    });

    it('debería limpiar el usuario seleccionado al cerrar', () => {
      fixture.detectChanges();

      component.abrirEditarUsuario(usuariosMock[1]);
      component.cerrarFormulario();

      expect(component.usuarioSeleccionado()).toBeNull();
    });

    it('debería restaurar el desplazamiento al cerrar', () => {
      fixture.detectChanges();

      component.abrirNuevoUsuario();
      component.cerrarFormulario();

      expect(scrollStrategyMock.disable).toHaveBeenCalledTimes(1);
    });

    it('no debería cerrar nuevamente un formulario cerrado', () => {
      fixture.detectChanges();

      component.cerrarFormulario();

      expect(scrollStrategyMock.disable).not.toHaveBeenCalled();
    });

    it('debería restaurar el desplazamiento al destruir el componente', () => {
      fixture.detectChanges();

      component.abrirNuevoUsuario();
      fixture.destroy();

      expect(scrollStrategyMock.disable).toHaveBeenCalled();
    });

    it('no debería actualizar el listado mientras el modal está abierto', () => {
      fixture.detectChanges();

      component.abrirNuevoUsuario();
      component.cargarUsuarios();

      expect(usuarioServiceMock.getUsuarios).toHaveBeenCalledTimes(1);
    });
  });

  describe('usuario guardado', () => {
    const respuesta: UsuarioResponse = {
      ...usuariosMock[1],
      mensaje: 'Usuario registrado correctamente.',
    };

    it('debería cerrar el formulario después del guardado', () => {
      fixture.detectChanges();

      component.abrirNuevoUsuario();
      component.onUsuarioGuardado(respuesta);

      expect(component.mostrarFormulario()).toBe(false);
    });

    it('debería mostrar el mensaje de éxito', () => {
      fixture.detectChanges();

      component.abrirNuevoUsuario();
      component.onUsuarioGuardado(respuesta);

      expect(component.successMessage()).toBe(
        'Usuario registrado correctamente.',
      );
    });

    it('debería actualizar el listado después del guardado', () => {
      fixture.detectChanges();

      component.abrirNuevoUsuario();
      component.onUsuarioGuardado(respuesta);

      expect(usuarioServiceMock.getUsuarios).toHaveBeenCalledTimes(2);
    });

    it('debería restaurar el desplazamiento después del guardado', () => {
      fixture.detectChanges();

      component.abrirNuevoUsuario();
      component.onUsuarioGuardado(respuesta);

      expect(scrollStrategyMock.disable).toHaveBeenCalledTimes(1);
    });
  });
  describe('detalle de usuarios', () => {
  it('debería iniciar con el modal de detalle cerrado', () => {
    fixture.detectChanges();

    expect(component.usuarioDetalleId()).toBeNull();
    expect(component.modalAbierto()).toBe(false);
  });

  it('debería abrir el detalle de un usuario activo', () => {
    fixture.detectChanges();

    component.abrirDetalleUsuario(usuariosMock[1]);

    expect(component.usuarioDetalleId()).toBe(4);
    expect(component.modalAbierto()).toBe(true);
  });

  it('debería abrir el detalle de un usuario inactivo', () => {
    fixture.detectChanges();

    component.abrirDetalleUsuario(usuariosMock[2]);

    expect(component.usuarioDetalleId()).toBe(5);
    expect(component.modalAbierto()).toBe(true);
  });

  it('debería bloquear el desplazamiento al abrir el detalle', () => {
    fixture.detectChanges();

    component.abrirDetalleUsuario(usuariosMock[1]);

    expect(scrollStrategyMock.enable).toHaveBeenCalledTimes(1);
  });

  it('no debería abrir el detalle sin permiso', () => {
    authServiceMock.hasPermission.mockReturnValue(false);

    fixture.detectChanges();

    component.abrirDetalleUsuario(usuariosMock[1]);

    expect(component.usuarioDetalleId()).toBeNull();
    expect(scrollStrategyMock.enable).not.toHaveBeenCalled();
  });

  it('debería permitir consultar el detalle sin rol administrador', () => {
    authServiceMock.hasRole.mockReturnValue(false);

    fixture.detectChanges();

    component.abrirDetalleUsuario(usuariosMock[1]);

    expect(component.usuarioDetalleId()).toBe(4);
  });

  it('no debería abrir el detalle durante la carga', () => {
    fixture.detectChanges();

    component.isLoading.set(true);
    component.abrirDetalleUsuario(usuariosMock[1]);

    expect(component.usuarioDetalleId()).toBeNull();
  });

  it('no debería abrir el detalle con el formulario abierto', () => {
    fixture.detectChanges();

    component.abrirNuevoUsuario();
    component.abrirDetalleUsuario(usuariosMock[1]);

    expect(component.mostrarFormulario()).toBe(true);
    expect(component.usuarioDetalleId()).toBeNull();
    expect(scrollStrategyMock.enable).toHaveBeenCalledTimes(1);
  });

  it('no debería abrir dos detalles simultáneamente', () => {
    fixture.detectChanges();

    component.abrirDetalleUsuario(usuariosMock[1]);
    component.abrirDetalleUsuario(usuariosMock[2]);

    expect(component.usuarioDetalleId()).toBe(4);
    expect(scrollStrategyMock.enable).toHaveBeenCalledTimes(1);
  });

  it('no debería abrir el formulario de creación con el detalle abierto', () => {
    fixture.detectChanges();

    component.abrirDetalleUsuario(usuariosMock[1]);
    component.abrirNuevoUsuario();

    expect(component.mostrarFormulario()).toBe(false);
    expect(component.usuarioDetalleId()).toBe(4);
  });

  it('no debería abrir el formulario de edición con el detalle abierto', () => {
    fixture.detectChanges();

    component.abrirDetalleUsuario(usuariosMock[1]);
    component.abrirEditarUsuario(usuariosMock[0]);

    expect(component.mostrarFormulario()).toBe(false);
    expect(component.usuarioDetalleId()).toBe(4);
  });

  it('debería cerrar el modal de detalle', () => {
    fixture.detectChanges();

    component.abrirDetalleUsuario(usuariosMock[1]);
    component.cerrarDetalleUsuario();

    expect(component.usuarioDetalleId()).toBeNull();
    expect(component.modalAbierto()).toBe(false);
  });

  it('debería restaurar el desplazamiento al cerrar el detalle', () => {
    fixture.detectChanges();

    component.abrirDetalleUsuario(usuariosMock[1]);
    component.cerrarDetalleUsuario();

    expect(scrollStrategyMock.disable).toHaveBeenCalledTimes(1);
  });

  it('no debería cerrar nuevamente un detalle cerrado', () => {
    fixture.detectChanges();

    component.cerrarDetalleUsuario();

    expect(scrollStrategyMock.disable).not.toHaveBeenCalled();
  });

  it('no debería actualizar el listado mientras el detalle está abierto', () => {
    fixture.detectChanges();

    component.abrirDetalleUsuario(usuariosMock[1]);
    component.cargarUsuarios();

    expect(usuarioServiceMock.getUsuarios).toHaveBeenCalledTimes(1);
  });

  it('debería mostrar el botón de detalle para usuarios activos', () => {
    fixture.detectChanges();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '[aria-label="Ver detalle de usuario empleado.prueba"]',
      );

    expect(boton).not.toBeNull();
    expect(boton.disabled).toBe(false);
  });

  it('debería mostrar el botón de detalle para usuarios inactivos', () => {
    fixture.detectChanges();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '[aria-label="Ver detalle de usuario usuario.inactivo"]',
      );

    expect(boton).not.toBeNull();
    expect(boton.disabled).toBe(false);
  });

  it('debería abrir el detalle mediante su botón', () => {
    fixture.detectChanges();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '[aria-label="Ver detalle de usuario empleado.prueba"]',
      );

    boton.click();

    expect(component.usuarioDetalleId()).toBe(4);
  });

  it('debería renderizar el componente de detalle', () => {
    fixture.detectChanges();

    component.abrirDetalleUsuario(usuariosMock[1]);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('app-usuario-detalle'),
    ).not.toBeNull();
  });

  it('debería consultar el usuario seleccionado al renderizar el detalle', () => {
    fixture.detectChanges();

    component.abrirDetalleUsuario(usuariosMock[1]);
    fixture.detectChanges();

    expect(usuarioServiceMock.getUsuarioPorId).toHaveBeenCalledWith(4);
  });

  it('debería cerrar el detalle desde el componente hijo', () => {
    fixture.detectChanges();

    component.abrirDetalleUsuario(usuariosMock[1]);
    fixture.detectChanges();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        'app-usuario-detalle .modal-footer button',
      );

    boton.click();
    fixture.detectChanges();

    expect(component.usuarioDetalleId()).toBeNull();
    expect(component.modalAbierto()).toBe(false);
    expect(
      fixture.nativeElement.querySelector('app-usuario-detalle'),
    ).toBeNull();
  });

  it('debería restaurar el desplazamiento al destruir el componente', () => {
    fixture.detectChanges();

    component.abrirDetalleUsuario(usuariosMock[1]);
    fixture.destroy();

    expect(scrollStrategyMock.disable).toHaveBeenCalled();
  });
});
describe('activación y desactivación de usuarios', () => {
  it('debería iniciar sin un usuario seleccionado para cambiar su estado', () => {
    fixture.detectChanges();

    expect(component.usuarioEstadoSeleccionado()).toBeNull();
    expect(component.modalAbierto()).toBe(false);
  });

  it('debería abrir el modal para desactivar un usuario activo', () => {
    fixture.detectChanges();

    component.abrirCambioEstadoUsuario(usuariosMock[1]);

    expect(component.usuarioEstadoSeleccionado()).toEqual(usuariosMock[1]);
    expect(component.modalAbierto()).toBe(true);
  });

  it('debería abrir el modal para activar un usuario inactivo', () => {
    fixture.detectChanges();

    component.abrirCambioEstadoUsuario(usuariosMock[2]);

    expect(component.usuarioEstadoSeleccionado()).toEqual(usuariosMock[2]);
    expect(component.modalAbierto()).toBe(true);
  });

  it('debería bloquear el desplazamiento al abrir el modal', () => {
    fixture.detectChanges();

    component.abrirCambioEstadoUsuario(usuariosMock[1]);

    expect(scrollStrategyMock.enable).toHaveBeenCalledTimes(1);
  });

  it('debería limpiar el mensaje de éxito al abrir el modal', () => {
    fixture.detectChanges();

    component.successMessage.set('Operación correcta.');
    component.abrirCambioEstadoUsuario(usuariosMock[1]);

    expect(component.successMessage()).toBeNull();
  });

  it('no debería abrir el modal sin permisos', () => {
    authServiceMock.hasPermission.mockReturnValue(false);

    fixture.detectChanges();

    component.abrirCambioEstadoUsuario(usuariosMock[1]);

    expect(component.usuarioEstadoSeleccionado()).toBeNull();
    expect(scrollStrategyMock.enable).not.toHaveBeenCalled();
  });

  it('no debería abrir el modal durante la carga', () => {
    fixture.detectChanges();

    component.isLoading.set(true);
    component.abrirCambioEstadoUsuario(usuariosMock[1]);

    expect(component.usuarioEstadoSeleccionado()).toBeNull();
  });

  it('no debería abrir el modal con el formulario abierto', () => {
    fixture.detectChanges();

    component.abrirNuevoUsuario();
    component.abrirCambioEstadoUsuario(usuariosMock[1]);

    expect(component.usuarioEstadoSeleccionado()).toBeNull();
    expect(component.mostrarFormulario()).toBe(true);
  });

  it('no debería abrir el modal con el detalle abierto', () => {
    fixture.detectChanges();

    component.abrirDetalleUsuario(usuariosMock[1]);
    component.abrirCambioEstadoUsuario(usuariosMock[2]);

    expect(component.usuarioEstadoSeleccionado()).toBeNull();
    expect(component.usuarioDetalleId()).toBe(4);
  });

  it('no debería abrir dos modales de estado simultáneamente', () => {
    fixture.detectChanges();

    component.abrirCambioEstadoUsuario(usuariosMock[1]);
    component.abrirCambioEstadoUsuario(usuariosMock[2]);

    expect(component.usuarioEstadoSeleccionado()).toEqual(usuariosMock[1]);
    expect(scrollStrategyMock.enable).toHaveBeenCalledTimes(1);
  });

  it('no debería abrir el formulario de creación con el modal de estado abierto', () => {
    fixture.detectChanges();

    component.abrirCambioEstadoUsuario(usuariosMock[1]);
    component.abrirNuevoUsuario();

    expect(component.mostrarFormulario()).toBe(false);
    expect(component.usuarioEstadoSeleccionado()).toEqual(usuariosMock[1]);
  });

  it('no debería abrir el formulario de edición con el modal de estado abierto', () => {
    fixture.detectChanges();

    component.abrirCambioEstadoUsuario(usuariosMock[1]);
    component.abrirEditarUsuario(usuariosMock[0]);

    expect(component.mostrarFormulario()).toBe(false);
  });

  it('no debería abrir el detalle con el modal de estado abierto', () => {
    fixture.detectChanges();

    component.abrirCambioEstadoUsuario(usuariosMock[1]);
    component.abrirDetalleUsuario(usuariosMock[0]);

    expect(component.usuarioDetalleId()).toBeNull();
  });

  it('no debería actualizar el listado con el modal de estado abierto', () => {
    fixture.detectChanges();

    component.abrirCambioEstadoUsuario(usuariosMock[1]);
    component.cargarUsuarios();

    expect(usuarioServiceMock.getUsuarios).toHaveBeenCalledTimes(1);
  });

  it('debería cerrar el modal de estado', () => {
    fixture.detectChanges();

    component.abrirCambioEstadoUsuario(usuariosMock[1]);
    component.cerrarCambioEstadoUsuario();

    expect(component.usuarioEstadoSeleccionado()).toBeNull();
    expect(component.modalAbierto()).toBe(false);
  });

  it('debería restaurar el desplazamiento al cerrar el modal', () => {
    fixture.detectChanges();

    component.abrirCambioEstadoUsuario(usuariosMock[1]);
    component.cerrarCambioEstadoUsuario();

    expect(scrollStrategyMock.disable).toHaveBeenCalledTimes(1);
  });

  it('no debería cerrar nuevamente un modal de estado cerrado', () => {
    fixture.detectChanges();

    component.cerrarCambioEstadoUsuario();

    expect(scrollStrategyMock.disable).not.toHaveBeenCalled();
  });

  it('debería mostrar Desactivar para los usuarios activos', () => {
    fixture.detectChanges();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '[aria-label="Desactivar usuario empleado.prueba"]',
      );

    expect(boton).not.toBeNull();
    expect(boton.disabled).toBe(false);
    expect(
      boton.classList.contains('action-button--deactivate'),
    ).toBe(true);
  });

  it('debería mostrar Activar para los usuarios inactivos', () => {
    fixture.detectChanges();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '[aria-label="Activar usuario usuario.inactivo"]',
      );

    expect(boton).not.toBeNull();
    expect(boton.disabled).toBe(false);
    expect(
      boton.classList.contains('action-button--activate'),
    ).toBe(true);
  });

  it('debería abrir el modal mediante el botón Desactivar', () => {
    fixture.detectChanges();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '[aria-label="Desactivar usuario empleado.prueba"]',
      );

    boton.click();

    expect(component.usuarioEstadoSeleccionado()).toEqual(usuariosMock[1]);
  });

  it('debería abrir el modal mediante el botón Activar', () => {
    fixture.detectChanges();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '[aria-label="Activar usuario usuario.inactivo"]',
      );

    boton.click();

    expect(component.usuarioEstadoSeleccionado()).toEqual(usuariosMock[2]);
  });

  it('debería renderizar el componente de estado', () => {
    fixture.detectChanges();

    component.abrirCambioEstadoUsuario(usuariosMock[1]);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('app-usuario-estado'),
    ).not.toBeNull();
  });

  it('debería cerrar el modal mediante el botón Cancelar del componente hijo', () => {
    fixture.detectChanges();

    component.abrirCambioEstadoUsuario(usuariosMock[1]);
    fixture.detectChanges();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        'app-usuario-estado .btn-secondary',
      );

    boton.click();
    fixture.detectChanges();

    expect(component.usuarioEstadoSeleccionado()).toBeNull();
    expect(component.modalAbierto()).toBe(false);
    expect(
      fixture.nativeElement.querySelector('app-usuario-estado'),
    ).toBeNull();
  });

  it('debería cerrar el modal después de cambiar el estado', () => {
    fixture.detectChanges();

    component.abrirCambioEstadoUsuario(usuariosMock[1]);

    component.onEstadoUsuarioGuardado({
      mensaje: 'Usuario desactivado correctamente.',
      id: 4,
      nombreUsuario: 'empleado.prueba',
      activo: false,
    });

    expect(component.usuarioEstadoSeleccionado()).toBeNull();
    expect(component.modalAbierto()).toBe(false);
  });

  it('debería mostrar el mensaje de éxito después de cambiar el estado', () => {
    fixture.detectChanges();

    component.abrirCambioEstadoUsuario(usuariosMock[1]);

    component.onEstadoUsuarioGuardado({
      mensaje: 'Usuario desactivado correctamente.',
      id: 4,
      nombreUsuario: 'empleado.prueba',
      activo: false,
    });

    expect(component.successMessage()).toBe(
      'Usuario desactivado correctamente.',
    );
  });

  it('debería actualizar el listado después de cambiar el estado', () => {
    fixture.detectChanges();

    component.abrirCambioEstadoUsuario(usuariosMock[2]);

    component.onEstadoUsuarioGuardado({
      mensaje: 'Usuario activado correctamente.',
      id: 5,
      nombreUsuario: 'usuario.inactivo',
      activo: true,
    });

    expect(usuarioServiceMock.getUsuarios).toHaveBeenCalledTimes(2);
  });

  it('debería restaurar el desplazamiento después de guardar', () => {
    fixture.detectChanges();

    component.abrirCambioEstadoUsuario(usuariosMock[1]);

    component.onEstadoUsuarioGuardado({
      mensaje: 'Usuario desactivado correctamente.',
      id: 4,
      nombreUsuario: 'empleado.prueba',
      activo: false,
    });

    expect(scrollStrategyMock.disable).toHaveBeenCalledTimes(1);
  });

  it('debería desactivar un usuario desde el modal hijo', () => {
    fixture.detectChanges();

    component.abrirCambioEstadoUsuario(usuariosMock[1]);
    fixture.detectChanges();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        'app-usuario-estado .btn-danger',
      );

    boton.click();
    fixture.detectChanges();

    expect(usuarioServiceMock.desactivarUsuario).toHaveBeenCalledWith(4);
    expect(component.usuarioEstadoSeleccionado()).toBeNull();
    expect(component.successMessage()).toBe(
      'Usuario desactivado correctamente.',
    );
    expect(usuarioServiceMock.getUsuarios).toHaveBeenCalledTimes(2);
  });

  it('debería activar un usuario desde el modal hijo', () => {
    fixture.detectChanges();

    component.abrirCambioEstadoUsuario(usuariosMock[2]);
    fixture.detectChanges();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        'app-usuario-estado .btn-success',
      );

    boton.click();
    fixture.detectChanges();

    expect(usuarioServiceMock.activarUsuario).toHaveBeenCalledWith(5);
    expect(component.usuarioEstadoSeleccionado()).toBeNull();
    expect(component.successMessage()).toBe(
      'Usuario activado correctamente.',
    );
    expect(usuarioServiceMock.getUsuarios).toHaveBeenCalledTimes(2);
  });

  it('debería restaurar el desplazamiento al destruir el componente', () => {
    fixture.detectChanges();

    component.abrirCambioEstadoUsuario(usuariosMock[1]);
    fixture.destroy();

    expect(scrollStrategyMock.disable).toHaveBeenCalled();
  });
});
describe('gestión de roles de usuarios', () => {
  it('debería iniciar sin un usuario seleccionado para gestionar roles', () => {
    fixture.detectChanges();

    expect(component.usuarioRolesSeleccionado()).toBeNull();
    expect(component.modalAbierto()).toBe(false);
  });

  it('debería permitir consultar roles con el permiso correspondiente', () => {
    fixture.detectChanges();

    expect(component.puedeConsultarRoles()).toBe(true);

    expect(authServiceMock.hasPermission).toHaveBeenCalledWith(
      'ROLES_GESTIONAR',
    );
  });

  it('no debería permitir consultar roles sin el permiso correspondiente', () => {
    authServiceMock.hasPermission.mockImplementation(
      (codigo: string) => codigo !== 'ROLES_GESTIONAR',
    );

    fixture.detectChanges();

    expect(component.puedeConsultarRoles()).toBe(false);
    expect(component.puedeGestionarUsuarios()).toBe(true);
  });

  it('debería abrir el modal de roles de un usuario activo', () => {
    fixture.detectChanges();

    component.abrirRolesUsuario(usuariosMock[1]);

    expect(component.usuarioRolesSeleccionado()).toEqual(usuariosMock[1]);
    expect(component.modalAbierto()).toBe(true);
  });

  it('debería abrir el modal de roles de un usuario inactivo', () => {
    fixture.detectChanges();

    component.abrirRolesUsuario(usuariosMock[2]);

    expect(component.usuarioRolesSeleccionado()).toEqual(usuariosMock[2]);
    expect(component.modalAbierto()).toBe(true);
  });

  it('debería permitir consultar roles a un usuario no administrador', () => {
    authServiceMock.hasRole.mockReturnValue(false);

    fixture.detectChanges();

    component.abrirRolesUsuario(usuariosMock[1]);

    expect(component.usuarioRolesSeleccionado()).toEqual(usuariosMock[1]);
    expect(component.modalAbierto()).toBe(true);
  });

  it('debería bloquear el desplazamiento al abrir los roles', () => {
    fixture.detectChanges();

    component.abrirRolesUsuario(usuariosMock[1]);

    expect(scrollStrategyMock.enable).toHaveBeenCalledTimes(1);
  });

  it('no debería abrir el modal de roles sin permiso', () => {
    authServiceMock.hasPermission.mockImplementation(
      (codigo: string) => codigo !== 'ROLES_GESTIONAR',
    );

    fixture.detectChanges();

    component.abrirRolesUsuario(usuariosMock[1]);

    expect(component.usuarioRolesSeleccionado()).toBeNull();
    expect(scrollStrategyMock.enable).not.toHaveBeenCalled();
  });

  it('no debería abrir el modal de roles durante la carga', () => {
    fixture.detectChanges();

    component.isLoading.set(true);
    component.abrirRolesUsuario(usuariosMock[1]);

    expect(component.usuarioRolesSeleccionado()).toBeNull();
  });

  it('no debería abrir el modal de roles con el formulario abierto', () => {
    fixture.detectChanges();

    component.abrirNuevoUsuario();
    component.abrirRolesUsuario(usuariosMock[1]);

    expect(component.usuarioRolesSeleccionado()).toBeNull();
    expect(component.mostrarFormulario()).toBe(true);
  });

  it('no debería abrir el modal de roles con el detalle abierto', () => {
    fixture.detectChanges();

    component.abrirDetalleUsuario(usuariosMock[1]);
    component.abrirRolesUsuario(usuariosMock[2]);

    expect(component.usuarioRolesSeleccionado()).toBeNull();
    expect(component.usuarioDetalleId()).toBe(4);
  });

  it('no debería abrir el modal de roles con el modal de estado abierto', () => {
    fixture.detectChanges();

    component.abrirCambioEstadoUsuario(usuariosMock[1]);
    component.abrirRolesUsuario(usuariosMock[2]);

    expect(component.usuarioRolesSeleccionado()).toBeNull();
    expect(component.usuarioEstadoSeleccionado()).toEqual(usuariosMock[1]);
  });

  it('no debería abrir dos modales de roles simultáneamente', () => {
    fixture.detectChanges();

    component.abrirRolesUsuario(usuariosMock[1]);
    component.abrirRolesUsuario(usuariosMock[2]);

    expect(component.usuarioRolesSeleccionado()).toEqual(usuariosMock[1]);
    expect(scrollStrategyMock.enable).toHaveBeenCalledTimes(1);
  });

  it('no debería abrir otro formulario con el modal de roles abierto', () => {
    fixture.detectChanges();

    component.abrirRolesUsuario(usuariosMock[1]);
    component.abrirNuevoUsuario();
    component.abrirEditarUsuario(usuariosMock[0]);

    expect(component.mostrarFormulario()).toBe(false);
    expect(component.usuarioRolesSeleccionado()).toEqual(usuariosMock[1]);
  });

  it('no debería abrir el detalle con el modal de roles abierto', () => {
    fixture.detectChanges();

    component.abrirRolesUsuario(usuariosMock[1]);
    component.abrirDetalleUsuario(usuariosMock[0]);

    expect(component.usuarioDetalleId()).toBeNull();
  });

  it('no debería cambiar el estado con el modal de roles abierto', () => {
    fixture.detectChanges();

    component.abrirRolesUsuario(usuariosMock[1]);
    component.abrirCambioEstadoUsuario(usuariosMock[0]);

    expect(component.usuarioEstadoSeleccionado()).toBeNull();
  });

  it('no debería actualizar el listado con el modal de roles abierto', () => {
    fixture.detectChanges();

    component.abrirRolesUsuario(usuariosMock[1]);
    component.cargarUsuarios();

    expect(usuarioServiceMock.getUsuarios).toHaveBeenCalledTimes(1);
  });

  it('debería cerrar el modal de roles correctamente', () => {
    fixture.detectChanges();

    component.abrirRolesUsuario(usuariosMock[1]);
    component.cerrarRolesUsuario();

    expect(component.usuarioRolesSeleccionado()).toBeNull();
    expect(component.modalAbierto()).toBe(false);
  });

  it('debería restaurar el desplazamiento al cerrar los roles', () => {
    fixture.detectChanges();

    component.abrirRolesUsuario(usuariosMock[1]);
    component.cerrarRolesUsuario();

    expect(scrollStrategyMock.disable).toHaveBeenCalledTimes(1);
  });

  it('no debería cerrar nuevamente un modal de roles cerrado', () => {
    fixture.detectChanges();

    component.cerrarRolesUsuario();

    expect(scrollStrategyMock.disable).not.toHaveBeenCalled();
  });

  it('debería mostrar el botón Gestionar roles a usuarios autorizados', () => {
    fixture.detectChanges();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '[aria-label="Gestionar roles de empleado.prueba"]',
      );

    expect(boton).not.toBeNull();
    expect(boton.disabled).toBe(false);
  });

  it('debería ocultar el botón Gestionar roles sin permiso', () => {
    authServiceMock.hasPermission.mockImplementation(
      (codigo: string) => codigo !== 'ROLES_GESTIONAR',
    );

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.action-button--roles'),
    ).toBeNull();
  });

  it('debería abrir los roles mediante el botón correspondiente', () => {
    fixture.detectChanges();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '[aria-label="Gestionar roles de empleado.prueba"]',
      );

    boton.click();

    expect(component.usuarioRolesSeleccionado()).toEqual(usuariosMock[1]);
  });

  it('debería renderizar el componente de gestión de roles', () => {
    fixture.detectChanges();

    component.abrirRolesUsuario(usuariosMock[1]);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('app-usuario-roles'),
    ).not.toBeNull();
  });

  it('debería consultar los roles del usuario seleccionado', () => {
    fixture.detectChanges();

    component.abrirRolesUsuario(usuariosMock[1]);
    fixture.detectChanges();

    expect(
      usuarioServiceMock.getRolesDelUsuario,
    ).toHaveBeenCalledWith(4);
  });

  it('debería consultar el catálogo de roles activos', () => {
    fixture.detectChanges();

    component.abrirRolesUsuario(usuariosMock[1]);
    fixture.detectChanges();

    expect(rolServiceMock.getRoles).toHaveBeenCalledWith({
      activo: true,
    });
  });

  it('debería cerrar el modal de roles desde el componente hijo', () => {
    fixture.detectChanges();

    component.abrirRolesUsuario(usuariosMock[1]);
    fixture.detectChanges();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        'app-usuario-roles .close-button',
      );

    boton.click();
    fixture.detectChanges();

    expect(component.usuarioRolesSeleccionado()).toBeNull();
    expect(component.modalAbierto()).toBe(false);

    expect(
      fixture.nativeElement.querySelector('app-usuario-roles'),
    ).toBeNull();
  });

  it('debería restaurar el desplazamiento al destruir el componente', () => {
    fixture.detectChanges();

    component.abrirRolesUsuario(usuariosMock[1]);
    fixture.destroy();

    expect(scrollStrategyMock.disable).toHaveBeenCalled();
  });
});
describe('consulta de permisos de usuarios', () => {
  it('debería iniciar sin un usuario seleccionado para consultar permisos', () => {
    fixture.detectChanges();

    expect(component.usuarioPermisosSeleccionado()).toBeNull();
  });

  it('debería permitir consultar permisos con la autorización correspondiente', () => {
    fixture.detectChanges();

    expect(component.puedeConsultarPermisos()).toBe(true);
    expect(authServiceMock.hasPermission).toHaveBeenCalledWith(
      'PERMISOS_GESTIONAR',
    );
  });

  it('no debería permitir consultar permisos sin autorización', () => {
    authServiceMock.hasPermission.mockImplementation(
      (codigo: string) => codigo !== 'PERMISOS_GESTIONAR',
    );

    fixture.detectChanges();

    expect(component.puedeConsultarPermisos()).toBe(false);
  });

  it('debería abrir el modal de permisos de un usuario activo', () => {
    fixture.detectChanges();

    component.abrirPermisosUsuario(usuariosMock[1]);

    expect(component.usuarioPermisosSeleccionado()).toEqual(
      usuariosMock[1],
    );
    expect(component.modalAbierto()).toBe(true);
  });

  it('debería abrir el modal de permisos de un usuario inactivo', () => {
    fixture.detectChanges();

    component.abrirPermisosUsuario(usuariosMock[2]);

    expect(component.usuarioPermisosSeleccionado()).toEqual(
      usuariosMock[2],
    );
    expect(component.modalAbierto()).toBe(true);
  });

  it('debería permitir consultar permisos sin pertenecer al rol Administrador', () => {
    authServiceMock.hasRole.mockReturnValue(false);

    fixture.detectChanges();

    component.abrirPermisosUsuario(usuariosMock[1]);

    expect(component.usuarioPermisosSeleccionado()).toEqual(
      usuariosMock[1],
    );
  });

  it('no debería abrir el modal de permisos sin autorización', () => {
    authServiceMock.hasPermission.mockImplementation(
      (codigo: string) => codigo !== 'PERMISOS_GESTIONAR',
    );

    fixture.detectChanges();

    component.abrirPermisosUsuario(usuariosMock[1]);

    expect(component.usuarioPermisosSeleccionado()).toBeNull();
    expect(scrollStrategyMock.enable).not.toHaveBeenCalled();
  });

  it('no debería abrir el modal mientras se cargan los usuarios', () => {
    const respuesta = new Subject<Usuario[]>();

    usuarioServiceMock.getUsuarios.mockReturnValue(respuesta);

    fixture.detectChanges();

    component.abrirPermisosUsuario(usuariosMock[1]);

    expect(component.usuarioPermisosSeleccionado()).toBeNull();

    respuesta.next(usuariosMock);
    respuesta.complete();
  });

  it('debería bloquear el desplazamiento al abrir el modal', () => {
    fixture.detectChanges();

    component.abrirPermisosUsuario(usuariosMock[1]);

    expect(scrollStrategyMock.enable).toHaveBeenCalledTimes(1);
  });

  it('no debería abrir dos modales de permisos simultáneamente', () => {
    fixture.detectChanges();

    component.abrirPermisosUsuario(usuariosMock[1]);
    component.abrirPermisosUsuario(usuariosMock[2]);

    expect(component.usuarioPermisosSeleccionado()).toEqual(
      usuariosMock[1],
    );
    expect(scrollStrategyMock.enable).toHaveBeenCalledTimes(1);
  });

  it('no debería abrir permisos con el formulario de creación abierto', () => {
    fixture.detectChanges();

    component.abrirNuevoUsuario();
    component.abrirPermisosUsuario(usuariosMock[1]);

    expect(component.usuarioPermisosSeleccionado()).toBeNull();
  });

  it('no debería abrir permisos con el formulario de edición abierto', () => {
    fixture.detectChanges();

    component.abrirEditarUsuario(usuariosMock[1]);
    component.abrirPermisosUsuario(usuariosMock[1]);

    expect(component.usuarioPermisosSeleccionado()).toBeNull();
  });

  it('no debería abrir permisos con el detalle abierto', () => {
    fixture.detectChanges();

    component.abrirDetalleUsuario(usuariosMock[1]);
    component.abrirPermisosUsuario(usuariosMock[1]);

    expect(component.usuarioPermisosSeleccionado()).toBeNull();
  });

  it('no debería abrir permisos con el modal de estado abierto', () => {
    fixture.detectChanges();

    component.abrirCambioEstadoUsuario(usuariosMock[1]);
    component.abrirPermisosUsuario(usuariosMock[1]);

    expect(component.usuarioPermisosSeleccionado()).toBeNull();
  });

  it('no debería abrir permisos con el modal de roles abierto', () => {
    fixture.detectChanges();

    component.abrirRolesUsuario(usuariosMock[1]);
    component.abrirPermisosUsuario(usuariosMock[1]);

    expect(component.usuarioPermisosSeleccionado()).toBeNull();
  });

  it('no debería abrir el formulario de creación con permisos abiertos', () => {
    fixture.detectChanges();

    component.abrirPermisosUsuario(usuariosMock[1]);
    component.abrirNuevoUsuario();

    expect(component.mostrarFormulario()).toBe(false);
  });

  it('no debería abrir el formulario de edición con permisos abiertos', () => {
    fixture.detectChanges();

    component.abrirPermisosUsuario(usuariosMock[1]);
    component.abrirEditarUsuario(usuariosMock[0]);

    expect(component.mostrarFormulario()).toBe(false);
  });

  it('no debería abrir el detalle con permisos abiertos', () => {
    fixture.detectChanges();

    component.abrirPermisosUsuario(usuariosMock[1]);
    component.abrirDetalleUsuario(usuariosMock[0]);

    expect(component.usuarioDetalleId()).toBeNull();
  });

  it('no debería abrir el modal de estado con permisos abiertos', () => {
    fixture.detectChanges();

    component.abrirPermisosUsuario(usuariosMock[1]);
    component.abrirCambioEstadoUsuario(usuariosMock[2]);

    expect(component.usuarioEstadoSeleccionado()).toBeNull();
  });

  it('no debería abrir el modal de roles con permisos abiertos', () => {
    fixture.detectChanges();

    component.abrirPermisosUsuario(usuariosMock[1]);
    component.abrirRolesUsuario(usuariosMock[0]);

    expect(component.usuarioRolesSeleccionado()).toBeNull();
  });

  it('no debería actualizar el listado con permisos abiertos', () => {
    fixture.detectChanges();

    component.abrirPermisosUsuario(usuariosMock[1]);
    component.cargarUsuarios();

    expect(usuarioServiceMock.getUsuarios).toHaveBeenCalledTimes(1);
  });

  it('debería cerrar el modal de permisos', () => {
    fixture.detectChanges();

    component.abrirPermisosUsuario(usuariosMock[1]);
    component.cerrarPermisosUsuario();

    expect(component.usuarioPermisosSeleccionado()).toBeNull();
    expect(component.modalAbierto()).toBe(false);
  });

  it('debería restaurar el desplazamiento al cerrar el modal', () => {
    fixture.detectChanges();

    component.abrirPermisosUsuario(usuariosMock[1]);
    component.cerrarPermisosUsuario();

    expect(scrollStrategyMock.disable).toHaveBeenCalledTimes(1);
  });

  it('no debería cerrar nuevamente un modal de permisos cerrado', () => {
    fixture.detectChanges();

    component.cerrarPermisosUsuario();

    expect(scrollStrategyMock.disable).not.toHaveBeenCalled();
  });

  it('debería mostrar los botones para consultar permisos', () => {
    fixture.detectChanges();

    const botones = fixture.nativeElement.querySelectorAll(
      '.action-button--permissions',
    );

    expect(botones.length).toBe(3);
  });

  it('no debería mostrar los botones de permisos sin autorización', () => {
    authServiceMock.hasPermission.mockImplementation(
      (codigo: string) => codigo !== 'PERMISOS_GESTIONAR',
    );

    fixture.detectChanges();

    const botones = fixture.nativeElement.querySelectorAll(
      '.action-button--permissions',
    );

    expect(botones.length).toBe(0);
  });

  it('debería abrir el modal mediante el botón Ver permisos', () => {
    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      '[aria-label="Ver permisos de empleado.prueba"]',
    ) as HTMLButtonElement;

    expect(boton).not.toBeNull();

    boton.click();
    fixture.detectChanges();

    expect(component.usuarioPermisosSeleccionado()).toEqual(
      usuariosMock[1],
    );
  });

  it('debería renderizar el componente de permisos', () => {
    fixture.detectChanges();

    component.abrirPermisosUsuario(usuariosMock[1]);

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('app-usuario-permisos'),
    ).not.toBeNull();
  });

  it('debería consultar los permisos del usuario seleccionado', () => {
    fixture.detectChanges();

    component.abrirPermisosUsuario(usuariosMock[1]);

    fixture.detectChanges();

    expect(
      usuarioServiceMock.getPermisosDelUsuario,
    ).toHaveBeenCalledWith(4);
  });

  it('debería cerrar el modal mediante el botón Cerrar del componente hijo', () => {
    fixture.detectChanges();

    component.abrirPermisosUsuario(usuariosMock[1]);

    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      'app-usuario-permisos .close-button',
    ) as HTMLButtonElement;

    expect(boton).not.toBeNull();

    boton.click();
    fixture.detectChanges();

    expect(component.usuarioPermisosSeleccionado()).toBeNull();
    expect(component.modalAbierto()).toBe(false);

    expect(
      fixture.nativeElement.querySelector('app-usuario-permisos'),
    ).toBeNull();
  });

  it('debería restaurar el desplazamiento al destruir el componente', () => {
    fixture.detectChanges();

    component.abrirPermisosUsuario(usuariosMock[1]);

    fixture.destroy();

    expect(scrollStrategyMock.disable).toHaveBeenCalledTimes(1);
  });
});
});