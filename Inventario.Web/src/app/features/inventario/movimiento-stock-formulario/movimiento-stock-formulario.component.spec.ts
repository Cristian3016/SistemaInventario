import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import {
  MovimientoStockFormularioComponent,
} from './movimiento-stock-formulario.component';

import { MovimientoStockService } from '../../../core/services/movimiento-stock.service';

import {
  MovimientoStockRespuesta,
  TipoMovimiento,
  ProductoMovimientoStock,
} from '../../../models/movimiento-stock.model';

describe('MovimientoStockFormularioComponent', () => {
  let component: MovimientoStockFormularioComponent;
  let fixture: ComponentFixture<MovimientoStockFormularioComponent>;

  let movimientoStockServiceMock: {
    registrarMovimiento: ReturnType<typeof vi.fn>;
  };

  const productos: ProductoMovimientoStock[] = [
    {
      id: 32,
      nombre: 'Amoladora angular Makita',
      stock: 10,
      activo: true,
      unidadMedida: 'Unidad',
      permiteFracciones: false,
    },
    {
      id: 20,
      nombre: 'Cable eléctrico',
      stock: 25.5,
      activo: true,
      unidadMedida: 'Metro',
      permiteFracciones: true,
    },
    {
      id: 15,
      nombre: 'Martillo',
      stock: 5,
      activo: false,
      unidadMedida: 'Unidad',
      permiteFracciones: false,
    },
    {
      id: 40,
      nombre: 'Producto sin unidad',
      stock: 8,
      activo: true,
      unidadMedida: null,
      permiteFracciones: false,
    },
  ];

  const respuesta: MovimientoStockRespuesta = {
    mensaje: 'Movimiento registrado correctamente.',
    movimientoId: 100,
    productoId: 32,
    tipo: TipoMovimiento.Entrada,
    cantidad: 5,
    stockActual: 15,
  };

  const completarFormulario = (
    productoId = 32,
    tipo = TipoMovimiento.Entrada,
    cantidad = 5,
    observacion = 'Ingreso de mercadería',
  ): void => {
    component.formulario.setValue({
      productoId,
      tipo,
      cantidad,
      observacion,
    });
  };

  beforeEach(async () => {
    movimientoStockServiceMock = {
      registrarMovimiento: vi.fn().mockReturnValue(
        of(respuesta),
      ),
    };

    await TestBed.configureTestingModule({
      imports: [MovimientoStockFormularioComponent],
      providers: [
        {
          provide: MovimientoStockService,
          useValue: movimientoStockServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(
      MovimientoStockFormularioComponent,
    );

    component = fixture.componentInstance;

    fixture.componentRef.setInput(
      'productos',
      productos,
    );

    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    vi.restoreAllMocks();
  });

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debe iniciar con el formulario vacío', () => {
    expect(component.campos.productoId.value).toBeNull();
    expect(component.campos.cantidad.value).toBeNull();
    expect(component.campos.observacion.value).toBe('');
    expect(component.isSaving()).toBe(false);
  });

  it('debe seleccionar Entrada como tipo inicial', () => {
    expect(component.campos.tipo.value).toBe(
      TipoMovimiento.Entrada,
    );

    expect(component.esEntrada()).toBe(true);
  });

  it('debe mostrar únicamente productos activos', () => {
    expect(component.productosActivos().length).toBe(3);

    expect(
      component.productosActivos().some(
        (producto) => !producto.activo,
      ),
    ).toBe(false);
  });

  it('debe ordenar los productos activos por nombre', () => {
    expect(
      component.productosActivos().map(
        (producto) => producto.nombre,
      ),
    ).toEqual([
      'Amoladora angular Makita',
      'Cable eléctrico',
      'Producto sin unidad',
    ]);
  });

  it('debe identificar el producto seleccionado', () => {
    component.campos.productoId.setValue(32);

    expect(component.productoSeleccionado()).toEqual(
      productos[0],
    );
  });

  it('debe identificar productos que permiten fracciones', () => {
    component.campos.productoId.setValue(20);

    expect(component.permiteFracciones()).toBe(true);
    expect(component.pasoCantidad()).toBe(0.001);
  });

  it('debe identificar productos que solo permiten enteros', () => {
    component.campos.productoId.setValue(32);

    expect(component.permiteFracciones()).toBe(false);
    expect(component.pasoCantidad()).toBe(1);
  });

  it('debe impedir registrar sin seleccionar un producto', () => {
    component.campos.cantidad.setValue(5);

    component.registrarMovimiento();

    expect(component.errorMessage()).toBe(
      'Debés seleccionar un producto activo.',
    );

    expect(
      movimientoStockServiceMock.registrarMovimiento,
    ).not.toHaveBeenCalled();
  });

  it('debe impedir registrar movimientos de productos inactivos', () => {
    completarFormulario(15);

    component.registrarMovimiento();

    expect(component.productoSeleccionado()).toBeNull();

    expect(
      movimientoStockServiceMock.registrarMovimiento,
    ).not.toHaveBeenCalled();
  });

  it('debe impedir registrar una cantidad vacía', () => {
    component.campos.productoId.setValue(32);

    component.registrarMovimiento();

    expect(component.errorCantidad()).toBe(
      'Debés ingresar una cantidad.',
    );

    expect(
      movimientoStockServiceMock.registrarMovimiento,
    ).not.toHaveBeenCalled();
  });

  it('debe rechazar una cantidad igual a cero', () => {
    completarFormulario(
      32,
      TipoMovimiento.Entrada,
      0,
    );

    expect(component.errorCantidad()).toBe(
      'La cantidad debe ser mayor que cero.',
    );
  });

  it('debe rechazar cantidades negativas', () => {
    completarFormulario(
      32,
      TipoMovimiento.Entrada,
      -5,
    );

    expect(component.errorCantidad()).toBe(
      'La cantidad debe ser mayor que cero.',
    );
  });

  it('debe rechazar cantidades no finitas', () => {
    completarFormulario(
      32,
      TipoMovimiento.Entrada,
      Infinity,
    );

    expect(component.errorCantidad()).toBe(
      'La cantidad debe ser mayor que cero.',
    );
  });

  it('debe rechazar cantidades que exceden la precisión segura', () => {
    completarFormulario(
      32,
      TipoMovimiento.Entrada,
      999999999999999,
    );

    expect(component.errorCantidad()).toBe(
      'La cantidad supera el límite de precisión permitido.',
    );
  });

  it('debe rechazar cantidades con más de tres decimales', () => {
    completarFormulario(
      20,
      TipoMovimiento.Entrada,
      2.1234,
    );

    expect(component.errorCantidad()).toBe(
      'La cantidad no puede superar tres decimales.',
    );
  });

  it('debe rechazar cantidades decimales en productos enteros', () => {
    completarFormulario(
      32,
      TipoMovimiento.Entrada,
      2.5,
    );

    expect(component.errorCantidad()).toBe(
      'La unidad de medida no permite cantidades decimales.',
    );
  });

  it('debe rechazar cantidades decimales sin unidad asignada', () => {
    completarFormulario(
      40,
      TipoMovimiento.Entrada,
      2.5,
    );

    expect(component.errorCantidad()).toBe(
      'El producto no tiene una unidad de medida asignada.',
    );
  });

  it('debe aceptar cantidades enteras sin unidad asignada', () => {
    completarFormulario(
      40,
      TipoMovimiento.Entrada,
      2,
    );

    expect(component.errorCantidad()).toBe('');
    expect(component.stockResultante()).toBe(10);
  });

  it('debe aceptar cantidades con tres decimales', () => {
    completarFormulario(
      20,
      TipoMovimiento.Entrada,
      2.375,
    );

    expect(component.errorCantidad()).toBe('');
    expect(component.stockResultante()).toBe(27.875);
  });

  it('debe calcular el stock resultante de una entrada', () => {
    completarFormulario(
      32,
      TipoMovimiento.Entrada,
      5,
    );

    expect(component.stockResultante()).toBe(15);
  });

  it('debe calcular el stock resultante de una salida', () => {
    completarFormulario(
      32,
      TipoMovimiento.Salida,
      3,
    );

    expect(component.stockResultante()).toBe(7);
  });

  it('debe permitir una salida igual al stock disponible', () => {
    completarFormulario(
      32,
      TipoMovimiento.Salida,
      10,
    );

    expect(component.errorCantidad()).toBe('');
    expect(component.stockResultante()).toBe(0);
  });

  it('debe impedir salidas con stock insuficiente', () => {
    completarFormulario(
      32,
      TipoMovimiento.Salida,
      11,
    );

    component.registrarMovimiento();

    expect(component.errorCantidad()).toBe(
      'Stock insuficiente para registrar la salida.',
    );

    expect(component.stockResultante()).toBeNull();

    expect(
      movimientoStockServiceMock.registrarMovimiento,
    ).not.toHaveBeenCalled();
  });

  it('debe impedir entradas que superan el stock máximo', () => {
    fixture.componentRef.setInput('productos', [
      {
        ...productos[0],
        stock: 999999999999999,
      },
    ]);

    completarFormulario(
      32,
      TipoMovimiento.Entrada,
      2,
    );

    expect(component.errorCantidad()).toBe(
      'La entrada supera el stock máximo permitido.',
    );
  });

  it('debe actualizar la validación al cambiar el producto', () => {
    completarFormulario(
      20,
      TipoMovimiento.Entrada,
      2.5,
    );

    expect(component.errorCantidad()).toBe('');

    component.campos.productoId.setValue(32);

    expect(component.errorCantidad()).toBe(
      'La unidad de medida no permite cantidades decimales.',
    );
  });

  it('debe actualizar el stock resultante al cambiar el tipo', () => {
    completarFormulario();

    expect(component.stockResultante()).toBe(15);

    component.campos.tipo.setValue(
      TipoMovimiento.Salida,
    );

    expect(component.stockResultante()).toBe(5);
  });

  it('debe registrar correctamente una entrada', () => {
    completarFormulario();

    component.registrarMovimiento();

    expect(
      movimientoStockServiceMock.registrarMovimiento,
    ).toHaveBeenCalledWith({
      productoId: 32,
      tipo: TipoMovimiento.Entrada,
      cantidad: 5,
      observacion: 'Ingreso de mercadería',
    });
  });

  it('debe registrar correctamente una salida', () => {
    movimientoStockServiceMock.registrarMovimiento.mockReturnValue(
      of({
        ...respuesta,
        tipo: TipoMovimiento.Salida,
        cantidad: 3,
        stockActual: 7,
      }),
    );

    completarFormulario(
      32,
      TipoMovimiento.Salida,
      3,
      'Salida por ajuste',
    );

    component.registrarMovimiento();

    expect(
      movimientoStockServiceMock.registrarMovimiento,
    ).toHaveBeenCalledWith({
      productoId: 32,
      tipo: TipoMovimiento.Salida,
      cantidad: 3,
      observacion: 'Salida por ajuste',
    });
  });

  it('debe limpiar espacios de la observación', () => {
    completarFormulario(
      32,
      TipoMovimiento.Entrada,
      5,
      '  Ingreso de mercadería  ',
    );

    component.registrarMovimiento();

    expect(
      movimientoStockServiceMock.registrarMovimiento,
    ).toHaveBeenCalledWith({
      productoId: 32,
      tipo: TipoMovimiento.Entrada,
      cantidad: 5,
      observacion: 'Ingreso de mercadería',
    });
  });

  it('debe permitir registrar una observación vacía', () => {
    completarFormulario(
      32,
      TipoMovimiento.Entrada,
      5,
      '',
    );

    component.registrarMovimiento();

    expect(
      movimientoStockServiceMock.registrarMovimiento,
    ).toHaveBeenCalledWith({
      productoId: 32,
      tipo: TipoMovimiento.Entrada,
      cantidad: 5,
      observacion: '',
    });
  });

  it('debe emitir la respuesta después del registro exitoso', () => {
    completarFormulario();

    const emitSpy = vi.spyOn(
      component.movimientoRegistrado,
      'emit',
    );

    component.registrarMovimiento();

    expect(emitSpy).toHaveBeenCalledWith(respuesta);
    expect(component.isSaving()).toBe(false);
  });

  it('debe impedir registros simultáneos', () => {
    const solicitud =
      new Subject<MovimientoStockRespuesta>();

    movimientoStockServiceMock.registrarMovimiento.mockReturnValue(
      solicitud,
    );

    completarFormulario();

    component.registrarMovimiento();
    component.registrarMovimiento();

    expect(component.isSaving()).toBe(true);

    expect(
      movimientoStockServiceMock.registrarMovimiento,
    ).toHaveBeenCalledTimes(1);

    solicitud.next(respuesta);
    solicitud.complete();

    expect(component.isSaving()).toBe(false);
  });

  it('debe impedir cancelar durante el registro', () => {
    const solicitud =
      new Subject<MovimientoStockRespuesta>();

    movimientoStockServiceMock.registrarMovimiento.mockReturnValue(
      solicitud,
    );

    const emitSpy = vi.spyOn(
      component.cancelar,
      'emit',
    );

    completarFormulario();

    component.registrarMovimiento();
    component.cancelarFormulario();

    expect(emitSpy).not.toHaveBeenCalled();

    solicitud.next(respuesta);
    solicitud.complete();
  });

  it('debe emitir el evento al cancelar el formulario', () => {
    const emitSpy = vi.spyOn(
      component.cancelar,
      'emit',
    );

    component.cancelarFormulario();

    expect(emitSpy).toHaveBeenCalledTimes(1);
  });

  it('debe manejar errores de conexión', () => {
    movimientoStockServiceMock.registrarMovimiento.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 0,
      })),
    );

    completarFormulario();
    component.registrarMovimiento();

    expect(component.errorMessage()).toBe(
      'No se pudo establecer conexión con el servidor.',
    );

    expect(component.isSaving()).toBe(false);
  });

  it('debe mostrar el mensaje del backend ante un error 400', () => {
    const mensaje = 'La cantidad no es válida.';

    movimientoStockServiceMock.registrarMovimiento.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 400,
        error: mensaje,
      })),
    );

    completarFormulario();
    component.registrarMovimiento();

    expect(component.errorMessage()).toBe(mensaje);
  });

  it('debe manejar el error 401', () => {
    movimientoStockServiceMock.registrarMovimiento.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 401,
      })),
    );

    completarFormulario();
    component.registrarMovimiento();

    expect(component.errorMessage()).toBe(
      'Tu sesión ha expirado.',
    );
  });

  it('debe manejar el error 403', () => {
    movimientoStockServiceMock.registrarMovimiento.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 403,
      })),
    );

    completarFormulario();
    component.registrarMovimiento();

    expect(component.errorMessage()).toBe(
      'No tenés permisos para registrar movimientos de stock.',
    );
  });

  it('debe manejar el error 404', () => {
    movimientoStockServiceMock.registrarMovimiento.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 404,
      })),
    );

    completarFormulario();
    component.registrarMovimiento();

    expect(component.errorMessage()).toBe(
      'Producto no encontrado.',
    );
  });

  it('debe mostrar el mensaje del backend ante un error 409', () => {
    const mensaje =
      'Stock insuficiente para registrar la salida.';

    movimientoStockServiceMock.registrarMovimiento.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 409,
        error: mensaje,
      })),
    );

    completarFormulario(
      32,
      TipoMovimiento.Salida,
      5,
    );

    component.registrarMovimiento();

    expect(component.errorMessage()).toBe(mensaje);
    expect(component.isSaving()).toBe(false);
  });

  it('debe manejar el error 429', () => {
    movimientoStockServiceMock.registrarMovimiento.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 429,
      })),
    );

    completarFormulario();
    component.registrarMovimiento();

    expect(component.errorMessage()).toBe(
      'Demasiadas solicitudes. Intentá nuevamente más tarde.',
    );
  });

  it('debe manejar el error 500', () => {
    movimientoStockServiceMock.registrarMovimiento.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 500,
      })),
    );

    completarFormulario();
    component.registrarMovimiento();

    expect(component.errorMessage()).toBe(
      'Ocurrió un error interno en el servidor.',
    );
  });

  it('debe conservar los datos cuando falla el registro', () => {
    movimientoStockServiceMock.registrarMovimiento.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 500,
      })),
    );

    completarFormulario();

    const datos =
      component.formulario.getRawValue();

    component.registrarMovimiento();

    expect(
      component.formulario.getRawValue(),
    ).toEqual(datos);
  });

  it('debe permitir reintentar un registro fallido', () => {
    movimientoStockServiceMock.registrarMovimiento.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({
        status: 500,
      })),
    );

    const emitSpy = vi.spyOn(
      component.movimientoRegistrado,
      'emit',
    );

    completarFormulario();

    component.registrarMovimiento();

    expect(component.errorMessage()).not.toBe('');

    component.registrarMovimiento();

    expect(component.errorMessage()).toBe('');

    expect(
      movimientoStockServiceMock.registrarMovimiento,
    ).toHaveBeenCalledTimes(2);

    expect(emitSpy).toHaveBeenCalledWith(respuesta);
  });

  it('debe mostrar el título del formulario', () => {
    const elemento =
      fixture.nativeElement as HTMLElement;

    expect(
      elemento.querySelector('h2')?.textContent?.trim(),
    ).toBe('Nuevo movimiento de stock');
  });

  it('debe mostrar el stock actual del producto seleccionado', () => {
    component.campos.productoId.setValue(32);

    fixture.detectChanges();

    const elemento =
      fixture.nativeElement as HTMLElement;

    expect(
      elemento.querySelector('.resumen-value')?.textContent?.trim(),
    ).toBe('10');
  });

  it('debe mostrar el stock resultante estimado', () => {
    completarFormulario();

    fixture.detectChanges();

    const elemento =
      fixture.nativeElement as HTMLElement;

    expect(
      elemento.querySelector('.stock-resultante-value')?.textContent?.trim(),
    ).toBe('15');
  });

  it('debe mostrar un aviso cuando no existen productos activos', () => {
    fixture.componentRef.setInput('productos', []);

    fixture.detectChanges();

    const elemento =
      fixture.nativeElement as HTMLElement;

    const boton = elemento.querySelector<HTMLButtonElement>(
      '.formulario-footer .btn-primary',
    )!;

    expect(elemento.textContent).toContain(
      'No hay productos activos disponibles',
    );

    expect(boton.disabled).toBe(true);
  });

  it('debe deshabilitar los botones durante el registro', () => {
    const solicitud =
      new Subject<MovimientoStockRespuesta>();

    movimientoStockServiceMock.registrarMovimiento.mockReturnValue(
      solicitud,
    );

    completarFormulario();
    component.registrarMovimiento();

    fixture.detectChanges();

    const elemento =
      fixture.nativeElement as HTMLElement;

    const botonRegistrar =
      elemento.querySelector<HTMLButtonElement>(
        '.formulario-footer .btn-primary',
      )!;

    const botonCancelar =
      elemento.querySelector<HTMLButtonElement>(
        '.formulario-footer .btn-secondary',
      )!;

    expect(botonRegistrar.disabled).toBe(true);
    expect(botonCancelar.disabled).toBe(true);

    expect(botonRegistrar.textContent).toContain(
      'Registrando...',
    );

    solicitud.next(respuesta);
    solicitud.complete();
  });

  it('debe cancelar al presionar el botón Cancelar', () => {
    const emitSpy = vi.spyOn(
      component.cancelar,
      'emit',
    );

    const elemento =
      fixture.nativeElement as HTMLElement;

    const boton = elemento.querySelector<HTMLButtonElement>(
      '.formulario-footer .btn-secondary',
    )!;

    boton.click();

    expect(emitSpy).toHaveBeenCalledTimes(1);
  });

  it('debe mostrar el formulario sin botón X superior', () => {
    const elemento =
      fixture.nativeElement as HTMLElement;

    expect(
      elemento.querySelector('.formulario-header button'),
    ).toBeNull();
  });
});