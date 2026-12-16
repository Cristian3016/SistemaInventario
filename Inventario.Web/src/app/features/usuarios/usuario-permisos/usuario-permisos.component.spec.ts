import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  Usuario,
  UsuarioPermiso,
  UsuarioPermisosResponse,
} from '../../../models/usuario.model';
import { UsuarioService } from '../../../core/services/usuario.service';
import { UsuarioPermisosComponent } from './usuario-permisos.component';

describe('UsuarioPermisosComponent', () => {
  let component: UsuarioPermisosComponent;
  let fixture: ComponentFixture<UsuarioPermisosComponent>;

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

  const permisosMock: UsuarioPermiso[] = [
    {
      id: 1,
      nombre: 'Consultar productos',
      codigo: 'PRODUCTOS_VER',
      descripcion: 'Permite consultar los productos del sistema.',
    },
    {
      id: 3,
      nombre: 'Gestionar categorías',
      codigo: 'CATEGORIAS_GESTIONAR',
      descripcion: 'Permite gestionar categorías y subcategorías.',
    },
    {
      id: 19,
      nombre: 'Consultar ventas',
      codigo: 'VENTAS_VER',
      descripcion: 'Permite consultar ventas sin modificarlas.',
    },
  ];

  const respuestaMock: UsuarioPermisosResponse = {
    id: 4,
    nombre: 'Empleado',
    apellido: 'Prueba',
    nombreUsuario: 'empleado.prueba',
    activo: true,
    cantidadPermisos: 3,
    permisos: permisosMock,
  };

  const usuarioServiceMock = {
    getPermisosDelUsuario: vi.fn(),
  };

  beforeEach(async () => {
    usuarioServiceMock.getPermisosDelUsuario.mockReset();

    usuarioServiceMock.getPermisosDelUsuario.mockReturnValue(
      of(respuestaMock),
    );

    await TestBed.configureTestingModule({
      imports: [UsuarioPermisosComponent],
      providers: [
        {
          provide: UsuarioService,
          useValue: usuarioServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UsuarioPermisosComponent);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('usuario', usuarioMock);
  });

  describe('inicialización', () => {
    it('debería crear el componente', () => {
      fixture.detectChanges();

      expect(component).toBeTruthy();
    });

    it('debería cargar los permisos al inicializar', () => {
      fixture.detectChanges();

      expect(
        usuarioServiceMock.getPermisosDelUsuario,
      ).toHaveBeenCalledTimes(1);

      expect(
        usuarioServiceMock.getPermisosDelUsuario,
      ).toHaveBeenCalledWith(4);

      expect(component.respuesta()).toEqual(respuestaMock);
    });

    it('debería utilizar el ID del usuario recibido', () => {
      fixture.componentRef.setInput('usuario', {
        ...usuarioMock,
        id: 10,
      });

      fixture.detectChanges();

      expect(
        usuarioServiceMock.getPermisosDelUsuario,
      ).toHaveBeenCalledWith(10);
    });

    it('debería iniciar sin errores', () => {
      fixture.detectChanges();

      expect(component.errorMessage()).toBeNull();
    });

    it('debería iniciar con la búsqueda vacía', () => {
      fixture.detectChanges();

      expect(component.busqueda()).toBe('');
    });

    it('debería obtener los permisos efectivos', () => {
      fixture.detectChanges();

      expect(component.permisos()).toEqual(permisosMock);
    });

    it('debería calcular la cantidad de permisos efectivos', () => {
      fixture.detectChanges();

      expect(component.cantidadPermisos()).toBe(3);
    });

    it('debería mostrar todos los permisos inicialmente', () => {
      fixture.detectChanges();

      expect(component.permisosFiltrados()).toEqual(permisosMock);
    });
  });

  describe('estado del usuario', () => {
    it('debería identificar correctamente un usuario activo', () => {
      fixture.detectChanges();

      expect(component.usuarioActivo()).toBe(true);
    });

    it('debería identificar correctamente un usuario inactivo', () => {
      usuarioServiceMock.getPermisosDelUsuario.mockReturnValue(
        of({
          ...respuestaMock,
          activo: false,
          cantidadPermisos: 0,
          permisos: [],
        }),
      );

      fixture.detectChanges();

      expect(component.usuarioActivo()).toBe(false);
      expect(component.cantidadPermisos()).toBe(0);
    });

    it('debería utilizar el estado recibido antes de completar la consulta', () => {
      fixture.componentRef.setInput('usuario', {
        ...usuarioMock,
        activo: false,
      });

      const respuesta = new Subject<UsuarioPermisosResponse>();

      usuarioServiceMock.getPermisosDelUsuario.mockReturnValue(respuesta);

      fixture.detectChanges();

      expect(component.usuarioActivo()).toBe(false);

      respuesta.next({
        ...respuestaMock,
        activo: false,
        cantidadPermisos: 0,
        permisos: [],
      });

      respuesta.complete();
    });

    it('debería utilizar el estado actualizado por el servidor', () => {
      usuarioServiceMock.getPermisosDelUsuario.mockReturnValue(
        of({
          ...respuestaMock,
          activo: false,
          cantidadPermisos: 0,
          permisos: [],
        }),
      );

      fixture.detectChanges();

      expect(component.usuario().activo).toBe(true);
      expect(component.usuarioActivo()).toBe(false);
    });
  });

  describe('búsqueda de permisos', () => {
    it('debería buscar por nombre', () => {
      fixture.detectChanges();

      component.busqueda.set('Consultar productos');

      expect(component.permisosFiltrados()).toEqual([permisosMock[0]]);
    });

    it('debería buscar por código', () => {
      fixture.detectChanges();

      component.busqueda.set('VENTAS_VER');

      expect(component.permisosFiltrados()).toEqual([permisosMock[2]]);
    });

    it('debería buscar por descripción', () => {
      fixture.detectChanges();

      component.busqueda.set('sin modificarlas');

      expect(component.permisosFiltrados()).toEqual([permisosMock[2]]);
    });

    it('debería ignorar mayúsculas y minúsculas', () => {
      fixture.detectChanges();

      component.busqueda.set('PRODUCTOS');

      expect(component.permisosFiltrados()).toEqual([permisosMock[0]]);
    });

    it('debería ignorar espacios alrededor de la búsqueda', () => {
      fixture.detectChanges();

      component.busqueda.set('  productos  ');

      expect(component.permisosFiltrados()).toEqual([permisosMock[0]]);
    });

    it('debería ignorar diferencias de acentuación', () => {
      fixture.detectChanges();

      component.busqueda.set('categorias');

      expect(component.permisosFiltrados()).toEqual([permisosMock[1]]);
    });

    it('debería aceptar búsquedas con acentos', () => {
      fixture.detectChanges();

      component.busqueda.set('CATEGORÍAS');

      expect(component.permisosFiltrados()).toEqual([permisosMock[1]]);
    });

    it('debería devolver múltiples coincidencias', () => {
      fixture.detectChanges();

      component.busqueda.set('consultar');

      expect(component.permisosFiltrados()).toEqual([
        permisosMock[0],
        permisosMock[2],
      ]);
    });

    it('debería devolver una lista vacía sin coincidencias', () => {
      fixture.detectChanges();

      component.busqueda.set('permiso inexistente');

      expect(component.permisosFiltrados()).toEqual([]);
    });

    it('debería mostrar todos los permisos con una búsqueda vacía', () => {
      fixture.detectChanges();

      component.busqueda.set('   ');

      expect(component.permisosFiltrados()).toEqual(permisosMock);
    });

    it('no debería modificar la cantidad total al aplicar búsquedas', () => {
      fixture.detectChanges();

      component.busqueda.set('productos');

      expect(component.permisosFiltrados().length).toBe(1);
      expect(component.cantidadPermisos()).toBe(3);
    });

    it('debería limpiar la búsqueda', () => {
      fixture.detectChanges();

      component.busqueda.set('productos');
      component.limpiarBusqueda();

      expect(component.busqueda()).toBe('');
      expect(component.permisosFiltrados()).toEqual(permisosMock);
    });

    it('debería filtrar mediante el campo de búsqueda', () => {
      fixture.detectChanges();

      const input: HTMLInputElement =
        fixture.nativeElement.querySelector('#buscarPermisoUsuario');

      input.value = 'VENTAS_VER';

      input.dispatchEvent(
        new Event('input', {
          bubbles: true,
        }),
      );

      fixture.detectChanges();

      expect(component.busqueda()).toBe('VENTAS_VER');
      expect(component.permisosFiltrados()).toEqual([permisosMock[2]]);
    });
  });

  describe('estado de carga', () => {
    it('debería mostrar el estado de carga durante la consulta', () => {
      const respuesta = new Subject<UsuarioPermisosResponse>();

      usuarioServiceMock.getPermisosDelUsuario.mockReturnValue(respuesta);

      fixture.detectChanges();

      expect(component.isLoading()).toBe(true);
      expect(component.respuesta()).toBeNull();

      respuesta.next(respuestaMock);
      respuesta.complete();

      expect(component.isLoading()).toBe(false);
      expect(component.respuesta()).toEqual(respuestaMock);
    });

    it('debería impedir solicitudes simultáneas', () => {
      const respuesta = new Subject<UsuarioPermisosResponse>();

      usuarioServiceMock.getPermisosDelUsuario.mockReturnValue(respuesta);

      fixture.detectChanges();

      component.cargarPermisos();
      component.cargarPermisos();

      expect(
        usuarioServiceMock.getPermisosDelUsuario,
      ).toHaveBeenCalledTimes(1);

      respuesta.next(respuestaMock);
      respuesta.complete();
    });

    it('debería actualizar los permisos correctamente', () => {
      fixture.detectChanges();

      const respuestaActualizada: UsuarioPermisosResponse = {
        ...respuestaMock,
        cantidadPermisos: 1,
        permisos: [permisosMock[0]],
      };

      usuarioServiceMock.getPermisosDelUsuario.mockReturnValue(
        of(respuestaActualizada),
      );

      component.cargarPermisos();

      expect(
        usuarioServiceMock.getPermisosDelUsuario,
      ).toHaveBeenCalledTimes(2);

      expect(component.cantidadPermisos()).toBe(1);
      expect(component.permisos()).toEqual([permisosMock[0]]);
    });

    it('debería mostrar el indicador visual de carga', () => {
      const respuesta = new Subject<UsuarioPermisosResponse>();

      usuarioServiceMock.getPermisosDelUsuario.mockReturnValue(respuesta);

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.loading-state'),
      ).not.toBeNull();

      respuesta.next(respuestaMock);
      respuesta.complete();
    });

    it('debería deshabilitar Actualizar durante la carga', () => {
      const respuesta = new Subject<UsuarioPermisosResponse>();

      usuarioServiceMock.getPermisosDelUsuario.mockReturnValue(respuesta);

      fixture.detectChanges();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector('.modal-footer button');

      expect(boton.disabled).toBe(true);

      respuesta.next(respuestaMock);
      respuesta.complete();
    });
  });

  describe('manejo de errores', () => {
    it.each([
      {
        status: 401,
        mensaje: 'Su sesión no es válida. Inicie sesión nuevamente.',
      },
      {
        status: 403,
        mensaje: 'No tiene autorización para consultar estos permisos.',
      },
      {
        status: 404,
        mensaje: 'Usuario no encontrado.',
      },
      {
        status: 0,
        mensaje: 'No se pudo conectar con el servidor.',
      },
      {
        status: 500,
        mensaje:
          'No se pudieron cargar los permisos del usuario. Intente nuevamente.',
      },
    ])(
      'debería manejar el error HTTP $status',
      ({ status, mensaje }) => {
        usuarioServiceMock.getPermisosDelUsuario.mockReturnValue(
          throwError(
            () =>
              new HttpErrorResponse({
                status,
              }),
          ),
        );

        fixture.detectChanges();

        expect(component.errorMessage()).toBe(mensaje);
        expect(component.isLoading()).toBe(false);
        expect(component.permisos()).toEqual([]);
      },
    );

    it('debería manejar errores inesperados', () => {
      usuarioServiceMock.getPermisosDelUsuario.mockReturnValue(
        throwError(() => new Error('Error inesperado')),
      );

      fixture.detectChanges();

      expect(component.errorMessage()).toBe(
        'No se pudieron cargar los permisos del usuario. Intente nuevamente.',
      );
    });

    it('debería limpiar el error al reintentar correctamente', () => {
      usuarioServiceMock.getPermisosDelUsuario.mockReturnValue(
        throwError(() => new Error('Error inesperado')),
      );

      fixture.detectChanges();

      usuarioServiceMock.getPermisosDelUsuario.mockReturnValue(
        of(respuestaMock),
      );

      component.cargarPermisos();

      expect(component.errorMessage()).toBeNull();
      expect(component.permisos()).toEqual(permisosMock);
    });

    it('debería mostrar el mensaje de error en el modal', () => {
      usuarioServiceMock.getPermisosDelUsuario.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status: 404,
            }),
        ),
      );

      fixture.detectChanges();

      const alerta: HTMLElement =
        fixture.nativeElement.querySelector('.error-state');

      expect(alerta).not.toBeNull();
      expect(alerta.textContent).toContain('Usuario no encontrado.');
    });

    it('debería reintentar desde el botón correspondiente', () => {
      usuarioServiceMock.getPermisosDelUsuario.mockReturnValue(
        throwError(() => new Error('Error inesperado')),
      );

      fixture.detectChanges();

      usuarioServiceMock.getPermisosDelUsuario.mockReturnValue(
        of(respuestaMock),
      );

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector('.error-state button');

      boton.click();

      expect(
        usuarioServiceMock.getPermisosDelUsuario,
      ).toHaveBeenCalledTimes(2);

      expect(component.errorMessage()).toBeNull();
    });
  });

  describe('interfaz', () => {
    it('debería mostrar el título del modal', () => {
      fixture.detectChanges();

      const titulo: HTMLElement =
        fixture.nativeElement.querySelector('h2');

      expect(titulo.textContent).toContain('Permisos del usuario');
    });

    it('debería mostrar los datos del usuario', () => {
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain(
        'Empleado Prueba',
      );

      expect(fixture.nativeElement.textContent).toContain(
        'empleado.prueba',
      );
    });

    it('debería mostrar todos los permisos efectivos', () => {
      fixture.detectChanges();

      const tarjetas =
        fixture.nativeElement.querySelectorAll('.permission-card');

      expect(tarjetas.length).toBe(3);
    });

    it('debería mostrar el nombre de los permisos', () => {
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain(
        'Consultar productos',
      );
    });

    it('debería mostrar el código de los permisos', () => {
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain(
        'PRODUCTOS_VER',
      );
    });

    it('debería mostrar la descripción de los permisos', () => {
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain(
        'Permite consultar los productos del sistema.',
      );
    });

    it('debería mostrar la cantidad total de permisos', () => {
      fixture.detectChanges();

      const resumen: HTMLElement =
        fixture.nativeElement.querySelector(
          '.permission-summary-information strong',
        );

      expect(resumen.textContent?.trim()).toBe('3');
    });

    it('debería actualizar la cantidad de tarjetas al buscar', () => {
      fixture.detectChanges();

      component.busqueda.set('productos');
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelectorAll('.permission-card').length,
      ).toBe(1);
    });

    it('debería mostrar un mensaje cuando no hay coincidencias', () => {
      fixture.detectChanges();

      component.busqueda.set('inexistente');
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain(
        'No se encontraron permisos',
      );
    });

    it('debería mostrar un mensaje cuando el usuario no tiene permisos', () => {
      usuarioServiceMock.getPermisosDelUsuario.mockReturnValue(
        of({
          ...respuestaMock,
          cantidadPermisos: 0,
          permisos: [],
        }),
      );

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain(
        'Sin permisos efectivos',
      );
    });

    it('debería mostrar la advertencia para usuarios inactivos', () => {
      usuarioServiceMock.getPermisosDelUsuario.mockReturnValue(
        of({
          ...respuestaMock,
          activo: false,
          cantidadPermisos: 0,
          permisos: [],
        }),
      );

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent).toContain(
        'Los usuarios inactivos no tienen permisos efectivos',
      );
    });

    it('no debería mostrar acciones para modificar permisos', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelectorAll(
          '.permission-card button',
        ).length,
      ).toBe(0);
    });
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

    it('debería permitir cerrar mientras se consultan los permisos', () => {
      const respuesta = new Subject<UsuarioPermisosResponse>();

      usuarioServiceMock.getPermisosDelUsuario.mockReturnValue(respuesta);

      fixture.detectChanges();

      const cerrar = vi.fn();

      component.cerrado.subscribe(cerrar);
      component.cerrar();

      expect(component.isLoading()).toBe(true);
      expect(cerrar).toHaveBeenCalledTimes(1);

      respuesta.complete();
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

    it('debería asociar correctamente el título al diálogo', () => {
      fixture.detectChanges();

      const dialogo: HTMLElement =
        fixture.nativeElement.querySelector('[role="dialog"]');

      expect(dialogo.getAttribute('aria-labelledby')).toBe(
        'usuario-permisos-titulo',
      );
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