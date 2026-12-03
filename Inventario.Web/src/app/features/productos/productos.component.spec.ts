import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { ProductosComponent } from './productos.component';
import { AuthService } from '../../core/services/auth.service';
import { ProductoService } from '../../core/services/producto.service';
import { Permisos } from '../../core/constants/permisos.constants';
import { Producto } from '../../models/producto.model';

describe('ProductosComponent', () => {
  let component: ProductosComponent;
  let fixture: ComponentFixture<ProductosComponent>;

  const permisosMock = signal<readonly string[]>([]);

  const authServiceMock = {
    hasPermission: vi.fn((codigo: string): boolean =>
      permisosMock().includes(codigo)
    )
  };

  const productoServiceMock = {
  obtenerProductos: vi.fn(() => of<Producto[]>([])),
  obtenerProductoPorId: vi.fn(),
  activarProducto: vi.fn(),
  desactivarProducto: vi.fn()
};

  beforeEach(async () => {
    vi.clearAllMocks();

    permisosMock.set([
      Permisos.ProductosVer,
      Permisos.ProductosGestionar
    ]);

    await TestBed.configureTestingModule({
      imports: [ProductosComponent],
      providers: [
        {
          provide: AuthService,
          useValue: authServiceMock
        },
        {
          provide: ProductoService,
          useValue: productoServiceMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductosComponent);
    component = fixture.componentInstance;
  });

  it('debe crear el componente', () => {
    fixture.detectChanges();

    expect(component).toBeTruthy();
  });

  it('debe cargar los productos al inicializarse', () => {
    fixture.detectChanges();

    expect(
      productoServiceMock.obtenerProductos
    ).toHaveBeenCalledTimes(1);

    expect(component.cargando()).toBe(false);
    expect(component.error()).toBeNull();
  });

  it('debe mostrar el botón Nuevo producto cuando tiene permiso de gestión', () => {
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    const boton = elemento.querySelector<HTMLButtonElement>(
      '.header-actions .btn-primary'
    );

    expect(component.puedeGestionarProductos()).toBe(true);
    expect(boton).not.toBeNull();
    expect(boton?.textContent).toContain('Nuevo producto');
    expect(boton?.disabled).toBe(false);
  });

  it('debe ocultar el botón Nuevo producto para usuarios de solo consulta', () => {
    permisosMock.set([
      Permisos.ProductosVer
    ]);

    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    const boton = elemento.querySelector(
      '.header-actions .btn-primary'
    );

    expect(component.puedeGestionarProductos()).toBe(false);
    expect(boton).toBeNull();

    expect(
      productoServiceMock.obtenerProductos
    ).toHaveBeenCalledTimes(1);
  });

  it('debe permitir abrir el formulario cuando tiene permiso de gestión', () => {
    const dialogo = {
      open: false,
      showModal: vi.fn()
    } as unknown as HTMLDialogElement;

    component.abrirFormulario(dialogo);

    expect(dialogo.showModal).toHaveBeenCalledTimes(1);
    expect(component.formularioAbierto()).toBe(true);
  });

  it('debe impedir abrir el formulario sin permiso de gestión', () => {
    permisosMock.set([
      Permisos.ProductosVer
    ]);

    const dialogo = {
      open: false,
      showModal: vi.fn()
    } as unknown as HTMLDialogElement;

    component.abrirFormulario(dialogo);

    expect(dialogo.showModal).not.toHaveBeenCalled();
    expect(component.formularioAbierto()).toBe(false);
  });
  describe('Protección de cambios sin guardar', () => {
  const simularFormulario = (
    guardando: boolean,
    cambios: boolean
  ): void => {
    vi.spyOn(component, 'formularioProducto').mockReturnValue({
      guardando: () => guardando,
      tieneCambiosSinGuardar: () => cambios
    } as ReturnType<typeof component.formularioProducto>);
  };

  const crearDialogo = (): HTMLDialogElement => {
    return {
      open: true,
      close: vi.fn()
    } as unknown as HTMLDialogElement;
  };

  beforeEach(() => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('debe cerrar el formulario sin solicitar confirmacion cuando no hay cambios', () => {
    simularFormulario(false, false);

    const dialogo = crearDialogo();

    component.cerrarFormulario(dialogo);

    expect(window.confirm).not.toHaveBeenCalled();
    expect(dialogo.close).toHaveBeenCalledTimes(1);
  });

  it('debe conservar el formulario cuando el usuario cancela la confirmacion', () => {
    simularFormulario(false, true);

    vi.mocked(window.confirm).mockReturnValue(false);

    const dialogo = crearDialogo();

    component.cerrarFormulario(dialogo);

    expect(window.confirm).toHaveBeenCalledTimes(1);
    expect(dialogo.close).not.toHaveBeenCalled();
  });

  it('debe cerrar el formulario cuando el usuario confirma el descarte', () => {
    simularFormulario(false, true);

    const dialogo = crearDialogo();

    component.cerrarFormulario(dialogo);

    expect(window.confirm).toHaveBeenCalledTimes(1);
    expect(dialogo.close).toHaveBeenCalledTimes(1);
  });

  it('debe impedir el cierre mientras se guarda un producto', () => {
    simularFormulario(true, true);

    const dialogo = crearDialogo();

    component.cerrarFormulario(dialogo);

    expect(window.confirm).not.toHaveBeenCalled();
    expect(dialogo.close).not.toHaveBeenCalled();
  });

  it('debe solicitar confirmacion al intentar cerrar mediante Escape', () => {
    simularFormulario(false, true);

    vi.mocked(window.confirm).mockReturnValue(false);

    const dialogo = crearDialogo();

    const evento = new Event('cancel', {
      cancelable: true
    });

    component.alCancelarFormulario(evento, dialogo);

    expect(evento.defaultPrevented).toBe(true);
    expect(window.confirm).toHaveBeenCalledTimes(1);
    expect(dialogo.close).not.toHaveBeenCalled();
  });
});
  describe('Ventana de detalle del producto', () => {
    const producto = {
      id: 32
    } as Producto;

    const crearDialogo = (
      abierto: boolean = false
    ): HTMLDialogElement => {
      return {
        open: abierto,
        showModal: vi.fn(),
        close: vi.fn()
      } as unknown as HTMLDialogElement;
    };

    it('debe iniciar sin un producto seleccionado para el detalle', () => {
      expect(component.productoDetalleId()).toBeNull();
    });

    it('debe abrir la ventana de detalle y seleccionar el producto', () => {
      const dialogo = crearDialogo();

      component.abrirDetalle(producto, dialogo);

      expect(dialogo.showModal).toHaveBeenCalledTimes(1);
      expect(component.productoDetalleId()).toBe(32);
    });

    it('debe permitir consultar el detalle a usuarios de solo consulta', () => {
      permisosMock.set([
        Permisos.ProductosVer
      ]);

      const dialogo = crearDialogo();

      component.abrirDetalle(producto, dialogo);

      expect(component.puedeGestionarProductos()).toBe(false);
      expect(dialogo.showModal).toHaveBeenCalledTimes(1);
      expect(component.productoDetalleId()).toBe(32);
    });

    it('debe impedir abrir otra ventana cuando el detalle ya esta abierto', () => {
      component.productoDetalleId.set(15);

      const dialogo = crearDialogo(true);

      component.abrirDetalle(producto, dialogo);

      expect(dialogo.showModal).not.toHaveBeenCalled();
      expect(component.productoDetalleId()).toBe(15);
    });

    it('debe cerrar la ventana de detalle', () => {
      const dialogo = crearDialogo(true);

      component.cerrarDetalle(dialogo);

      expect(dialogo.close).toHaveBeenCalledTimes(1);
    });

    it('debe limpiar el producto seleccionado cuando se cierra la ventana', () => {
      component.productoDetalleId.set(32);

      const dialogo = crearDialogo(false);

      component.alCerrarDetalle(dialogo);

      expect(component.productoDetalleId()).toBeNull();
    });

    it('debe conservar el producto seleccionado si la ventana sigue abierta', () => {
      component.productoDetalleId.set(32);

      const dialogo = crearDialogo(true);

      component.alCerrarDetalle(dialogo);

      expect(component.productoDetalleId()).toBe(32);
    });
  });
  describe('Edición de productos', () => {
  const producto = {
    id: 32,
    nombre: 'Amoladora angular Makita',
    precio: 97000.50,
    stock: 10,
    activo: true
  } as Producto;

  const crearDialogo = (
    abierto: boolean = false
  ): HTMLDialogElement => {
    return {
      open: abierto,
      showModal: vi.fn(),
      close: vi.fn()
    } as unknown as HTMLDialogElement;
  };

  beforeEach(() => {
    productoServiceMock.obtenerProductoPorId.mockReset();

    productoServiceMock.obtenerProductoPorId.mockReturnValue(
      of(producto)
    );
  });

  it('debe iniciar sin un producto seleccionado para editar', () => {
    expect(component.productoEditar()).toBeNull();
    expect(component.cargandoEdicion()).toBe(false);
  });

  it('debe consultar el producto y abrir el formulario de edición', () => {
    const dialogo = crearDialogo();

    component.abrirEdicion(producto, dialogo);

    expect(
      productoServiceMock.obtenerProductoPorId
    ).toHaveBeenCalledWith(32);

    expect(component.productoEditar()).toEqual(producto);
    expect(component.formularioAbierto()).toBe(true);
    expect(dialogo.showModal).toHaveBeenCalledTimes(1);
    expect(component.cargandoEdicion()).toBe(false);
  });

  it('debe impedir editar productos sin permiso de gestión', () => {
    permisosMock.set([Permisos.ProductosVer]);

    const dialogo = crearDialogo();

    component.abrirEdicion(producto, dialogo);

    expect(
      productoServiceMock.obtenerProductoPorId
    ).not.toHaveBeenCalled();

    expect(dialogo.showModal).not.toHaveBeenCalled();
  });

  it('debe impedir editar productos inactivos', () => {
    const dialogo = crearDialogo();

    component.abrirEdicion(
      { ...producto, activo: false },
      dialogo
    );

    expect(
      productoServiceMock.obtenerProductoPorId
    ).not.toHaveBeenCalled();

    expect(dialogo.showModal).not.toHaveBeenCalled();
  });

  it('debe manejar errores al consultar el producto', () => {
    const dialogo = crearDialogo();

    productoServiceMock.obtenerProductoPorId.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 404,
        error: 'Producto no encontrado.'
      }))
    );

    component.abrirEdicion(producto, dialogo);

    expect(component.errorEdicion()).not.toBeNull();
    expect(component.cargandoEdicion()).toBe(false);
    expect(dialogo.showModal).not.toHaveBeenCalled();
  });

  it('debe mostrar una notificación después de actualizar', () => {
    const dialogo = crearDialogo(true);

    component.alActualizarProducto(32, dialogo);

    expect(component.tituloNotificacion()).toBe(
      'Producto actualizado correctamente'
    );

    expect(dialogo.close).toHaveBeenCalledTimes(1);
  });

  it('debe actualizar el listado después de editar', () => {
    const dialogo = crearDialogo(true);

    component.alActualizarProducto(32, dialogo);

    expect(
      productoServiceMock.obtenerProductos
    ).toHaveBeenCalledTimes(1);
  });

  it('debe limpiar el estado de edición al cerrar el formulario', () => {
  component.productoEditar.set(producto);
  component.formularioAbierto.set(true);

  component.alCerrarFormulario();

  expect(component.productoEditar()).toBeNull();
  expect(component.formularioAbierto()).toBe(false);
});
describe('Activación y desactivación de productos', () => {
  const producto = {
    id: 32,
    nombre: 'Amoladora angular Makita',
    activo: true
  } as Producto;

  beforeEach(() => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    productoServiceMock.activarProducto.mockReset();
    productoServiceMock.desactivarProducto.mockReset();

    productoServiceMock.activarProducto.mockReturnValue(
      of({
        mensaje: 'Producto activado correctamente.',
        productoId: 32,
        nombre: producto.nombre,
        activo: true
      })
    );

    productoServiceMock.desactivarProducto.mockReturnValue(
      of({
        mensaje: 'Producto desactivado correctamente.',
        productoId: 32,
        nombre: producto.nombre,
        activo: false
      })
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('debe iniciar sin un cambio de estado en progreso', () => {
    expect(component.cambiandoEstadoId()).toBeNull();
    expect(component.errorEstado()).toBeNull();
  });

  it('debe solicitar confirmación antes de cambiar el estado', () => {
    component.cambiarEstadoProducto(producto);

    expect(window.confirm).toHaveBeenCalledTimes(1);
  });

  it('debe cancelar la operación si el usuario no confirma', () => {
    vi.mocked(window.confirm).mockReturnValue(false);

    component.cambiarEstadoProducto(producto);

    expect(
      productoServiceMock.desactivarProducto
    ).not.toHaveBeenCalled();

    expect(
      productoServiceMock.activarProducto
    ).not.toHaveBeenCalled();
  });

  it('debe desactivar un producto activo', () => {
    component.cambiarEstadoProducto(producto);

    expect(
      productoServiceMock.desactivarProducto
    ).toHaveBeenCalledWith(32);

    expect(component.tituloNotificacion()).toBe(
      'Producto desactivado correctamente'
    );
  });

  it('debe activar un producto inactivo', () => {
    component.cambiarEstadoProducto({
      ...producto,
      activo: false
    });

    expect(
      productoServiceMock.activarProducto
    ).toHaveBeenCalledWith(32);

    expect(component.tituloNotificacion()).toBe(
      'Producto activado correctamente'
    );
  });

  it('debe impedir cambiar el estado sin permisos', () => {
    permisosMock.set([Permisos.ProductosVer]);

    component.cambiarEstadoProducto(producto);

    expect(window.confirm).not.toHaveBeenCalled();

    expect(
      productoServiceMock.desactivarProducto
    ).not.toHaveBeenCalled();
  });

  it('debe impedir solicitudes duplicadas', () => {
    component.cambiandoEstadoId.set(32);

    component.cambiarEstadoProducto(producto);

    expect(window.confirm).not.toHaveBeenCalled();

    expect(
      productoServiceMock.desactivarProducto
    ).not.toHaveBeenCalled();
  });

  it('debe actualizar el listado después del cambio de estado', () => {
    component.cambiarEstadoProducto(producto);

    expect(
      productoServiceMock.obtenerProductos
    ).toHaveBeenCalledTimes(1);
  });

  it('debe mostrar la notificación de éxito', () => {
    component.cambiarEstadoProducto(producto);

    expect(component.mensajeExito()).toBe(
      'Producto desactivado correctamente.'
    );
  });

  it('debe manejar errores del backend', () => {
    const mensaje = 'No se puede desactivar el producto.';

    productoServiceMock.desactivarProducto.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 409,
        error: mensaje
      }))
    );

    component.cambiarEstadoProducto(producto);

    expect(component.errorEstado()).toBe(mensaje);
    expect(component.cambiandoEstadoId()).toBeNull();
  });

  it('debe liberar el estado de procesamiento al finalizar', () => {
    component.cambiarEstadoProducto(producto);

    expect(component.cambiandoEstadoId()).toBeNull();
  });

  it('debe permitir cerrar el mensaje de error', () => {
    component.errorEstado.set('Error de prueba');

    component.cerrarErrorEstado();

    expect(component.errorEstado()).toBeNull();
  });
});
});
});