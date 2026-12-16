import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Subject, of, throwError } from 'rxjs';
import { vi } from 'vitest';

import {
  CompraDetalleFormularioComponent,
} from './compra-detalle-formulario.component';

import {
  CompraService,
} from '../../../core/services/compra.service';

import {
  ProductoCompra,
  DetalleCompra,
  AgregarDetalleCompraRespuesta,
  ActualizarDetalleCompraRespuesta,
} from '../../../models/compra.model';

describe('CompraDetalleFormularioComponent', () => {
  let component: CompraDetalleFormularioComponent;

  let fixture: ComponentFixture<
    CompraDetalleFormularioComponent
  >;

  const productos: ProductoCompra[] = [
    {
      id: 9,
      nombre: 'Taladro eléctrico Bosch',
      codigoSku: 'HER-TAL-001',
      stock: 8,
      activo: true,
      unidadMedida: 'Unidad',
      abreviatura: 'un',
      permiteFracciones: false,
    },
    {
      id: 7,
      nombre: 'Cable unipolar',
      codigoSku: 'ELE-CAB-001',
      stock: 10.25,
      activo: true,
      unidadMedida: 'Metro',
      abreviatura: 'm',
      permiteFracciones: true,
    },
    {
      id: 20,
      nombre: 'Caño PVC',
      codigoSku: null,
      stock: 12,
      activo: true,
      unidadMedida: null,
      abreviatura: null,
      permiteFracciones: false,
    },
    {
      id: 32,
      nombre: 'Amoladora Makita',
      codigoSku: 'HER-AMO-001',
      stock: 10,
      activo: false,
      unidadMedida: 'Unidad',
      abreviatura: 'un',
      permiteFracciones: false,
    },
  ];

  const detalleExistente: DetalleCompra = {
    id: 201,
    productoId: 9,
    producto: 'Taladro eléctrico Bosch',
    cantidad: 2,
    precioUnitario: 10000,
    subtotal: 20000,
  };

  const respuestaAgregar: AgregarDetalleCompraRespuesta = {
    mensaje: 'Detalle agregado correctamente.',
    id: 201,
    compraId: 102,
    productoId: 9,
    nombre: 'Taladro eléctrico Bosch',
    cantidad: 2,
    precioUnitario: 10000,
    subtotal: 20000,
    totalCompra: 20000,
  };

  const respuestaActualizar: ActualizarDetalleCompraRespuesta = {
    mensaje: 'Detalle actualizado correctamente.',
    id: 201,
    compraId: 102,
    productoId: 9,
    cantidad: 3,
    precioUnitario: 15000,
    subtotal: 45000,
    totalCompra: 45000,
  };

  const compraServiceMock = {
    getProductosCompra: vi.fn(),
    agregarDetalle: vi.fn(),
    actualizarDetalle: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    compraServiceMock.getProductosCompra.mockReturnValue(
      of(productos),
    );

    compraServiceMock.agregarDetalle.mockReturnValue(
      of(respuestaAgregar),
    );

    compraServiceMock.actualizarDetalle.mockReturnValue(
      of(respuestaActualizar),
    );

    await TestBed.configureTestingModule({
      imports: [
        CompraDetalleFormularioComponent,
      ],
      providers: [
        {
          provide: CompraService,
          useValue: compraServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(
      CompraDetalleFormularioComponent,
    );

    component = fixture.componentInstance;

    fixture.componentRef.setInput(
      'compraId',
      102,
    );

    fixture.componentRef.setInput(
      'proveedorId',
      1,
    );
  });

  function inicializar(): void {
    fixture.detectChanges();
  }

  function completarFormulario(
    productoId = 9,
    cantidad = 2,
    precioUnitario = 10000,
  ): void {
    component.formulario.setValue({
      productoId,
      cantidad,
      precioUnitario,
    });
  }

  function inicializarEdicion(): void {
    fixture.componentRef.setInput(
      'detalle',
      detalleExistente,
    );

    fixture.componentRef.setInput(
      'detallesExistentes',
      [detalleExistente],
    );

    inicializar();
  }

  it('debe crear el componente', () => {
    inicializar();

    expect(component).toBeTruthy();
  });

  it('debe iniciar en modo agregar', () => {
    inicializar();

    expect(component.modoEdicion()).toBe(false);
  });

  it('debe cargar los productos del proveedor', () => {
    inicializar();

    expect(
      compraServiceMock.getProductosCompra,
    ).toHaveBeenCalledWith(1);
  });

  it('debe finalizar la carga de productos', () => {
    inicializar();

    expect(component.isLoading()).toBe(false);
  });

  it('debe conservar los productos recibidos', () => {
    inicializar();

    expect(component.productos()).toEqual(
      productos,
    );
  });

  it('debe excluir los productos inactivos', () => {
    inicializar();

    expect(
      component.productosDisponibles().some(
        producto => producto.id === 32,
      ),
    ).toBe(false);
  });

  it('debe ordenar los productos por nombre', () => {
    inicializar();

    expect(
      component.productosDisponibles().map(
        producto => producto.id,
      ),
    ).toEqual([7, 20, 9]);
  });

  it('debe excluir los productos ya registrados', () => {
    fixture.componentRef.setInput(
      'detallesExistentes',
      [detalleExistente],
    );

    inicializar();

    expect(
      component.productosDisponibles().some(
        producto => producto.id === 9,
      ),
    ).toBe(false);
  });

  it('debe conservar el producto actual en modo edición', () => {
    inicializarEdicion();

    expect(
      component.productosDisponibles().some(
        producto => producto.id === 9,
      ),
    ).toBe(true);
  });

  it('debe iniciar sin producto seleccionado', () => {
    inicializar();

    expect(
      component.productoSeleccionado(),
    ).toBeNull();
  });

  it('debe iniciar sin cantidad', () => {
    inicializar();

    expect(
      component.campos.cantidad.value,
    ).toBeNull();
  });

  it('debe iniciar sin precio unitario', () => {
    inicializar();

    expect(
      component.campos.precioUnitario.value,
    ).toBeNull();
  });

  it('debe identificar el producto seleccionado', () => {
    inicializar();

    completarFormulario();

    expect(
      component.productoSeleccionado(),
    ).toEqual(productos[0]);
  });

  it('debe permitir fracciones en productos compatibles', () => {
    inicializar();

    completarFormulario(7, 2.375, 100);

    expect(component.permiteFracciones()).toBe(true);
    expect(component.pasoCantidad()).toBe(0.001);
    expect(component.errorCantidad()).toBe('');
  });

  it('debe utilizar paso entero cuando no permite fracciones', () => {
    inicializar();

    completarFormulario();

    expect(component.permiteFracciones()).toBe(false);
    expect(component.pasoCantidad()).toBe(1);
  });

  it('debe rechazar cantidades decimales en productos enteros', () => {
    inicializar();

    completarFormulario(9, 1.5, 100);

    expect(component.errorCantidad()).toBe(
      'La unidad de medida no permite cantidades decimales.',
    );
  });

  it('debe rechazar fracciones en productos sin unidad de medida', () => {
    inicializar();

    completarFormulario(20, 1.5, 100);

    expect(component.errorCantidad()).toBe(
      'El producto no tiene una unidad de medida asignada.',
    );
  });

  it('debe permitir cantidades enteras sin unidad de medida', () => {
    inicializar();

    completarFormulario(20, 2, 100);

    expect(component.errorCantidad()).toBe('');
  });

  it('debe rechazar cantidades con más de tres decimales', () => {
    inicializar();

    completarFormulario(7, 1.2345, 100);

    expect(component.errorCantidad()).toBe(
      'La cantidad no puede superar tres decimales.',
    );
  });

  it.each([0, -1, NaN, Infinity])(
    'debe rechazar la cantidad inválida %s',
    cantidad => {
      inicializar();

      completarFormulario(7, cantidad, 100);

      expect(component.errorCantidad()).not.toBe('');
    },
  );

  it('debe rechazar cantidades superiores al límite de precisión', () => {
    inicializar();

    completarFormulario(
      7,
      Number.MAX_SAFE_INTEGER,
      100,
    );

    expect(component.errorCantidad()).toContain(
      'límite de precisión',
    );
  });

  it('debe exigir una cantidad', () => {
    inicializar();

    expect(component.errorCantidad()).toBe(
      'Debés ingresar una cantidad.',
    );
  });

  it('debe exigir un precio unitario', () => {
    inicializar();

    expect(component.errorPrecio()).toBe(
      'Debés ingresar un precio unitario.',
    );
  });

  it.each([0, -100, NaN, Infinity])(
    'debe rechazar el precio inválido %s',
    precio => {
      inicializar();

      completarFormulario(9, 2, precio);

      expect(component.errorPrecio()).not.toBe('');
    },
  );

  it('debe rechazar precios con más de dos decimales', () => {
    inicializar();

    completarFormulario(9, 2, 100.123);

    expect(component.errorPrecio()).toBe(
      'El precio no puede superar dos decimales.',
    );
  });

  it('debe rechazar precios superiores al límite de precisión', () => {
    inicializar();

    completarFormulario(
      9,
      2,
      Number.MAX_SAFE_INTEGER,
    );

    expect(component.errorPrecio()).toContain(
      'límite de precisión',
    );
  });

  it('debe calcular correctamente el subtotal', () => {
    inicializar();

    completarFormulario();

    expect(component.subtotal()).toBe(20000);
  });

  it('debe calcular el subtotal con cantidades fraccionadas', () => {
    inicializar();

    completarFormulario(7, 2.375, 100);

    expect(component.subtotal()).toBe(237.5);
  });

  it('debe redondear el subtotal a dos decimales', () => {
    inicializar();

    completarFormulario(7, 1.005, 1);

    expect(component.subtotal()).toBe(1.01);
  });

  it('debe devolver subtotal nulo con cantidad inválida', () => {
    inicializar();

    completarFormulario(9, -1, 100);

    expect(component.subtotal()).toBeNull();
  });

  it('debe devolver subtotal nulo con precio inválido', () => {
    inicializar();

    completarFormulario(9, 1, -100);

    expect(component.subtotal()).toBeNull();
  });

  it('debe detectar un subtotal superior al límite de precisión', () => {
    inicializar();

    completarFormulario(
      9,
      1000000,
      100000000,
    );

    expect(component.errorSubtotal()).not.toBe('');
    expect(component.subtotal()).toBeNull();
  });

  it('debe impedir guardar sin producto seleccionado', () => {
    inicializar();

    component.guardarDetalle();

    expect(
      compraServiceMock.agregarDetalle,
    ).not.toHaveBeenCalled();

    expect(component.errorMessage()).toBe(
      'Debés seleccionar un producto disponible.',
    );
  });

  it('debe rechazar un producto inactivo', () => {
    inicializar();

    completarFormulario(32);

    component.guardarDetalle();

    expect(
      compraServiceMock.agregarDetalle,
    ).not.toHaveBeenCalled();
  });

  it('debe rechazar un producto inexistente', () => {
    inicializar();

    completarFormulario(999);

    component.guardarDetalle();

    expect(
      compraServiceMock.agregarDetalle,
    ).not.toHaveBeenCalled();
  });

  it('debe impedir agregar un producto duplicado', () => {
    fixture.componentRef.setInput(
      'detallesExistentes',
      [detalleExistente],
    );

    inicializar();

    completarFormulario();

    component.guardarDetalle();

    expect(
      compraServiceMock.agregarDetalle,
    ).not.toHaveBeenCalled();
  });

  it('debe marcar los campos como tocados al guardar', () => {
    inicializar();

    component.guardarDetalle();

    expect(component.formulario.touched).toBe(true);
    expect(component.intentoGuardar()).toBe(true);
  });

  it('debe impedir guardar cantidades inválidas', () => {
    inicializar();

    completarFormulario(9, 1.5, 100);

    component.guardarDetalle();

    expect(
      compraServiceMock.agregarDetalle,
    ).not.toHaveBeenCalled();
  });

  it('debe impedir guardar precios inválidos', () => {
    inicializar();

    completarFormulario(9, 2, 100.123);

    component.guardarDetalle();

    expect(
      compraServiceMock.agregarDetalle,
    ).not.toHaveBeenCalled();
  });

  it('debe impedir guardar subtotales inválidos', () => {
    inicializar();

    completarFormulario(
      9,
      1000000,
      100000000,
    );

    component.guardarDetalle();

    expect(
      compraServiceMock.agregarDetalle,
    ).not.toHaveBeenCalled();
  });

  it('debe agregar un detalle válido', () => {
    inicializar();

    completarFormulario();

    component.guardarDetalle();

    expect(
      compraServiceMock.agregarDetalle,
    ).toHaveBeenCalledWith(
      102,
      {
        productoId: 9,
        cantidad: 2,
        precioUnitario: 10000,
      },
    );
  });

  it('debe emitir el mensaje después de agregar un producto', () => {
    inicializar();

    const emitir = vi.spyOn(
      component.detalleGuardado,
      'emit',
    );

    completarFormulario();

    component.guardarDetalle();

    expect(emitir).toHaveBeenCalledWith(
      respuestaAgregar.mensaje,
    );
  });

  it('debe iniciar en modo edición', () => {
    inicializarEdicion();

    expect(component.modoEdicion()).toBe(true);
  });

  it('debe cargar los valores existentes en modo edición', () => {
    inicializarEdicion();

    expect(
      component.formulario.getRawValue(),
    ).toEqual({
      productoId: 9,
      cantidad: 2,
      precioUnitario: 10000,
    });
  });

  it('debe deshabilitar el producto en modo edición', () => {
    inicializarEdicion();

    expect(
      component.campos.productoId.disabled,
    ).toBe(true);
  });

  it('debe actualizar un detalle existente', () => {
    inicializarEdicion();

    completarFormulario(9, 3, 15000);

    component.guardarDetalle();

    expect(
      compraServiceMock.actualizarDetalle,
    ).toHaveBeenCalledWith(
      102,
      201,
      {
        cantidad: 3,
        precioUnitario: 15000,
      },
    );

    expect(
      compraServiceMock.agregarDetalle,
    ).not.toHaveBeenCalled();
  });

  it('debe impedir cambiar el producto de un detalle existente', () => {
    inicializarEdicion();

    completarFormulario(7, 2, 100);

    component.guardarDetalle();

    expect(
      compraServiceMock.actualizarDetalle,
    ).not.toHaveBeenCalled();
  });

  it('debe emitir el mensaje después de actualizar un detalle', () => {
    inicializarEdicion();

    const emitir = vi.spyOn(
      component.detalleGuardado,
      'emit',
    );

    completarFormulario(9, 3, 15000);

    component.guardarDetalle();

    expect(emitir).toHaveBeenCalledWith(
      respuestaActualizar.mensaje,
    );
  });

  it('debe bloquear solicitudes duplicadas', () => {
    const respuesta =
      new Subject<AgregarDetalleCompraRespuesta>();

    compraServiceMock.agregarDetalle.mockReturnValue(
      respuesta,
    );

    inicializar();

    completarFormulario();

    component.guardarDetalle();
    component.guardarDetalle();

    expect(component.isSaving()).toBe(true);

    expect(
      compraServiceMock.agregarDetalle,
    ).toHaveBeenCalledTimes(1);

    respuesta.next(respuestaAgregar);
    respuesta.complete();

    expect(component.isSaving()).toBe(false);
  });

  it('debe deshabilitar el formulario durante el guardado', () => {
    const respuesta =
      new Subject<AgregarDetalleCompraRespuesta>();

    compraServiceMock.agregarDetalle.mockReturnValue(
      respuesta,
    );

    inicializar();

    completarFormulario();

    component.guardarDetalle();

    expect(component.formulario.disabled).toBe(true);

    respuesta.next(respuestaAgregar);
    respuesta.complete();

    expect(component.formulario.enabled).toBe(true);
  });

  it('debe conservar deshabilitado el producto después de editar', () => {
    inicializarEdicion();

    completarFormulario(9, 3, 15000);

    component.guardarDetalle();

    expect(
      component.campos.productoId.disabled,
    ).toBe(true);

    expect(
      component.campos.cantidad.enabled,
    ).toBe(true);
  });

  it('debe permitir cancelar el formulario', () => {
    inicializar();

    const emitir = vi.spyOn(
      component.cancelar,
      'emit',
    );

    component.cancelarFormulario();

    expect(emitir).toHaveBeenCalledTimes(1);
  });

  it('debe impedir cancelar durante el guardado', () => {
    inicializar();

    const emitir = vi.spyOn(
      component.cancelar,
      'emit',
    );

    component.isSaving.set(true);

    component.cancelarFormulario();

    expect(emitir).not.toHaveBeenCalled();
  });

  it('debe impedir guardar mientras se cargan los productos', () => {
    inicializar();

    completarFormulario();

    component.isLoading.set(true);

    component.guardarDetalle();

    expect(
      compraServiceMock.agregarDetalle,
    ).not.toHaveBeenCalled();
  });

  it('debe impedir cargas simultáneas de productos', () => {
    const respuesta =
      new Subject<ProductoCompra[]>();

    compraServiceMock.getProductosCompra.mockReturnValue(
      respuesta,
    );

    inicializar();

    component.cargarProductos();

    expect(
      compraServiceMock.getProductosCompra,
    ).toHaveBeenCalledTimes(1);

    respuesta.next(productos);
    respuesta.complete();

    expect(component.isLoading()).toBe(false);
  });

  it('debe manejar errores al cargar productos', () => {
    compraServiceMock.getProductosCompra.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({
          status: 500,
        }),
      ),
    );

    inicializar();

    expect(component.errorProductos()).toBe(
      'Ocurrió un error interno en el servidor.',
    );

    expect(component.isLoading()).toBe(false);
  });

  it('debe permitir reintentar la carga de productos', () => {
    compraServiceMock.getProductosCompra.mockReturnValueOnce(
      throwError(
        () => new HttpErrorResponse({
          status: 500,
        }),
      ),
    );

    inicializar();

    component.cargarProductos();

    expect(component.errorProductos()).toBe('');

    expect(component.productos()).toEqual(
      productos,
    );
  });

  it('debe impedir guardar cuando falla la carga de productos', () => {
    compraServiceMock.getProductosCompra.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({
          status: 500,
        }),
      ),
    );

    inicializar();

    completarFormulario();

    component.guardarDetalle();

    expect(
      compraServiceMock.agregarDetalle,
    ).not.toHaveBeenCalled();
  });

  it('debe rechazar una compra inválida', () => {
    fixture.componentRef.setInput(
      'compraId',
      0,
    );

    inicializar();

    expect(component.errorProductos()).not.toBe('');

    expect(
      compraServiceMock.getProductosCompra,
    ).not.toHaveBeenCalled();
  });

  it('debe rechazar un proveedor inválido', () => {
    fixture.componentRef.setInput(
      'proveedorId',
      -1,
    );

    inicializar();

    expect(component.errorProductos()).not.toBe('');

    expect(
      compraServiceMock.getProductosCompra,
    ).not.toHaveBeenCalled();
  });

  it.each([
    [
      0,
      'No se pudo establecer conexión con el servidor.',
    ],
    [
      400,
      'Los datos enviados no son válidos.',
    ],
    [
      401,
      'Tu sesión ha expirado.',
    ],
    [
      403,
      'No tenés permisos para gestionar compras.',
    ],
    [
      404,
      'No se encontró el recurso solicitado.',
    ],
    [
      409,
      'No se pudo completar la operación debido a un conflicto.',
    ],
    [
      429,
      'Demasiadas solicitudes. Intentá nuevamente más tarde.',
    ],
    [
      500,
      'Ocurrió un error interno en el servidor.',
    ],
    [
      503,
      'No se pudo guardar el detalle de la compra.',
    ],
  ])(
    'debe manejar el error HTTP %i al guardar',
    (status, mensaje) => {
      compraServiceMock.agregarDetalle.mockReturnValue(
        throwError(
          () => new HttpErrorResponse({
            status,
          }),
        ),
      );

      inicializar();

      completarFormulario();

      component.guardarDetalle();

      expect(component.errorMessage()).toBe(mensaje);
      expect(component.isSaving()).toBe(false);
    },
  );

  it('debe mostrar el mensaje de conflicto del backend', () => {
    compraServiceMock.agregarDetalle.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({
          status: 409,
          error: 'La compra ya está confirmada.',
        }),
      ),
    );

    inicializar();

    completarFormulario();

    component.guardarDetalle();

    expect(component.errorMessage()).toBe(
      'La compra ya está confirmada.',
    );
  });

  it('debe conservar los datos después de un error', () => {
    compraServiceMock.agregarDetalle.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({
          status: 500,
        }),
      ),
    );

    inicializar();

    completarFormulario();

    component.guardarDetalle();

    expect(
      component.formulario.getRawValue(),
    ).toEqual({
      productoId: 9,
      cantidad: 2,
      precioUnitario: 10000,
    });
  });

  it('no debe emitir un evento cuando falla el guardado', () => {
    compraServiceMock.agregarDetalle.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({
          status: 500,
        }),
      ),
    );

    inicializar();

    const emitir = vi.spyOn(
      component.detalleGuardado,
      'emit',
    );

    completarFormulario();

    component.guardarDetalle();

    expect(emitir).not.toHaveBeenCalled();
  });

  it('debe limpiar el mensaje de error', () => {
    inicializar();

    component.errorMessage.set('Error de prueba');

    component.cerrarMensajeError();

    expect(component.errorMessage()).toBe('');
  });

  it('debe formatear importes en pesos argentinos', () => {
    inicializar();

    const resultado =
      component.formatearMoneda(12500.5);

    expect(resultado).toContain('$');
    expect(resultado).toContain('12.500,50');
  });

  it('debe formatear cantidades fraccionadas', () => {
    inicializar();

    expect(
      component.formatearCantidad(2.375),
    ).toBe('2,375');
  });

  it('debe mostrar el título Agregar producto', () => {
    inicializar();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('h2')?.textContent?.trim(),
    ).toBe('Agregar producto');
  });

  it('debe mostrar el título Editar producto', () => {
    inicializarEdicion();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('h2')?.textContent?.trim(),
    ).toBe('Editar producto');
  });

  it('debe mostrar el selector de productos', () => {
    inicializar();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('#compraProducto'),
    ).toBeTruthy();
  });

  it('debe mostrar únicamente productos disponibles en el selector', () => {
    inicializar();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelectorAll(
        '#compraProducto option',
      ).length,
    ).toBe(4);
  });

  it('debe mostrar la información del producto seleccionado', () => {
    inicializar();

    completarFormulario();

    fixture.detectChanges();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.product-summary')
        ?.textContent,
    ).toContain('Taladro eléctrico Bosch');
  });

  it('debe mostrar el subtotal calculado', () => {
    inicializar();

    completarFormulario();

    fixture.detectChanges();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.subtotal-value')
        ?.textContent,
    ).toContain('20.000,00');
  });

  it('debe informar que el stock se modifica al confirmar', () => {
    inicializar();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.info-box')
        ?.textContent,
    ).toContain(
      'El stock no se actualizará hasta que la compra',
    );
  });

  it('no debe mostrar una X superior en el formulario', () => {
    inicializar();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.form-header button'),
    ).toBeNull();
  });

  it('debe cancelar mediante el botón Cancelar', () => {
    inicializar();

    const emitir = vi.spyOn(
      component.cancelar,
      'emit',
    );

    const elemento: HTMLElement =
      fixture.nativeElement;

    elemento.querySelector<HTMLButtonElement>(
      '.btn-cancel',
    )?.click();

    expect(emitir).toHaveBeenCalledTimes(1);
  });

  it('debe deshabilitar Cancelar durante el guardado', () => {
    inicializar();

    component.isSaving.set(true);

    fixture.detectChanges();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector<HTMLButtonElement>(
        '.btn-cancel',
      )?.disabled,
    ).toBe(true);
  });

  it('debe deshabilitar Guardar durante el guardado', () => {
    inicializar();

    component.isSaving.set(true);

    fixture.detectChanges();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector<HTMLButtonElement>(
        '.btn-save',
      )?.disabled,
    ).toBe(true);
  });

  it('debe mostrar el indicador de guardado', () => {
    inicializar();

    component.isSaving.set(true);

    fixture.detectChanges();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.btn-save')?.textContent,
    ).toContain('Guardando...');
  });

  it('debe mostrar el indicador de carga de productos', () => {
    compraServiceMock.getProductosCompra.mockReturnValue(
      new Subject<ProductoCompra[]>(),
    );

    inicializar();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.loading-spinner'),
    ).toBeTruthy();
  });

  it('debe mostrar un estado vacío sin productos disponibles', () => {
    compraServiceMock.getProductosCompra.mockReturnValue(
      of([]),
    );

    inicializar();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.empty-state')
        ?.textContent,
    ).toContain('No hay productos disponibles');
  });

  it('debe deshabilitar Guardar sin productos disponibles', () => {
    compraServiceMock.getProductosCompra.mockReturnValue(
      of([]),
    );

    inicializar();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector<HTMLButtonElement>(
        '.btn-save',
      )?.disabled,
    ).toBe(true);
  });

  it('debe mostrar el error de carga de productos', () => {
    compraServiceMock.getProductosCompra.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({
          status: 500,
        }),
      ),
    );

    inicializar();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.products-error'),
    ).toBeTruthy();
  });

  it('debe mostrar los errores del formulario', () => {
    inicializar();

    component.guardarDetalle();

    fixture.detectChanges();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelectorAll('.field-error').length,
    ).toBeGreaterThan(0);
  });
});