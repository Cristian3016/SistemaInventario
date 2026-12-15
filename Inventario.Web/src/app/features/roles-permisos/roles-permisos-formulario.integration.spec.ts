import { Overlay } from '@angular/cdk/overlay';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { of, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Permisos } from '../../core/constants/permisos.constants';
import { AuthService } from '../../core/services/auth.service';
import { PermisoService } from '../../core/services/permiso.service';
import { RolService } from '../../core/services/rol.service';
import { Rol, RolRespuesta } from '../../models/rol.model';
import { RolesPermisosComponent } from './roles-permisos.component';
import { RolFormularioComponent } from './rol-formulario/rol-formulario.component';

describe('RolesPermisosComponent - Integración formulario', () => {
  let fixture: ComponentFixture<RolesPermisosComponent>;
  let component: RolesPermisosComponent;

  const administradorMock: Rol = {
    id: 1,
    nombre: 'Administrador',
    descripcion: 'Administración completa.',
    activo: true,
    fechaCreacion: '2026-11-23T00:00:00Z',
  };

  const rolActivoMock: Rol = {
    id: 2,
    nombre: 'Consulta Inventario',
    descripcion: 'Permite consultar productos.',
    activo: true,
    fechaCreacion: '2026-11-24T00:00:00Z',
  };

  const rolInactivoMock: Rol = {
    id: 7,
    nombre: 'Rol de prueba',
    descripcion: 'Rol temporal.',
    activo: false,
    fechaCreacion: '2026-12-15T14:00:00Z',
  };

  const rolesMock: Rol[] = [
    administradorMock,
    rolActivoMock,
    rolInactivoMock,
  ];

  const rolCreadoMock: RolRespuesta = {
    mensaje: 'Rol registrado correctamente.',
    id: 8,
    nombre: 'Operador Comercial',
    descripcion: 'Gestiona operaciones comerciales.',
    activo: true,
    fechaCreacion: '2026-12-15T14:00:00Z',
  };

  const rolActualizadoMock: RolRespuesta = {
    ...rolActivoMock,
    nombre: 'Consulta Inventario Actualizada',
    mensaje: 'Rol actualizado correctamente.',
  };

  const rolServiceMock = {
    getRoles: vi.fn(),
    crearRol: vi.fn(),
    actualizarRol: vi.fn(),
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

    rolServiceMock.getRoles.mockReturnValue(of(rolesMock));

    rolServiceMock.crearRol.mockReturnValue(of(rolCreadoMock));

    rolServiceMock.actualizarRol.mockReturnValue(
      of(rolActualizadoMock),
    );

    permisoServiceMock.getPermisos.mockReturnValue(of([]));

    authServiceMock.hasPermission.mockReturnValue(true);

    authServiceMock.hasRole.mockReturnValue(true);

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

  function obtenerFormulario(): RolFormularioComponent {
    fixture.detectChanges();

    return fixture.debugElement.query(
      By.directive(RolFormularioComponent),
    ).componentInstance as RolFormularioComponent;
  }

  describe('apertura del formulario', () => {
    it('debería abrir el formulario de creación', () => {
      iniciar();

      component.abrirNuevoRol();

      const formulario = obtenerFormulario();

      expect(component.mostrarFormulario()).toBe(true);
      expect(component.modalAbierto()).toBe(true);
      expect(component.rolSeleccionado()).toBeNull();

      expect(formulario.esEdicion()).toBe(false);

      expect(scrollStrategyMock.enable).toHaveBeenCalledOnce();
    });

    it('debería abrir el formulario de edición', () => {
      iniciar();

      component.abrirEditarRol(rolActivoMock);

      const formulario = obtenerFormulario();

      expect(component.mostrarFormulario()).toBe(true);

      expect(component.rolSeleccionado()).toEqual(rolActivoMock);

      expect(formulario.esEdicion()).toBe(true);

      expect(formulario.form.getRawValue()).toEqual({
        nombre: rolActivoMock.nombre,
        descripcion: rolActivoMock.descripcion,
      });
    });

    it.each([
      administradorMock,
      rolInactivoMock,
    ])(
      'debería impedir la edición del rol $nombre',
      (rol) => {
        iniciar();

        component.abrirEditarRol(rol);

        expect(component.mostrarFormulario()).toBe(false);

        expect(component.rolSeleccionado()).toBeNull();

        expect(scrollStrategyMock.enable).not.toHaveBeenCalled();
      },
    );

    it('debería impedir la apertura a usuarios no administradores', () => {
      authServiceMock.hasRole.mockReturnValue(false);

      iniciar();

      component.abrirNuevoRol();
      component.abrirEditarRol(rolActivoMock);

      expect(component.modalAbierto()).toBe(false);

      expect(scrollStrategyMock.enable).not.toHaveBeenCalled();
    });

    it('debería impedir la apertura sin permisos de roles', () => {
      authServiceMock.hasPermission.mockImplementation(
        (permiso: string) => permiso === Permisos.PermisosGestionar,
      );

      iniciar();

      component.abrirNuevoRol();
      component.abrirEditarRol(rolActivoMock);

      expect(component.modalAbierto()).toBe(false);
    });

    it('debería impedir la apertura desde la vista de permisos', () => {
      iniciar();

      component.cambiarVista('permisos');

      component.abrirNuevoRol();
      component.abrirEditarRol(rolActivoMock);

      expect(component.modalAbierto()).toBe(false);
    });

    it('debería impedir la apertura durante la carga', () => {
      const respuesta = new Subject<Rol[]>();

      rolServiceMock.getRoles.mockReturnValue(
        respuesta.asObservable(),
      );

      iniciar();

      component.abrirNuevoRol();
      component.abrirEditarRol(rolActivoMock);

      expect(component.modalAbierto()).toBe(false);

      respuesta.complete();
    });

    it('debería impedir abrir otro formulario simultáneamente', () => {
      iniciar();

      component.abrirNuevoRol();
      component.abrirEditarRol(rolActivoMock);

      expect(component.modalAbierto()).toBe(true);

      expect(component.rolSeleccionado()).toBeNull();

      expect(scrollStrategyMock.enable).toHaveBeenCalledOnce();
    });
  });

  describe('bloqueo de la pantalla principal', () => {
    it('debería impedir el cambio de vista con el modal abierto', () => {
      iniciar();

      component.abrirNuevoRol();

      component.cambiarVista('permisos');

      expect(component.vistaActiva()).toBe('roles');

      expect(
        permisoServiceMock.getPermisos,
      ).not.toHaveBeenCalled();
    });

    it('debería impedir la actualización con el modal abierto', () => {
      iniciar();

      component.abrirNuevoRol();

      component.cargarDatos();

      expect(rolServiceMock.getRoles).toHaveBeenCalledOnce();
    });

    it('debería impedir limpiar filtros con el modal abierto', () => {
      iniciar();

      component.busqueda.set('Consulta');

      component.filtroEstado.set('activos');

      component.abrirNuevoRol();

      component.limpiarFiltros();

      expect(component.busqueda()).toBe('Consulta');

      expect(component.filtroEstado()).toBe('activos');
    });
  });

  describe('cierre del formulario', () => {
    it('debería cerrar el formulario y limpiar el rol seleccionado', () => {
      iniciar();

      component.abrirEditarRol(rolActivoMock);

      component.cerrarFormulario();

      expect(component.modalAbierto()).toBe(false);

      expect(component.rolSeleccionado()).toBeNull();

      expect(scrollStrategyMock.disable).toHaveBeenCalledOnce();
    });

    it('debería cerrar al recibir la cancelación del formulario', () => {
      iniciar();

      component.abrirNuevoRol();

      const formulario = obtenerFormulario();

      formulario.cerrar();

      fixture.detectChanges();

      expect(component.modalAbierto()).toBe(false);

      expect(
        fixture.debugElement.query(
          By.directive(RolFormularioComponent),
        ),
      ).toBeNull();

      expect(scrollStrategyMock.disable).toHaveBeenCalledOnce();
    });

    it('debería ignorar el cierre de un formulario inexistente', () => {
      iniciar();

      component.cerrarFormulario();

      expect(scrollStrategyMock.disable).not.toHaveBeenCalled();
    });

    it('debería liberar el desplazamiento al destruir el componente', () => {
      iniciar();

      component.abrirNuevoRol();

      fixture.destroy();

      expect(scrollStrategyMock.disable).toHaveBeenCalled();
    });
  });

  describe('guardado de roles', () => {
    it('debería crear un rol y actualizar el listado', () => {
      iniciar();

      rolServiceMock.getRoles.mockReturnValue(
        of([...rolesMock, rolCreadoMock]),
      );

      component.abrirNuevoRol();

      const formulario = obtenerFormulario();

      formulario.form.setValue({
        nombre: rolCreadoMock.nombre,
        descripcion: rolCreadoMock.descripcion,
      });

      formulario.guardar();

      expect(rolServiceMock.crearRol).toHaveBeenCalledWith({
        nombre: rolCreadoMock.nombre,
        descripcion: rolCreadoMock.descripcion,
      });

      expect(component.modalAbierto()).toBe(false);

      expect(component.successMessage()).toBe(
        rolCreadoMock.mensaje,
      );

      expect(rolServiceMock.getRoles).toHaveBeenCalledTimes(2);

      expect(component.totalRegistros()).toBe(4);
    });

    it('debería actualizar un rol y refrescar el listado', () => {
      iniciar();

      rolServiceMock.getRoles.mockReturnValue(
        of([
          administradorMock,
          rolActualizadoMock,
          rolInactivoMock,
        ]),
      );

      component.abrirEditarRol(rolActivoMock);

      const formulario = obtenerFormulario();

      formulario.form.setValue({
        nombre: rolActualizadoMock.nombre,
        descripcion: rolActualizadoMock.descripcion,
      });

      formulario.guardar();

      expect(rolServiceMock.actualizarRol).toHaveBeenCalledWith(
        rolActivoMock.id,
        {
          nombre: rolActualizadoMock.nombre,
          descripcion: rolActualizadoMock.descripcion,
        },
      );

      expect(component.modalAbierto()).toBe(false);

      expect(component.successMessage()).toBe(
        rolActualizadoMock.mensaje,
      );

      expect(rolServiceMock.getRoles).toHaveBeenCalledTimes(2);

      expect(component.registros()[1].nombre).toBe(
        rolActualizadoMock.nombre,
      );
    });

    it('debería ignorar el guardado sin un formulario abierto', () => {
      iniciar();

      component.onRolGuardado(rolCreadoMock);

      expect(component.successMessage()).toBeNull();

      expect(rolServiceMock.getRoles).toHaveBeenCalledOnce();
    });
  });

  describe('interfaz', () => {
    it('debería mostrar el botón Nuevo rol al administrador', () => {
      iniciar();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(
        elemento.querySelector('.header-actions .btn-primary')
          ?.textContent,
      ).toContain('Nuevo rol');
    });

    it('debería ocultar las acciones a usuarios no administradores', () => {
      authServiceMock.hasRole.mockReturnValue(false);

      iniciar();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(
        elemento.querySelector('.header-actions .btn-primary'),
      ).toBeNull();

      expect(
        elemento.querySelectorAll('.action-button--edit'),
      ).toHaveLength(0);
    });

    it('debería deshabilitar la edición de roles protegidos e inactivos', () => {
      iniciar();

      const elemento: HTMLElement = fixture.nativeElement;

      const botones = Array.from(
        elemento.querySelectorAll<HTMLButtonElement>(
          '.action-button--edit',
        ),
      );

      expect(botones).toHaveLength(3);

      expect(botones[0].disabled).toBe(true);
      expect(botones[1].disabled).toBe(false);
      expect(botones[2].disabled).toBe(true);
    });

    it('debería ocultar Nuevo rol en la vista de permisos', () => {
      iniciar();

      component.cambiarVista('permisos');

      fixture.detectChanges();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(
        elemento.querySelector('.header-actions .btn-primary'),
      ).toBeNull();
    });

    it('debería abrir el formulario al hacer clic en Nuevo rol', () => {
      iniciar();

      const elemento: HTMLElement = fixture.nativeElement;

      const boton = elemento.querySelector<HTMLButtonElement>(
        '.header-actions .btn-primary',
      );

      boton?.click();

      fixture.detectChanges();

      expect(component.modalAbierto()).toBe(true);
    });
  });
});