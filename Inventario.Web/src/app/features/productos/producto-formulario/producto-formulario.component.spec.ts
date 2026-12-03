import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ProductoFormularioComponent } from './producto-formulario.component';
import { CategoriaService } from '../../../core/services/categoria.service';
import { MarcaService } from '../../../core/services/marca.service';
import { UnidadMedidaService } from '../../../core/services/unidad-medida.service';
import { ProductoService } from '../../../core/services/producto.service';
import { Producto } from '../../../models/producto.model';

describe('ProductoFormularioComponent', () => {
  let component: ProductoFormularioComponent;
  let fixture: ComponentFixture<ProductoFormularioComponent>;

  const producto: Producto = {
    id: 32,
    nombre: 'Amoladora angular Makita',
    descripcion: 'Amoladora profesional',
    codigoSku: 'MAK-001',
    precio: 97000.50,
    stock: 10,
    stockMinimo: 5,
    fechaCreacion: '2026-12-02T00:00:00',
    activo: true,
    categoriaId: 1043,
    marcaId: 5,
    unidadMedidaId: 1
  };

  const categoriaServiceMock = {
    obtenerCategorias: vi.fn()
  };

  const marcaServiceMock = {
    obtenerMarcas: vi.fn()
  };

  const unidadMedidaServiceMock = {
    obtenerUnidadesMedida: vi.fn()
  };

  const productoServiceMock = {
    crearProducto: vi.fn(),
    actualizarProducto: vi.fn()
  };

  function iniciarFormulario(
    productoEditar: Producto | null = null
  ): void {
    fixture.componentRef.setInput(
      'productoEditar',
      productoEditar
    );

    fixture.detectChanges();
  }

  beforeEach(async () => {
    vi.resetAllMocks();

    categoriaServiceMock.obtenerCategorias.mockReturnValue(
      of([])
    );

    marcaServiceMock.obtenerMarcas.mockReturnValue(
      of([])
    );

    unidadMedidaServiceMock.obtenerUnidadesMedida.mockReturnValue(
      of([])
    );

    productoServiceMock.crearProducto.mockReturnValue(
      of(producto)
    );

    productoServiceMock.actualizarProducto.mockReturnValue(
      of(undefined)
    );

    await TestBed.configureTestingModule({
      imports: [ProductoFormularioComponent],
      providers: [
        {
          provide: CategoriaService,
          useValue: categoriaServiceMock
        },
        {
          provide: MarcaService,
          useValue: marcaServiceMock
        },
        {
          provide: UnidadMedidaService,
          useValue: unidadMedidaServiceMock
        },
        {
          provide: ProductoService,
          useValue: productoServiceMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(
      ProductoFormularioComponent
    );

    component = fixture.componentInstance;
  });

  it('debe crear el componente', () => {
    iniciarFormulario();

    expect(component).toBeTruthy();
  });

  it('debe iniciar en modo creación por defecto', () => {
    iniciarFormulario();

    expect(component.modoEdicion()).toBe(false);
    expect(component.tituloFormulario()).toBe(
      'Nuevo producto'
    );
  });

  it('debe iniciar en modo edición', () => {
    iniciarFormulario(producto);

    expect(component.modoEdicion()).toBe(true);
    expect(component.tituloFormulario()).toBe(
      'Editar producto'
    );
  });

  it('debe cargar los datos existentes del producto', () => {
    iniciarFormulario(producto);

    expect(component.formulario.getRawValue()).toEqual({
      nombre: producto.nombre,
      descripcion: producto.descripcion,
      codigoSku: producto.codigoSku,
      precio: producto.precio,
      stock: producto.stock,
      stockMinimo: producto.stockMinimo,
      categoriaId: producto.categoriaId,
      marcaId: producto.marcaId,
      unidadMedidaId: producto.unidadMedidaId
    });
  });

  it('debe conservar el stock original durante la edición', () => {
    iniciarFormulario(producto);

    component.controles.stock.setValue(999);

    component.guardarProducto();

    expect(component.controles.stock.value).toBe(10);

    expect(
      productoServiceMock.actualizarProducto
    ).toHaveBeenCalledWith(
      producto.id,
      expect.objectContaining({
        stock: 10
      })
    );
  });

  it('debe actualizar el producto mediante el servicio', () => {
    iniciarFormulario(producto);

    component.controles.precio.setValue(99000);

    component.guardarProducto();

    expect(
      productoServiceMock.actualizarProducto
    ).toHaveBeenCalledOnce();

    expect(
      productoServiceMock.actualizarProducto
    ).toHaveBeenCalledWith(
      producto.id,
      expect.objectContaining({
        precio: 99000,
        stock: 10
      })
    );

    expect(
      productoServiceMock.crearProducto
    ).not.toHaveBeenCalled();
  });

  it('debe emitir el evento productoActualizado', () => {
    iniciarFormulario(producto);

    const emitir = vi.spyOn(
      component.productoActualizado,
      'emit'
    );

    component.guardarProducto();

    expect(emitir).toHaveBeenCalledWith(producto.id);
    expect(component.guardando()).toBe(false);
  });

  it('debe restablecer los valores originales en edición', () => {
    iniciarFormulario(producto);

    component.controles.nombre.setValue('Nombre modificado');
    component.controles.precio.setValue(100000);
    component.formulario.markAsDirty();

    component.limpiarFormulario();

    expect(component.controles.nombre.value).toBe(
      producto.nombre
    );

    expect(component.controles.precio.value).toBe(
      producto.precio
    );

    expect(component.tieneCambiosSinGuardar()).toBe(false);
  });

  it('debe mostrar el error devuelto por el backend', () => {
    iniciarFormulario(producto);

    const mensaje = 'Ya existe otro producto con ese código SKU.';

    productoServiceMock.actualizarProducto.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 409,
        error: mensaje
      }))
    );

    component.guardarProducto();

    expect(component.errorGuardado()).toBe(mensaje);
    expect(component.guardando()).toBe(false);
  });

  it('debe detectar cambios sin guardar', () => {
    iniciarFormulario(producto);

    expect(component.tieneCambiosSinGuardar()).toBe(false);

    component.controles.precio.setValue(100000);
    component.formulario.markAsDirty();

    expect(component.tieneCambiosSinGuardar()).toBe(true);
  });

  it('debe bloquear la actualización de productos inactivos', () => {
    iniciarFormulario({
      ...producto,
      activo: false
    });

    component.guardarProducto();

    expect(
      productoServiceMock.actualizarProducto
    ).not.toHaveBeenCalled();

    expect(component.errorGuardado()).toBe(
      'No se puede modificar un producto inactivo. Primero debes activarlo.'
    );
  });

  it('debe impedir guardar un formulario inválido', () => {
    iniciarFormulario(producto);

    component.controles.nombre.setValue('');

    component.guardarProducto();

    expect(component.formulario.invalid).toBe(true);

    expect(
      productoServiceMock.actualizarProducto
    ).not.toHaveBeenCalled();
  });

  it('debe marcar el formulario como limpio después de actualizar', () => {
    iniciarFormulario(producto);

    component.controles.precio.setValue(100000);
    component.formulario.markAsDirty();

    component.guardarProducto();

    expect(component.tieneCambiosSinGuardar()).toBe(false);
  });
});