import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Overlay } from '@angular/cdk/overlay';
import { By } from '@angular/platform-browser';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { InventarioComponent } from './inventario.component';
import { MovimientoStockFormularioComponent } from './movimiento-stock-formulario/movimiento-stock-formulario.component';
import { MovimientoStockService } from '../../core/services/movimiento-stock.service';
import {
  MovimientoStock,
  TipoMovimiento,
  ProductoMovimientoStock,
  MovimientoStockRespuesta,
} from '../../models/movimiento-stock.model';

describe('InventarioComponent', () => {
  let component: InventarioComponent;
  let fixture: ComponentFixture<InventarioComponent>;
  let destruido: boolean;

  let movimientoStockServiceMock: {
    getMovimientos: ReturnType<typeof vi.fn>;
    obtenerProductosParaMovimiento: ReturnType<typeof vi.fn>;
    registrarMovimiento: ReturnType<typeof vi.fn>;
  };

  let scrollStrategyMock: {
    enable: ReturnType<typeof vi.fn>;
    disable: ReturnType<typeof vi.fn>;
    attach: ReturnType<typeof vi.fn>;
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
      id: 7,
      nombre: 'Cable unipolar 2,5 mm',
      stock: 10.25,
      activo: true,
      unidadMedida: 'Metro',
      permiteFracciones: true,
    },
    {
      id: 16,
      nombre: 'Cinta aisladora',
      stock: 0,
      activo: true,
      unidadMedida: null,
      permiteFracciones: false,
    },
    {
      id: 50,
      nombre: 'Producto inactivo',
      stock: 5,
      activo: false,
      unidadMedida: 'Unidad',
      permiteFracciones: false,
    },
  ];

  const respuestaMovimiento: MovimientoStockRespuesta = {
    mensaje: 'Movimiento registrado correctamente.',
    movimientoId: 4,
    productoId: 32,
    tipo: TipoMovimiento.Entrada,
    cantidad: 5,
    stockActual: 15,
  };

  const movimientos: MovimientoStock[] = [
    {
      id: 3,
      productoId: 32,
      nombreProducto: 'Amoladora angular Makita',
      tipo: TipoMovimiento.Entrada,
      cantidad: 10,
      observacion: 'Ingreso de mercadería',
      fechaMovimiento: '2026-12-04T16:00:00Z',
    },
    {
      id: 2,
      productoId: 15,
      nombreProducto: 'Martillo',
      tipo: TipoMovimiento.Salida,
      cantidad: 3,
      observacion: 'Salida por ajuste',
      fechaMovimiento: '2026-12-04T15:00:00Z',
    },
    {
      id: 1,
      productoId: 20,
      nombreProducto: 'Cable eléctrico',
      tipo: TipoMovimiento.Entrada,
      cantidad: 2.375,
      observacion: '',
      fechaMovimiento: '2026-12-04T14:00:00Z',
    },
  ];

  beforeEach(async () => {
    destruido = false;

    movimientoStockServiceMock = {
      getMovimientos: vi.fn().mockReturnValue(
        of(movimientos),
      ),
      obtenerProductosParaMovimiento: vi.fn().mockReturnValue(
        of(productos),
      ),
      registrarMovimiento: vi.fn().mockReturnValue(
        of(respuestaMovimiento),
      ),
    };

    scrollStrategyMock = {
      enable: vi.fn(),
      disable: vi.fn(),
      attach: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [InventarioComponent],
      providers: [
        {
          provide: MovimientoStockService,
          useValue: movimientoStockServiceMock,
        },
        {
          provide: Overlay,
          useValue: {
            scrollStrategies: {
              block: () => scrollStrategyMock,
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(InventarioComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    if (!destruido) {
      fixture.destroy();
    }

    vi.restoreAllMocks();
  });

  function elemento(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function abrirModal(): void {
    fixture.detectChanges();
    component.abrirFormulario();
    fixture.detectChanges();
  }

  function formulario(): MovimientoStockFormularioComponent {
    return fixture.debugElement.query(
      By.directive(MovimientoStockFormularioComponent),
    ).componentInstance as MovimientoStockFormularioComponent;
  }

  function escapeModal(): void {
    const modal = elemento().querySelector(
      '.inventario-modal-container',
    )!;

    modal.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      }),
    );

    fixture.detectChanges();
  }

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debe cargar los movimientos al inicializar', () => {
    fixture.detectChanges();

    expect(
      movimientoStockServiceMock.getMovimientos,
    ).toHaveBeenCalledTimes(1);

    expect(component.movimientos()).toEqual(movimientos);
    expect(component.isLoading()).toBe(false);
  });

  it('debe calcular el total de movimientos', () => {
    fixture.detectChanges();

    expect(component.totalMovimientos()).toBe(3);
  });

  it('debe calcular el total de entradas', () => {
    fixture.detectChanges();

    expect(component.totalEntradas()).toBe(2);
  });

  it('debe calcular el total de salidas', () => {
    fixture.detectChanges();

    expect(component.totalSalidas()).toBe(1);
  });

  it('debe mostrar todos los movimientos inicialmente', () => {
    fixture.detectChanges();

    expect(component.movimientosFiltrados()).toEqual(
      movimientos,
    );
  });

  it('debe buscar movimientos por nombre del producto', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('Makita');

    expect(component.movimientosFiltrados()).toEqual([
      movimientos[0],
    ]);
  });

  it('debe buscar movimientos por observación', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('ajuste');

    expect(component.movimientosFiltrados()).toEqual([
      movimientos[1],
    ]);
  });

  it('debe buscar movimientos por identificador del producto', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('32');

    expect(component.movimientosFiltrados()).toEqual([
      movimientos[0],
    ]);
  });

  it('debe buscar sin distinguir mayúsculas y minúsculas', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('MARTILLO');

    expect(component.movimientosFiltrados()).toEqual([
      movimientos[1],
    ]);
  });

  it('debe ignorar espacios al buscar', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('  Makita  ');

    expect(component.movimientosFiltrados()).toEqual([
      movimientos[0],
    ]);
  });

  it('debe filtrar los movimientos de entrada', () => {
    fixture.detectChanges();

    component.cambiarFiltroTipo('entradas');

    expect(component.movimientosFiltrados()).toEqual([
      movimientos[0],
      movimientos[2],
    ]);
  });

  it('debe filtrar los movimientos de salida', () => {
    fixture.detectChanges();

    component.cambiarFiltroTipo('salidas');

    expect(component.movimientosFiltrados()).toEqual([
      movimientos[1],
    ]);
  });

  it('debe combinar la búsqueda con el filtro de tipo', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('Cable');
    component.cambiarFiltroTipo('entradas');

    expect(component.movimientosFiltrados()).toEqual([
      movimientos[2],
    ]);
  });

  it('debe devolver una lista vacía cuando no existen coincidencias', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('Producto inexistente');

    expect(component.movimientosFiltrados()).toEqual([]);
  });

  it('debe limpiar la búsqueda y los filtros', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('Makita');
    component.cambiarFiltroTipo('salidas');

    component.limpiarFiltros();

    expect(component.busqueda()).toBe('');
    expect(component.filtroTipo()).toBe('todos');

    expect(component.movimientosFiltrados()).toEqual(
      movimientos,
    );
  });

  it('debe mantener los indicadores generales al aplicar filtros', () => {
    fixture.detectChanges();

    component.cambiarFiltroTipo('salidas');

    expect(component.movimientosFiltrados().length).toBe(1);
    expect(component.totalMovimientos()).toBe(3);
    expect(component.totalEntradas()).toBe(2);
    expect(component.totalSalidas()).toBe(1);
  });

  it('debe actualizar manualmente el listado', () => {
    fixture.detectChanges();

    component.actualizarListado();

    expect(
      movimientoStockServiceMock.getMovimientos,
    ).toHaveBeenCalledTimes(2);
  });

  it('debe limpiar el mensaje de éxito al actualizar', () => {
    fixture.detectChanges();

    component.successMessage.set('Operación exitosa');

    component.actualizarListado();

    expect(component.successMessage()).toBe('');
  });

  it('debe indicar cuando se están cargando los movimientos', () => {
    const solicitud = new Subject<MovimientoStock[]>();

    movimientoStockServiceMock.getMovimientos.mockReturnValue(
      solicitud,
    );

    fixture.detectChanges();

    expect(component.isLoading()).toBe(true);

    solicitud.next(movimientos);
    solicitud.complete();

    expect(component.isLoading()).toBe(false);
    expect(component.movimientos()).toEqual(movimientos);
  });

  it('debe impedir solicitudes simultáneas', () => {
    const solicitud = new Subject<MovimientoStock[]>();

    movimientoStockServiceMock.getMovimientos.mockReturnValue(
      solicitud,
    );

    fixture.detectChanges();

    component.cargarMovimientos();
    component.cargarMovimientos();

    expect(
      movimientoStockServiceMock.getMovimientos,
    ).toHaveBeenCalledTimes(1);

    solicitud.next(movimientos);
    solicitud.complete();
  });

  it('debe manejar errores de conexión', () => {
    movimientoStockServiceMock.getMovimientos.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 0 }),
      ),
    );

    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'No se pudo establecer conexión con el servidor.',
    );

    expect(component.isLoading()).toBe(false);
  });

  it('debe manejar el error 401', () => {
    movimientoStockServiceMock.getMovimientos.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 401 }),
      ),
    );

    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'Tu sesión ha expirado.',
    );
  });

  it('debe manejar el error 403', () => {
    movimientoStockServiceMock.getMovimientos.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 403 }),
      ),
    );

    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'No tenés permisos para gestionar movimientos de stock.',
    );
  });

  it('debe manejar el error 429', () => {
    movimientoStockServiceMock.getMovimientos.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 429 }),
      ),
    );

    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'Demasiadas solicitudes. Intentá nuevamente más tarde.',
    );
  });

  it('debe manejar el error 500', () => {
    movimientoStockServiceMock.getMovimientos.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 500 }),
      ),
    );

    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'Ocurrió un error interno en el servidor.',
    );
  });

  it('debe manejar errores HTTP no contemplados', () => {
    movimientoStockServiceMock.getMovimientos.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 404 }),
      ),
    );

    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'No se pudo cargar el listado de movimientos de stock.',
    );
  });

  it('debe cerrar el mensaje de error', () => {
    component.errorMessage.set('Error de prueba');

    component.cerrarMensajeError();

    expect(component.errorMessage()).toBe('');
  });

  it('debe cerrar el mensaje de éxito', () => {
    component.successMessage.set('Operación exitosa');

    component.cerrarMensajeExito();

    expect(component.successMessage()).toBe('');
  });

  it('debe obtener el nombre del tipo Entrada', () => {
    expect(
      component.obtenerNombreTipo(TipoMovimiento.Entrada),
    ).toBe('Entrada');
  });

  it('debe obtener el nombre del tipo Salida', () => {
    expect(
      component.obtenerNombreTipo(TipoMovimiento.Salida),
    ).toBe('Salida');
  });

  it('debe manejar tipos de movimientos desconocidos', () => {
    expect(
      component.obtenerNombreTipo(99 as TipoMovimiento),
    ).toBe('Desconocido');
  });

  it('debe formatear cantidades enteras', () => {
    expect(component.formatearCantidad(10)).toBe('10');
  });

  it('debe formatear cantidades con tres decimales', () => {
    expect(component.formatearCantidad(2.375)).toBe('2,375');
  });

  it('debe formatear cantidades con separador de miles', () => {
    expect(component.formatearCantidad(1500.5)).toBe(
      '1.500,5',
    );
  });

  it('debe formatear la fecha con horario argentino de 24 horas', () => {
    const resultado = component.formatearFecha(
      '2026-12-04T16:00:00Z',
    );

    expect(resultado).toContain('13:00');

    expect(resultado).not.toMatch(
      /a\.?\s?m\.?|p\.?\s?m\.?/i,
    );
  });

  it('debe interpretar las fechas sin zona horaria como UTC', () => {
    const resultado = component.formatearFecha(
      '2026-12-04T16:00:00',
    );

    expect(resultado).toContain('13:00');
  });

  it('debe respetar las fechas con desplazamiento horario', () => {
    const resultado = component.formatearFecha(
      '2026-12-04T13:00:00-03:00',
    );

    expect(resultado).toContain('13:00');
  });

  it('debe manejar fechas inválidas', () => {
    expect(
      component.formatearFecha('fecha-invalida'),
    ).toBe('Sin información');
  });

  it('debe manejar fechas vacías', () => {
    expect(component.formatearFecha('')).toBe(
      'Sin información',
    );
  });

  it('debe mostrar el título del módulo', () => {
    fixture.detectChanges();

    expect(
      elemento().querySelector('h1')?.textContent?.trim(),
    ).toBe('Movimientos de stock');
  });

  it('debe mostrar los movimientos en la tabla', () => {
    fixture.detectChanges();

    expect(
      elemento().querySelectorAll('tbody tr').length,
    ).toBe(3);
  });

  it('debe mostrar las entradas y salidas con sus estilos correspondientes', () => {
    fixture.detectChanges();

    expect(
      elemento().querySelectorAll('.tipo-entrada').length,
    ).toBe(2);

    expect(
      elemento().querySelectorAll('.tipo-salida').length,
    ).toBe(1);
  });

  it('debe mostrar las cantidades de entrada con signo positivo', () => {
    fixture.detectChanges();

    expect(
      elemento().querySelector('.cantidad-entrada')?.textContent,
    ).toContain('+10');
  });

  it('debe mostrar las cantidades de salida con signo negativo', () => {
    fixture.detectChanges();

    expect(
      elemento().querySelector('.cantidad-salida')?.textContent,
    ).toContain('−3');
  });

  it('debe mostrar un texto alternativo cuando no existe observación', () => {
    fixture.detectChanges();

    expect(elemento().textContent).toContain(
      'Sin observación',
    );
  });

  it('debe mostrar el estado vacío cuando no existen movimientos', () => {
    movimientoStockServiceMock.getMovimientos.mockReturnValue(
      of([]),
    );

    fixture.detectChanges();

    expect(elemento().textContent).toContain(
      'No hay movimientos registrados',
    );
  });

  it('debe mostrar un mensaje cuando no existen resultados', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('Inexistente');

    fixture.detectChanges();

    expect(elemento().textContent).toContain(
      'No se encontraron resultados',
    );
  });

  it('debe mostrar el estado de carga y deshabilitar Actualizar', () => {
    const solicitud = new Subject<MovimientoStock[]>();

    movimientoStockServiceMock.getMovimientos.mockReturnValue(
      solicitud,
    );

    fixture.detectChanges();

    const boton = elemento().querySelector<HTMLButtonElement>(
      '.header-actions .btn-secondary',
    )!;

    expect(elemento().textContent).toContain(
      'Cargando movimientos',
    );

    expect(boton.disabled).toBe(true);

    solicitud.next(movimientos);
    solicitud.complete();
  });

  it('debe mostrar el mensaje de error en la interfaz', () => {
    movimientoStockServiceMock.getMovimientos.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 403 }),
      ),
    );

    fixture.detectChanges();

    expect(elemento().textContent).toContain(
      'No tenés permisos para gestionar movimientos de stock.',
    );

    expect(elemento().textContent).toContain(
      'No se pudo cargar el listado',
    );
  });

  it('debe permitir reintentar una consulta fallida', () => {
    movimientoStockServiceMock.getMovimientos.mockReturnValueOnce(
      throwError(
        () => new HttpErrorResponse({ status: 500 }),
      ),
    );

    fixture.detectChanges();

    const boton = elemento().querySelector<HTMLButtonElement>(
      '.empty-state button',
    )!;

    boton.click();
    fixture.detectChanges();

    expect(
      movimientoStockServiceMock.getMovimientos,
    ).toHaveBeenCalledTimes(2);

    expect(component.errorMessage()).toBe('');
    expect(component.movimientos()).toEqual(movimientos);
  });

  it('debe actualizar el listado al presionar Actualizar', () => {
    fixture.detectChanges();

    const boton = elemento().querySelector<HTMLButtonElement>(
      '.header-actions .btn-secondary',
    )!;

    boton.click();

    expect(
      movimientoStockServiceMock.getMovimientos,
    ).toHaveBeenCalledTimes(2);
  });

  it('debe conservar el listado cuando falla una actualización', () => {
    fixture.detectChanges();

    movimientoStockServiceMock.getMovimientos.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({ status: 500 }),
      ),
    );

    component.actualizarListado();
    fixture.detectChanges();

    expect(component.movimientos()).toEqual(movimientos);
    expect(component.errorMessage()).not.toBe('');

    expect(
      elemento().querySelectorAll('tbody tr').length,
    ).toBe(3);
  });

  it('debe iniciar con el formulario cerrado', () => {
    fixture.detectChanges();

    expect(component.mostrarFormulario()).toBe(false);
    expect(component.productos()).toEqual([]);
    expect(component.cargandoProductos()).toBe(false);
  });

  it('debe mostrar el botón Nuevo movimiento', () => {
    fixture.detectChanges();

    const boton = elemento().querySelector<HTMLButtonElement>(
      '.header-actions .btn-primary',
    )!;

    expect(boton).toBeTruthy();
    expect(boton.textContent).toContain('Nuevo movimiento');
    expect(boton.disabled).toBe(false);
  });

  it('debe abrir el formulario al presionar Nuevo movimiento', () => {
    fixture.detectChanges();

    const boton = elemento().querySelector<HTMLButtonElement>(
      '.header-actions .btn-primary',
    )!;

    boton.click();
    fixture.detectChanges();

    expect(component.mostrarFormulario()).toBe(true);

    expect(
      elemento().querySelector('.inventario-modal-container'),
    ).toBeTruthy();
  });

  it('debe solicitar los productos al abrir el formulario', () => {
    abrirModal();

    expect(
      movimientoStockServiceMock.obtenerProductosParaMovimiento,
    ).toHaveBeenCalledTimes(1);
  });

  it('debe cargar únicamente los productos activos', () => {
    abrirModal();

    expect(component.productos()).toEqual(
      productos.filter((producto) => producto.activo),
    );

    expect(component.productos()).toHaveLength(3);
  });

  it('debe incluir productos activos sin stock', () => {
    abrirModal();

    const producto = component.productos().find(
      (item) => item.id === 16,
    );

    expect(producto).toBeDefined();
    expect(producto?.stock).toBe(0);
  });

  it('debe conservar los productos con stock decimal', () => {
    abrirModal();

    const producto = component.productos().find(
      (item) => item.id === 7,
    );

    expect(producto?.stock).toBe(10.25);
    expect(producto?.permiteFracciones).toBe(true);
  });

  it('debe proporcionar los productos activos al formulario', () => {
    abrirModal();

    expect(formulario().productos()).toEqual(
      productos.filter((producto) => producto.activo),
    );
  });

  it('debe limpiar el mensaje de éxito al abrir el formulario', () => {
    fixture.detectChanges();

    component.successMessage.set('Movimiento anterior.');

    component.abrirFormulario();

    expect(component.successMessage()).toBe('');
  });

  it('debe impedir abrir el formulario mientras carga los movimientos', () => {
    const solicitud = new Subject<MovimientoStock[]>();

    movimientoStockServiceMock.getMovimientos.mockReturnValue(
      solicitud,
    );

    fixture.detectChanges();

    component.abrirFormulario();

    expect(component.mostrarFormulario()).toBe(false);

    expect(
      movimientoStockServiceMock.obtenerProductosParaMovimiento,
    ).not.toHaveBeenCalled();

    solicitud.next(movimientos);
    solicitud.complete();
  });

  it('debe impedir abrir dos veces el formulario', () => {
    abrirModal();

    component.abrirFormulario();

    expect(
      movimientoStockServiceMock.obtenerProductosParaMovimiento,
    ).toHaveBeenCalledTimes(1);

    expect(
      scrollStrategyMock.enable,
    ).toHaveBeenCalledTimes(1);
  });

  it('debe mostrar el estado de carga de productos', () => {
    const solicitud = new Subject<ProductoMovimientoStock[]>();

    movimientoStockServiceMock.obtenerProductosParaMovimiento
      .mockReturnValue(solicitud);

    abrirModal();

    expect(component.cargandoProductos()).toBe(true);

    expect(elemento().textContent).toContain(
      'Cargando productos disponibles...',
    );

    solicitud.next(productos);
    solicitud.complete();

    fixture.detectChanges();

    expect(component.cargandoProductos()).toBe(false);
  });

  it('debe impedir solicitudes simultáneas de productos', () => {
    const solicitud = new Subject<ProductoMovimientoStock[]>();

    movimientoStockServiceMock.obtenerProductosParaMovimiento
      .mockReturnValue(solicitud);

    abrirModal();

    component.cargarProductos();
    component.cargarProductos();

    expect(
      movimientoStockServiceMock.obtenerProductosParaMovimiento,
    ).toHaveBeenCalledTimes(1);

    solicitud.next(productos);
    solicitud.complete();
  });

  it('debe evitar cargar productos con el formulario cerrado', () => {
    fixture.detectChanges();

    component.cargarProductos();

    expect(
      movimientoStockServiceMock.obtenerProductosParaMovimiento,
    ).not.toHaveBeenCalled();
  });

  it('debe mostrar un mensaje cuando no hay productos disponibles', () => {
    movimientoStockServiceMock.obtenerProductosParaMovimiento
      .mockReturnValue(of([]));

    abrirModal();

    expect(component.productos()).toEqual([]);

    expect(elemento().textContent).toContain(
      'No hay productos activos disponibles.',
    );

    expect(
      elemento().querySelector(
        'app-movimiento-stock-formulario',
      ),
    ).toBeNull();
  });

  it('debe manejar errores de conexión al cargar productos', () => {
    movimientoStockServiceMock.obtenerProductosParaMovimiento
      .mockReturnValue(
        throwError(
          () => new HttpErrorResponse({ status: 0 }),
        ),
      );

    abrirModal();

    expect(component.errorProductos()).toBe(
      'No se pudo establecer conexión con el servidor.',
    );

    expect(component.cargandoProductos()).toBe(false);
  });

  it('debe manejar el error 401 al cargar productos', () => {
    movimientoStockServiceMock.obtenerProductosParaMovimiento
      .mockReturnValue(
        throwError(
          () => new HttpErrorResponse({ status: 401 }),
        ),
      );

    abrirModal();

    expect(component.errorProductos()).toBe(
      'Tu sesión ha expirado.',
    );

    expect(component.cargandoProductos()).toBe(false);
  });

  it('debe manejar el error 403 al cargar productos', () => {
    movimientoStockServiceMock.obtenerProductosParaMovimiento
      .mockReturnValue(
        throwError(
          () => new HttpErrorResponse({ status: 403 }),
        ),
      );

    abrirModal();

    expect(component.errorProductos()).toBe(
      'No tenés permisos para gestionar movimientos de stock.',
    );

    expect(component.cargandoProductos()).toBe(false);
  });

  it('debe manejar el error 429 al cargar productos', () => {
    movimientoStockServiceMock.obtenerProductosParaMovimiento
      .mockReturnValue(
        throwError(
          () => new HttpErrorResponse({ status: 429 }),
        ),
      );

    abrirModal();

    expect(component.errorProductos()).toBe(
      'Demasiadas solicitudes. Intentá nuevamente más tarde.',
    );

    expect(component.cargandoProductos()).toBe(false);
  });

  it('debe manejar el error 500 al cargar productos', () => {
    movimientoStockServiceMock.obtenerProductosParaMovimiento
      .mockReturnValue(
        throwError(
          () => new HttpErrorResponse({ status: 500 }),
        ),
      );

    abrirModal();

    expect(component.errorProductos()).toBe(
      'Ocurrió un error interno en el servidor.',
    );

    expect(component.cargandoProductos()).toBe(false);
  });

  it('debe manejar errores no contemplados al cargar productos', () => {
    movimientoStockServiceMock.obtenerProductosParaMovimiento
      .mockReturnValue(
        throwError(
          () => new HttpErrorResponse({ status: 418 }),
        ),
      );

    abrirModal();

    expect(component.errorProductos()).toBe(
      'No se pudo cargar el listado de productos.',
    );

    expect(component.cargandoProductos()).toBe(false);
  });

  it('debe mantener abierto el modal cuando falla la carga de productos', () => {
    movimientoStockServiceMock.obtenerProductosParaMovimiento
      .mockReturnValue(
        throwError(
          () => new HttpErrorResponse({ status: 500 }),
        ),
      );

    abrirModal();

    expect(component.mostrarFormulario()).toBe(true);
    expect(component.errorProductos()).not.toBe('');
    expect(component.cargandoProductos()).toBe(false);
  });

  it('debe permitir reintentar la carga de productos', () => {
    movimientoStockServiceMock.obtenerProductosParaMovimiento
      .mockReturnValueOnce(
        throwError(
          () => new HttpErrorResponse({ status: 500 }),
        ),
      );

    abrirModal();

    const boton = elemento().querySelector<HTMLButtonElement>(
      '.modal-productos-acciones .btn-primary',
    )!;

    boton.click();
    fixture.detectChanges();

    expect(
      movimientoStockServiceMock.obtenerProductosParaMovimiento,
    ).toHaveBeenCalledTimes(2);

    expect(component.errorProductos()).toBe('');
    expect(component.productos()).toHaveLength(3);
  });

  it('debe cerrar el formulario', () => {
    abrirModal();

    component.cerrarFormulario();
    fixture.detectChanges();

    expect(component.mostrarFormulario()).toBe(false);

    expect(
      elemento().querySelector('.inventario-modal-container'),
    ).toBeNull();
  });

  it('debe cerrar el modal cuando el formulario emite cancelar', () => {
    abrirModal();

    formulario().cancelar.emit();

    fixture.detectChanges();

    expect(component.mostrarFormulario()).toBe(false);
  });

  it('debe cerrar el modal mediante la tecla Escape', () => {
    abrirModal();

    escapeModal();

    expect(component.mostrarFormulario()).toBe(false);
  });

  it('debe impedir cerrar mediante Escape mientras se guarda', () => {
    abrirModal();

    formulario().isSaving.set(true);

    escapeModal();

    expect(component.mostrarFormulario()).toBe(true);
  });

  it('debe impedir cerrar directamente mientras se guarda', () => {
    abrirModal();

    formulario().isSaving.set(true);

    component.cerrarFormulario();

    expect(component.mostrarFormulario()).toBe(true);

    expect(
      scrollStrategyMock.disable,
    ).not.toHaveBeenCalled();
  });

  it('debe cancelar una solicitud pendiente al cerrar el modal', () => {
    const solicitud = new Subject<ProductoMovimientoStock[]>();

    movimientoStockServiceMock.obtenerProductosParaMovimiento
      .mockReturnValue(solicitud);

    abrirModal();

    component.cerrarFormulario();

    expect(component.cargandoProductos()).toBe(false);
    expect(component.mostrarFormulario()).toBe(false);

    solicitud.next(productos);
    solicitud.complete();

    expect(component.productos()).toEqual([]);
  });

  it('debe cerrar el modal mediante Escape durante la carga', () => {
    const solicitud = new Subject<ProductoMovimientoStock[]>();

    movimientoStockServiceMock.obtenerProductosParaMovimiento
      .mockReturnValue(solicitud);

    abrirModal();

    escapeModal();

    expect(component.mostrarFormulario()).toBe(false);
    expect(component.cargandoProductos()).toBe(false);
  });

  it('debe bloquear el desplazamiento al abrir el modal', () => {
    abrirModal();

    expect(
      scrollStrategyMock.enable,
    ).toHaveBeenCalledTimes(1);
  });

  it('debe restaurar el desplazamiento al cerrar el modal', () => {
    abrirModal();

    component.cerrarFormulario();

    expect(
      scrollStrategyMock.disable,
    ).toHaveBeenCalledTimes(1);
  });

  it('debe impedir actualizar el listado mientras el modal está abierto', () => {
    abrirModal();

    component.actualizarListado();

    expect(
      movimientoStockServiceMock.getMovimientos,
    ).toHaveBeenCalledTimes(1);
  });

  it('debe deshabilitar los botones principales mientras el modal está abierto', () => {
    abrirModal();

    const botones = elemento().querySelectorAll<HTMLButtonElement>(
      '.header-actions button',
    );

    expect(botones).toHaveLength(2);

    expect(
      Array.from(botones).every(
        (boton) => boton.disabled,
      ),
    ).toBe(true);
  });

  it('debe desactivar la interacción con el contenido de fondo', () => {
    abrirModal();

    const pagina = elemento().querySelector(
      '.inventario-page',
    )!;

    expect(pagina.hasAttribute('inert')).toBe(true);

    component.cerrarFormulario();
    fixture.detectChanges();

    expect(pagina.hasAttribute('inert')).toBe(false);
  });

  it('debe tener los atributos de accesibilidad del modal', () => {
    abrirModal();

    const modal = elemento().querySelector(
      '.inventario-modal-container',
    )!;

    expect(modal.getAttribute('role')).toBe('dialog');

    expect(
      modal.getAttribute('aria-modal'),
    ).toBe('true');

    expect(
      modal.getAttribute('aria-label'),
    ).toBe('Registrar movimiento de stock');
  });

  it('debe cerrar el formulario después de registrar un movimiento', () => {
    abrirModal();

    component.onMovimientoRegistrado(
      respuestaMovimiento,
    );

    expect(component.mostrarFormulario()).toBe(false);
  });

  it('debe mostrar el mensaje de éxito después del registro', () => {
    abrirModal();

    component.onMovimientoRegistrado(
      respuestaMovimiento,
    );

    expect(component.successMessage()).toBe(
      'Movimiento registrado correctamente.',
    );
  });

  it('debe actualizar automáticamente el listado después del registro', () => {
    abrirModal();

    component.onMovimientoRegistrado(
      respuestaMovimiento,
    );

    expect(
      movimientoStockServiceMock.getMovimientos,
    ).toHaveBeenCalledTimes(2);
  });

  it('debe limpiar los filtros después de registrar un movimiento', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('Makita');
    component.cambiarFiltroTipo('entradas');

    component.abrirFormulario();

    component.onMovimientoRegistrado(
      respuestaMovimiento,
    );

    expect(component.busqueda()).toBe('');
    expect(component.filtroTipo()).toBe('todos');
  });

  it('debe mostrar el nuevo movimiento en el listado actualizado', () => {
    abrirModal();

    const nuevoMovimiento: MovimientoStock = {
      id: 4,
      productoId: 32,
      nombreProducto: 'Amoladora angular Makita',
      tipo: TipoMovimiento.Entrada,
      cantidad: 5,
      observacion: 'Nueva entrada de mercadería',
      fechaMovimiento: '2026-12-04T17:00:00Z',
    };

    movimientoStockServiceMock.getMovimientos.mockReturnValue(
      of([nuevoMovimiento, ...movimientos]),
    );

    component.onMovimientoRegistrado(
      respuestaMovimiento,
    );

    fixture.detectChanges();

    expect(component.totalMovimientos()).toBe(4);
    expect(component.totalEntradas()).toBe(3);

    expect(component.movimientos()[0]).toEqual(
      nuevoMovimiento,
    );
  });

  it('debe reaccionar al evento movimientoRegistrado del formulario', () => {
    abrirModal();

    formulario().movimientoRegistrado.emit(
      respuestaMovimiento,
    );

    fixture.detectChanges();

    expect(component.mostrarFormulario()).toBe(false);

    expect(component.successMessage()).toBe(
      respuestaMovimiento.mensaje,
    );

    expect(
      movimientoStockServiceMock.getMovimientos,
    ).toHaveBeenCalledTimes(2);
  });

  it('debe consultar nuevamente los productos al reabrir el formulario', () => {
    abrirModal();

    component.cerrarFormulario();
    fixture.detectChanges();

    component.abrirFormulario();

    expect(
      movimientoStockServiceMock.obtenerProductosParaMovimiento,
    ).toHaveBeenCalledTimes(2);
  });

  it('debe liberar el bloqueo de desplazamiento al destruirse', () => {
    abrirModal();

    fixture.destroy();
    destruido = true;

    expect(
      scrollStrategyMock.disable,
    ).toHaveBeenCalled();
  });

  it('debe cancelar la carga de productos al destruirse', () => {
    const solicitud = new Subject<ProductoMovimientoStock[]>();

    movimientoStockServiceMock.obtenerProductosParaMovimiento
      .mockReturnValue(solicitud);

    abrirModal();

    expect(component.cargandoProductos()).toBe(true);

    fixture.destroy();
    destruido = true;

    expect(component.cargandoProductos()).toBe(false);

    solicitud.next(productos);
    solicitud.complete();

    expect(component.productos()).toEqual([]);
  });
});