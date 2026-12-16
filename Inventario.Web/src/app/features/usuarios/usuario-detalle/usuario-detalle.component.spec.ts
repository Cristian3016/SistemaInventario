import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Usuario } from '../../../models/usuario.model';
import { UsuarioService } from '../../../core/services/usuario.service';
import { UsuarioDetalleComponent } from './usuario-detalle.component';

describe('UsuarioDetalleComponent', () => {
  let component: UsuarioDetalleComponent;
  let fixture: ComponentFixture<UsuarioDetalleComponent>;

  const usuarioMock: Usuario = {
    id: 4,
    nombre: 'Empleado',
    apellido: 'Prueba',
    nombreUsuario: 'empleado.prueba',
    email: 'empleado.prueba@example.com',
    activo: true,
    fechaCreacion: '2026-12-14T14:07:30Z',
    ultimoAcceso: '2026-12-14T17:30:00Z',
  };

  const usuarioServiceMock = {
    getUsuarioPorId: vi.fn(),
  };

  beforeEach(async () => {
    usuarioServiceMock.getUsuarioPorId.mockReset();

    usuarioServiceMock.getUsuarioPorId.mockReturnValue(
      of(usuarioMock),
    );

    await TestBed.configureTestingModule({
      imports: [UsuarioDetalleComponent],
      providers: [
        {
          provide: UsuarioService,
          useValue: usuarioServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UsuarioDetalleComponent);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('usuarioId', 4);
  });

  describe('inicialización', () => {
    it('debería crear el componente', () => {
      fixture.detectChanges();

      expect(component).toBeTruthy();
    });

    it('debería obtener el usuario al inicializar', () => {
      fixture.detectChanges();

      expect(usuarioServiceMock.getUsuarioPorId).toHaveBeenCalledTimes(1);
      expect(usuarioServiceMock.getUsuarioPorId).toHaveBeenCalledWith(4);
      expect(component.usuario()).toEqual(usuarioMock);
    });

    it('debería utilizar el ID recibido', () => {
      fixture.componentRef.setInput('usuarioId', 8);
      fixture.detectChanges();

      expect(usuarioServiceMock.getUsuarioPorId).toHaveBeenCalledWith(8);
    });

    it('debería calcular el nombre completo', () => {
      fixture.detectChanges();

      expect(component.nombreCompleto()).toBe('Empleado Prueba');
    });

    it('debería calcular las iniciales del usuario', () => {
      fixture.detectChanges();

      expect(component.iniciales()).toBe('EP');
    });

    it('debería convertir las iniciales a mayúsculas', () => {
      usuarioServiceMock.getUsuarioPorId.mockReturnValue(
        of({
          ...usuarioMock,
          nombre: 'empleado',
          apellido: 'prueba',
        }),
      );

      fixture.detectChanges();

      expect(component.iniciales()).toBe('EP');
    });

    it('debería devolver un nombre vacío sin datos cargados', () => {
      expect(component.nombreCompleto()).toBe('');
    });

    it('debería devolver iniciales vacías sin datos cargados', () => {
      expect(component.iniciales()).toBe('');
    });
  });

  describe('validación del ID', () => {
    it.each([0, -1, 1.5, NaN, Infinity])(
      'debería rechazar el ID inválido %s',
      (id) => {
        fixture.componentRef.setInput('usuarioId', id);
        fixture.detectChanges();

        expect(usuarioServiceMock.getUsuarioPorId).not.toHaveBeenCalled();
        expect(component.errorMessage()).toBe(
          'El ID del usuario no es válido.',
        );
        expect(component.isLoading()).toBe(false);
      },
    );
  });

  describe('estado de carga', () => {
    it('debería activar el indicador de carga', () => {
      const respuesta = new Subject<Usuario>();

      usuarioServiceMock.getUsuarioPorId.mockReturnValue(respuesta);

      fixture.detectChanges();

      expect(component.isLoading()).toBe(true);
      expect(component.usuario()).toBeNull();

      respuesta.next(usuarioMock);
      respuesta.complete();

      expect(component.isLoading()).toBe(false);
      expect(component.usuario()).toEqual(usuarioMock);
    });

    it('debería mostrar el indicador de carga en el modal', () => {
      const respuesta = new Subject<Usuario>();

      usuarioServiceMock.getUsuarioPorId.mockReturnValue(respuesta);

      fixture.detectChanges();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(elemento.querySelector('.loading-state')).not.toBeNull();
      expect(elemento.textContent).toContain(
        'Cargando información del usuario...',
      );

      respuesta.next(usuarioMock);
      respuesta.complete();
    });

    it('debería evitar solicitudes simultáneas', () => {
      const respuesta = new Subject<Usuario>();

      usuarioServiceMock.getUsuarioPorId.mockReturnValue(respuesta);

      fixture.detectChanges();

      component.cargarUsuario();
      component.cargarUsuario();

      expect(usuarioServiceMock.getUsuarioPorId).toHaveBeenCalledTimes(1);

      respuesta.next(usuarioMock);
      respuesta.complete();
    });

    it('debería permitir recargar el usuario', () => {
      fixture.detectChanges();

      const usuarioActualizado = {
        ...usuarioMock,
        nombre: 'Empleado Actualizado',
      };

      usuarioServiceMock.getUsuarioPorId.mockReturnValue(
        of(usuarioActualizado),
      );

      component.cargarUsuario();

      expect(usuarioServiceMock.getUsuarioPorId).toHaveBeenCalledTimes(2);
      expect(component.usuario()).toEqual(usuarioActualizado);
    });
  });

  describe('manejo de errores', () => {
    it.each([
      {
        status: 404,
        mensaje: 'Usuario no encontrado.',
      },
      {
        status: 403,
        mensaje: 'No tiene autorización para consultar este usuario.',
      },
      {
        status: 401,
        mensaje: 'Su sesión no es válida. Inicie sesión nuevamente.',
      },
      {
        status: 0,
        mensaje: 'No se pudo conectar con el servidor.',
      },
      {
        status: 500,
        mensaje: 'No se pudo cargar el usuario. Intente nuevamente.',
      },
    ])(
      'debería manejar correctamente el error HTTP $status',
      ({ status, mensaje }) => {
        usuarioServiceMock.getUsuarioPorId.mockReturnValue(
          throwError(
            () =>
              new HttpErrorResponse({
                status,
              }),
          ),
        );

        fixture.detectChanges();

        expect(component.errorMessage()).toBe(mensaje);
        expect(component.usuario()).toBeNull();
        expect(component.isLoading()).toBe(false);
      },
    );

    it('debería manejar errores inesperados', () => {
      usuarioServiceMock.getUsuarioPorId.mockReturnValue(
        throwError(() => new Error('Error inesperado')),
      );

      fixture.detectChanges();

      expect(component.errorMessage()).toBe(
        'No se pudo cargar el usuario. Intente nuevamente.',
      );
    });

    it('debería limpiar los errores después de reintentar', () => {
      usuarioServiceMock.getUsuarioPorId.mockReturnValue(
        throwError(() => new Error('Error inesperado')),
      );

      fixture.detectChanges();

      expect(component.errorMessage()).not.toBeNull();

      usuarioServiceMock.getUsuarioPorId.mockReturnValue(
        of(usuarioMock),
      );

      component.cargarUsuario();

      expect(component.errorMessage()).toBeNull();
      expect(component.usuario()).toEqual(usuarioMock);
    });

    it('debería mostrar el mensaje de error', () => {
      usuarioServiceMock.getUsuarioPorId.mockReturnValue(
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

    it('debería reintentar mediante el botón del modal', () => {
      usuarioServiceMock.getUsuarioPorId.mockReturnValue(
        throwError(() => new Error('Error inesperado')),
      );

      fixture.detectChanges();

      usuarioServiceMock.getUsuarioPorId.mockReturnValue(
        of(usuarioMock),
      );

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector('.error-state button');

      boton.click();

      expect(usuarioServiceMock.getUsuarioPorId).toHaveBeenCalledTimes(2);
      expect(component.usuario()).toEqual(usuarioMock);
      expect(component.errorMessage()).toBeNull();
    });
  });

  describe('formato de fechas', () => {
    it('debería mostrar la hora argentina en formato de 24 horas', () => {
      expect(
        component.formatearFecha('2026-12-14T17:30:00Z'),
      ).toContain('14:30');
    });

    it('debería interpretar como UTC una fecha sin zona horaria', () => {
      expect(
        component.formatearFecha('2026-12-14T17:30:00'),
      ).toContain('14:30');
    });

    it('debería formatear una fecha con desplazamiento horario', () => {
      expect(
        component.formatearFecha('2026-12-14T14:30:00-03:00'),
      ).toContain('14:30');
    });

    it('debería manejar fechas nulas', () => {
      expect(component.formatearFecha(null)).toBe('Sin registro');
    });

    it('debería manejar fechas vacías', () => {
      expect(component.formatearFecha('')).toBe('Sin registro');
    });

    it('debería manejar fechas inválidas', () => {
      expect(component.formatearFecha('fecha inválida')).toBe(
        'Sin registro',
      );
    });
  });

  describe('información del usuario', () => {
    it('debería mostrar el título del modal', () => {
      fixture.detectChanges();

      const titulo: HTMLElement =
        fixture.nativeElement.querySelector('h2');

      expect(titulo.textContent).toContain('Detalle del usuario');
    });

    it('debería mostrar el nombre completo', () => {
      fixture.detectChanges();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(elemento.textContent).toContain('Empleado Prueba');
    });

    it('debería mostrar el nombre de usuario', () => {
      fixture.detectChanges();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(elemento.textContent).toContain('empleado.prueba');
    });

    it('debería mostrar el correo electrónico', () => {
      fixture.detectChanges();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(elemento.textContent).toContain(
        'empleado.prueba@example.com',
      );
    });

    it('debería mostrar el ID del usuario', () => {
      fixture.detectChanges();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(elemento.textContent).toContain('#4');
    });

    it('debería mostrar el estado activo', () => {
      fixture.detectChanges();

      const estado: HTMLElement =
        fixture.nativeElement.querySelector('.status-badge');

      expect(estado.textContent).toContain('Activo');
      expect(estado.classList.contains('status-badge--active')).toBe(true);
    });

    it('debería mostrar el estado inactivo', () => {
      usuarioServiceMock.getUsuarioPorId.mockReturnValue(
        of({
          ...usuarioMock,
          activo: false,
        }),
      );

      fixture.detectChanges();

      const estado: HTMLElement =
        fixture.nativeElement.querySelector('.status-badge');

      expect(estado.textContent).toContain('Inactivo');
      expect(estado.classList.contains('status-badge--inactive')).toBe(true);
    });

    it('debería mostrar Sin registro cuando no existe último acceso', () => {
      usuarioServiceMock.getUsuarioPorId.mockReturnValue(
        of({
          ...usuarioMock,
          ultimoAcceso: null,
        }),
      );

      fixture.detectChanges();

      const elemento: HTMLElement = fixture.nativeElement;

      expect(elemento.textContent).toContain('Sin registro');
    });

    it('no debería mostrar campos editables', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelectorAll('input, select, textarea')
          .length,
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
        fixture.nativeElement.querySelector('.modal-footer button');

      boton.click();

      expect(boton.textContent).toContain('Cerrar');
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

    it('debería permitir cerrar mientras se cargan los datos', () => {
      const respuesta = new Subject<Usuario>();

      usuarioServiceMock.getUsuarioPorId.mockReturnValue(respuesta);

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

    it('debería asociar el diálogo con su título', () => {
      fixture.detectChanges();

      const dialogo: HTMLElement =
        fixture.nativeElement.querySelector('[role="dialog"]');

      expect(dialogo.getAttribute('aria-labelledby')).toBe(
        'usuario-detalle-titulo',
      );
    });

    it('debería mantener únicamente el botón Cerrar en el pie del modal', () => {
      fixture.detectChanges();

      const botones: NodeListOf<HTMLButtonElement> =
        fixture.nativeElement.querySelectorAll('.modal-footer button');

      expect(botones.length).toBe(1);
      expect(botones[0].textContent).toContain('Cerrar');
    });

    it('no debería mostrar un botón X en el encabezado', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelectorAll('.modal-header button')
          .length,
      ).toBe(0);
    });
  });
});