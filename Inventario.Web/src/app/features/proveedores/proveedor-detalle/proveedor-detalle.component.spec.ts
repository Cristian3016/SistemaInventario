import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError, Subject } from 'rxjs';
import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi
} from 'vitest';

import { ProveedorDetalleComponent } from './proveedor-detalle.component';
import { ProveedorService } from '../../../core/services/proveedor.service';
import { ProductoService } from '../../../core/services/producto.service';
import {
  Proveedor,
  ProductoProveedor
} from '../../../models/proveedor.model';
import { Producto } from '../../../models/producto.model';

describe('ProveedorDetalleComponent', () => {
  let component: ProveedorDetalleComponent;
  let fixture: ComponentFixture<ProveedorDetalleComponent>;

  const proveedor: Proveedor = {
    id: 1,
    razonSocial: 'Distribuidora Industrial SRL',
    nombreFantasia: 'Industrial',
    cuit: '30712345671',
    email: 'ventas@example.com',
    telefono: '3511234567',
    direccion: 'Córdoba',
    contacto: 'Juan Pérez',
    activo: true,
    fechaCreacion: '2026-12-03T00:00:00Z'
  };

  const productoAsociado: ProductoProveedor = {
    id: 32,
    nombre: 'Amoladora angular Makita',
    descripcion: 'Producto de prueba',
    codigoSku: 'AMA-001',
    precio: 85000,
    stock: 10,
    stockMinimo: 2,
    activo: true
  };

  const productoInactivo: ProductoProveedor = {
    ...productoAsociado,
    id: 33,
    nombre: 'Martillo Stanley',
    codigoSku: 'MAR-001',
    activo: false
  };

  const productoDisponible = {
    ...productoAsociado,
    id: 34,
    nombre: 'Taladro eléctrico Bosch',
    codigoSku: 'TAL-001'
  } as Producto;

  const otroProductoDisponible = {
    ...productoAsociado,
    id: 35,
    nombre: 'Destornillador Phillips',
    codigoSku: 'DES-001'
  } as Producto;

  const proveedorServiceMock = {
    obtenerProductosPorProveedor: vi.fn(),
    vincularProductoProveedor: vi.fn(),
    desvincularProductoProveedor: vi.fn()
  };

  const productoServiceMock = {
    obtenerProductos: vi.fn()
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    proveedorServiceMock.obtenerProductosPorProveedor
      .mockReturnValue(
        of([productoAsociado, productoInactivo])
      );

    productoServiceMock.obtenerProductos.mockReturnValue(
      of([
        productoAsociado,
        productoInactivo,
        productoDisponible,
        otroProductoDisponible
      ])
    );

    proveedorServiceMock.vincularProductoProveedor
      .mockReturnValue(
        of({
          mensaje: 'Producto vinculado correctamente.',
          id: 1,
          productoId: 34,
          proveedorId: 1
        })
      );

    proveedorServiceMock.desvincularProductoProveedor
      .mockReturnValue(
        of({
          mensaje: 'Producto desvinculado correctamente.',
          productoId: 32,
          proveedorId: 1
        })
      );

    await TestBed.configureTestingModule({
      imports: [ProveedorDetalleComponent],
      providers: [
        {
          provide: ProveedorService,
          useValue: proveedorServiceMock
        },
        {
          provide: ProductoService,
          useValue: productoServiceMock
        }
      ]
    })
      .overrideComponent(ProveedorDetalleComponent, {
        set: {
          template: ''
        }
      })
      .compileComponents();

    fixture = TestBed.createComponent(
      ProveedorDetalleComponent
    );

    component = fixture.componentInstance;

    fixture.componentRef.setInput('proveedor', proveedor);

    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('debería crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debería recibir el proveedor seleccionado', () => {
    expect(component.proveedor()).toEqual(proveedor);
  });

  it('debería cargar los productos asociados al iniciar', () => {
    expect(
      proveedorServiceMock.obtenerProductosPorProveedor
    ).toHaveBeenCalledWith(1);

    expect(
      proveedorServiceMock.obtenerProductosPorProveedor
    ).toHaveBeenCalledTimes(1);

    expect(component.productos()).toEqual([
      productoAsociado,
      productoInactivo
    ]);
  });

  it('debería calcular el total de productos asociados', () => {
    expect(component.totalProductos()).toBe(2);
  });

  it('debería calcular los productos activos', () => {
    expect(component.totalProductosActivos()).toBe(1);
  });

  it('debería calcular los productos inactivos', () => {
    expect(component.totalProductosInactivos()).toBe(1);
  });

  it('debería permitir un proveedor sin productos asociados', () => {
    proveedorServiceMock.obtenerProductosPorProveedor
      .mockReturnValue(of([]));

    component.cargarProductos();

    expect(component.totalProductos()).toBe(0);
    expect(component.totalProductosActivos()).toBe(0);
    expect(component.totalProductosInactivos()).toBe(0);
  });

  it('debería actualizar los productos asociados', () => {
    component.cargarProductos();

    expect(
      proveedorServiceMock.obtenerProductosPorProveedor
    ).toHaveBeenCalledTimes(2);
  });

  it('debería manejar errores al cargar productos asociados', () => {
    proveedorServiceMock.obtenerProductosPorProveedor
      .mockReturnValue(
        throwError(() => new HttpErrorResponse({
          status: 500
        }))
      );

    component.cargarProductos();

    expect(component.error()).toBe(
      'Ocurrió un error inesperado. Intente nuevamente.'
    );

    expect(component.cargando()).toBe(false);
  });

  it('debería impedir consultas simultáneas', () => {
    const solicitud = new Subject<ProductoProveedor[]>();

    proveedorServiceMock.obtenerProductosPorProveedor
      .mockReturnValue(solicitud.asObservable());

    component.cargarProductos();
    component.cargarProductos();

    expect(
      proveedorServiceMock.obtenerProductosPorProveedor
    ).toHaveBeenCalledTimes(2);

    expect(component.cargando()).toBe(true);

    solicitud.next([productoAsociado]);
    solicitud.complete();

    expect(component.cargando()).toBe(false);
  });

  it('debería iniciar con el selector cerrado', () => {
    expect(component.selectorAbierto()).toBe(false);
  });

  it('debería abrir el selector de productos', () => {
    component.abrirSelector();

    expect(component.selectorAbierto()).toBe(true);
  });

  it('debería solicitar únicamente productos activos', () => {
    component.abrirSelector();

    expect(
      productoServiceMock.obtenerProductos
    ).toHaveBeenCalledWith(true);
  });

  it('debería excluir productos previamente vinculados', () => {
    component.abrirSelector();

    expect(
      component.productosDisponiblesFiltrados()
        .some(p => p.id === productoAsociado.id)
    ).toBe(false);
  });

  it('debería excluir productos inactivos', () => {
    component.abrirSelector();

    expect(
      component.productosDisponiblesFiltrados()
        .every(p => p.activo)
    ).toBe(true);
  });

  it('debería mostrar solamente productos disponibles', () => {
    component.abrirSelector();

    expect(
      component.productosDisponiblesFiltrados().length
    ).toBe(2);
  });

  it('debería ordenar los productos disponibles por nombre', () => {
    component.abrirSelector();

    expect(
      component.productosDisponiblesFiltrados()[0].id
    ).toBe(35);
  });

  it('debería buscar productos por nombre', () => {
    component.abrirSelector();
    component.cambiarBusquedaProducto('Taladro');

    expect(
      component.productosDisponiblesFiltrados()
    ).toEqual([productoDisponible]);
  });

  it('debería buscar productos por código SKU', () => {
    component.abrirSelector();
    component.cambiarBusquedaProducto('TAL-001');

    expect(
      component.productosDisponiblesFiltrados()
    ).toEqual([productoDisponible]);
  });

  it('debería buscar sin distinguir acentos y mayúsculas', () => {
    component.abrirSelector();
    component.cambiarBusquedaProducto('ELECTRICO');

    expect(
      component.productosDisponiblesFiltrados()
    ).toEqual([productoDisponible]);
  });

  it('debería limpiar la selección al cambiar la búsqueda', () => {
    component.abrirSelector();
    component.seleccionarProducto(34);

    component.cambiarBusquedaProducto('Taladro');

    expect(component.productoSeleccionadoId()).toBeNull();
  });

  it('debería seleccionar un producto disponible', () => {
    component.abrirSelector();
    component.seleccionarProducto(34);

    expect(component.productoSeleccionadoId()).toBe(34);
  });

  it('debería cerrar y limpiar el selector', () => {
    component.abrirSelector();
    component.cambiarBusquedaProducto('Taladro');
    component.seleccionarProducto(34);

    component.cerrarSelector();

    expect(component.selectorAbierto()).toBe(false);
    expect(component.busquedaProducto()).toBe('');
    expect(component.productoSeleccionadoId()).toBeNull();
    expect(component.productosDisponibles()).toEqual([]);
  });

  it('debería impedir abrir el selector para un proveedor inactivo', () => {
    fixture.componentRef.setInput('proveedor', {
      ...proveedor,
      activo: false
    });

    fixture.detectChanges();

    component.abrirSelector();

    expect(component.selectorAbierto()).toBe(false);

    expect(
      productoServiceMock.obtenerProductos
    ).not.toHaveBeenCalled();
  });

  it('debería impedir abrir el selector si existe un error de carga', () => {
    component.error.set('Error de prueba');

    component.abrirSelector();

    expect(component.selectorAbierto()).toBe(false);
  });

  it('debería manejar errores de permisos al consultar productos', () => {
    productoServiceMock.obtenerProductos.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 403
      }))
    );

    component.abrirSelector();

    expect(component.errorDisponibles()).toBe(
      'No tiene permisos para realizar esta operación.'
    );

    expect(component.cargandoDisponibles()).toBe(false);
  });

  it('debería impedir vincular sin seleccionar un producto', () => {
    component.abrirSelector();
    component.vincularProducto();

    expect(component.errorDisponibles()).toBe(
      'Debe seleccionar un producto.'
    );

    expect(
      proveedorServiceMock.vincularProductoProveedor
    ).not.toHaveBeenCalled();
  });

  it('debería impedir vincular un producto no disponible', () => {
    component.abrirSelector();
    component.seleccionarProducto(999);

    component.vincularProducto();

    expect(component.errorDisponibles()).toBe(
      'El producto seleccionado no está disponible.'
    );

    expect(
      proveedorServiceMock.vincularProductoProveedor
    ).not.toHaveBeenCalled();
  });

  it('debería impedir vincular con el selector cerrado', () => {
    component.seleccionarProducto(34);
    component.vincularProducto();

    expect(
      proveedorServiceMock.vincularProductoProveedor
    ).not.toHaveBeenCalled();
  });

  it('debería vincular un producto correctamente', () => {
    component.abrirSelector();
    component.seleccionarProducto(34);

    component.vincularProducto();

    expect(
      proveedorServiceMock.vincularProductoProveedor
    ).toHaveBeenCalledWith({
      productoId: 34,
      proveedorId: 1
    });

    expect(component.selectorAbierto()).toBe(false);

    expect(component.mensajeExito()).toBe(
      'Producto vinculado correctamente.'
    );

    expect(component.vinculando()).toBe(false);
  });

  it('debería actualizar el listado después de vincular', () => {
    component.abrirSelector();
    component.seleccionarProducto(34);

    proveedorServiceMock.obtenerProductosPorProveedor
      .mockReturnValue(
        of([
          productoAsociado,
          productoInactivo,
          productoDisponible
        ])
      );

    component.vincularProducto();

    expect(component.totalProductos()).toBe(3);

    expect(
      proveedorServiceMock.obtenerProductosPorProveedor
    ).toHaveBeenCalledTimes(2);
  });

  it('debería manejar conflictos durante la vinculación', () => {
    component.abrirSelector();
    component.seleccionarProducto(34);

    proveedorServiceMock.vincularProductoProveedor
      .mockReturnValue(
        throwError(() => new HttpErrorResponse({
          status: 409,
          error: 'El producto ya está vinculado.'
        }))
      );

    component.vincularProducto();

    expect(component.errorDisponibles()).toBe(
      'El producto ya está vinculado.'
    );

    expect(component.selectorAbierto()).toBe(true);
    expect(component.vinculando()).toBe(false);
  });

  it('debería impedir vinculaciones simultáneas', () => {
    const solicitud = new Subject<{
      mensaje: string;
      id: number;
      productoId: number;
      proveedorId: number;
    }>();

    proveedorServiceMock.vincularProductoProveedor
      .mockReturnValue(solicitud.asObservable());

    component.abrirSelector();
    component.seleccionarProducto(34);

    component.vincularProducto();
    component.vincularProducto();

    expect(
      proveedorServiceMock.vincularProductoProveedor
    ).toHaveBeenCalledTimes(1);

    expect(component.vinculando()).toBe(true);

    solicitud.next({
      mensaje: 'Producto vinculado correctamente.',
      id: 1,
      productoId: 34,
      proveedorId: 1
    });

    solicitud.complete();

    expect(component.vinculando()).toBe(false);
  });

  it('debería desvincular un producto correctamente', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    component.desvincularProducto(productoAsociado);

    expect(
      proveedorServiceMock.desvincularProductoProveedor
    ).toHaveBeenCalledWith(1, 32);

    expect(component.totalProductos()).toBe(1);

    expect(component.mensajeExito()).toBe(
      'Producto desvinculado correctamente.'
    );
  });

  it('debería cancelar la desvinculación', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);

    component.desvincularProducto(productoAsociado);

    expect(
      proveedorServiceMock.desvincularProductoProveedor
    ).not.toHaveBeenCalled();

    expect(component.totalProductos()).toBe(2);
  });

  it('debería impedir desvincular con el selector abierto', () => {
    component.abrirSelector();

    component.desvincularProducto(productoAsociado);

    expect(
      proveedorServiceMock.desvincularProductoProveedor
    ).not.toHaveBeenCalled();
  });

  it('debería manejar errores durante la desvinculación', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    proveedorServiceMock.desvincularProductoProveedor
      .mockReturnValue(
        throwError(() => new HttpErrorResponse({
          status: 404,
          error: 'La vinculación no existe.'
        }))
      );

    component.desvincularProducto(productoAsociado);

    expect(component.errorOperacion()).toBe(
      'La vinculación no existe.'
    );

    expect(component.totalProductos()).toBe(2);
    expect(component.desvinculando()).toBeNull();
  });

  it('debería permitir desvincular productos inactivos', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    component.desvincularProducto(productoInactivo);

    expect(
      proveedorServiceMock.desvincularProductoProveedor
    ).toHaveBeenCalledWith(1, 33);
  });

  it('debería volver a mostrar un producto desvinculado como disponible', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    component.desvincularProducto(productoAsociado);
    component.abrirSelector();

    expect(
      component.productosDisponiblesFiltrados()
        .some(p => p.id === 32)
    ).toBe(true);
  });

  it('debería formatear precios en pesos argentinos', () => {
    const esperado = new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(85000);

    expect(component.formatearMoneda(85000)).toBe(esperado);
  });

  it('debería formatear cantidades fraccionarias', () => {
    const esperado = new Intl.NumberFormat('es-AR', {
      maximumFractionDigits: 20
    }).format(10.5);

    expect(component.formatearCantidad(10.5)).toBe(esperado);
  });

  it('debería limpiar el mensaje de éxito', () => {
    component.mensajeExito.set('Operación correcta.');

    component.cerrarMensajeExito();

    expect(component.mensajeExito()).toBeNull();
  });

  it('debería limpiar el mensaje de error', () => {
    component.errorOperacion.set('Error de prueba.');

    component.cerrarErrorOperacion();

    expect(component.errorOperacion()).toBeNull();
  });

  it('debería cerrar el detalle', () => {
    const emitSpy = vi.spyOn(
      component.cerrarDetalle,
      'emit'
    );

    component.cerrar();

    expect(emitSpy).toHaveBeenCalledTimes(1);
  });

  it('debería impedir cerrar durante una vinculación', () => {
    component.vinculando.set(true);

    const emitSpy = vi.spyOn(
      component.cerrarDetalle,
      'emit'
    );

    component.cerrar();

    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('debería impedir cerrar durante una desvinculación', () => {
    component.desvinculando.set(32);

    const emitSpy = vi.spyOn(
      component.cerrarDetalle,
      'emit'
    );

    component.cerrar();

    expect(emitSpy).not.toHaveBeenCalled();
  });
  it('debería cerrar el detalle al presionar Escape', () => {
  component.selectorAbierto.set(false);

  const cerrar = vi
    .spyOn(component, 'cerrar')
    .mockImplementation(() => {});

  document.dispatchEvent(
    new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    }),
  );

  expect(cerrar).toHaveBeenCalledOnce();

  cerrar.mockRestore();
});

it('debería cerrar primero el selector al presionar Escape', () => {
  component.selectorAbierto.set(true);

  const cerrarSelector = vi
    .spyOn(component, 'cerrarSelector')
    .mockImplementation(() => {});

  const cerrar = vi
    .spyOn(component, 'cerrar')
    .mockImplementation(() => {});

  document.dispatchEvent(
    new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    }),
  );

  expect(cerrarSelector).toHaveBeenCalledOnce();
  expect(cerrar).not.toHaveBeenCalled();

  cerrarSelector.mockRestore();
  cerrar.mockRestore();
});
});