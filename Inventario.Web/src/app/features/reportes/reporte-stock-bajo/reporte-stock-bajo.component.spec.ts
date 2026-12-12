import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';

import { signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';

import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { ReporteStockBajoComponent } from './reporte-stock-bajo.component';
import { ReporteService } from '../../../core/services/reporte.service';
import { AuthService } from '../../../core/services/auth.service';
import { Permisos } from '../../../core/constants/permisos.constants';

import {
  ReporteStockBajoDto,
} from '../../../models/reporte.model';

describe('ReporteStockBajoComponent', () => {
  let fixture: ComponentFixture<ReporteStockBajoComponent>;
  let component: ReporteStockBajoComponent;

  const permiso = signal(true);

  const reporteMock: ReporteStockBajoDto = {
    pagina: 1,
    tamanoPagina: 20,
    totalRegistros: 43,
    totalPaginas: 3,
    tienePaginaAnterior: false,
    tienePaginaSiguiente: true,
    productos: [
      {
        productoId: 16,
        nombre: 'Cinta aisladora',
        codigoSku: 'ELE-CIN-001',
        stock: 0,
        stockMinimo: 10,
        unidadMedidaId: 1,
        cantidadFaltante: 10,
        estado: 'Sin stock',
      },
      {
        productoId: 25,
        nombre: 'Disco de corte',
        codigoSku: 'HER-DIS-001',
        stock: 0,
        stockMinimo: 5,
        unidadMedidaId: null,
        cantidadFaltante: 5,
        estado: 'Sin stock',
      },
      {
        productoId: 7,
        nombre: 'Cable unipolar',
        codigoSku: 'ELE-CAB-001',
        stock: 2.625,
        stockMinimo: 10,
        unidadMedidaId: 2,
        cantidadFaltante: 7.375,
        estado: 'Stock bajo',
      },
      {
        productoId: 27,
        nombre: 'Tomacorriente doble',
        codigoSku: null,
        stock: 4,
        stockMinimo: 5,
        unidadMedidaId: 1,
        cantidadFaltante: 1,
        estado: 'Stock bajo',
      },
    ],
  };

  const segundaPaginaMock: ReporteStockBajoDto = {
    ...reporteMock,
    pagina: 2,
    tienePaginaAnterior: true,
    tienePaginaSiguiente: true,
  };

  const ultimaPaginaMock: ReporteStockBajoDto = {
    ...reporteMock,
    pagina: 3,
    tienePaginaAnterior: true,
    tienePaginaSiguiente: false,
    productos: reporteMock.productos.slice(0, 3),
  };

  const reporteVacioMock: ReporteStockBajoDto = {
    pagina: 1,
    tamanoPagina: 20,
    totalRegistros: 0,
    totalPaginas: 0,
    tienePaginaAnterior: false,
    tienePaginaSiguiente: false,
    productos: [],
  };

  const reporteServiceMock = {
    getReporteStockBajo: vi.fn(),
  };

  const authServiceMock = {
    hasPermission: vi.fn(
      (codigo: string) =>
        codigo === Permisos.ReportesVer && permiso(),
    ),
  };

  function iniciar(): void {
    fixture.detectChanges();
  }

  function textoPantalla(): string {
    return fixture.nativeElement.textContent;
  }

  function consultarSegundaPagina(): void {
    reporteServiceMock.getReporteStockBajo
      .mockReturnValue(of(segundaPaginaMock));

    component.paginaSiguiente();
  }

  function consultarUltimaPagina(): void {
    reporteServiceMock.getReporteStockBajo
      .mockReturnValue(of(ultimaPaginaMock));

    component.ultimaPagina();
  }

  beforeEach(async () => {
    permiso.set(true);

    vi.clearAllMocks();

    reporteServiceMock.getReporteStockBajo
      .mockReset()
      .mockReturnValue(of(reporteMock));

    await TestBed.configureTestingModule({
      imports: [ReporteStockBajoComponent],
      providers: [
        {
          provide: ReporteService,
          useValue: reporteServiceMock,
        },
        {
          provide: AuthService,
          useValue: authServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(
      ReporteStockBajoComponent,
    );

    component = fixture.componentInstance;
  });

  describe('Inicialización', () => {
    it('debe crear el componente', () => {
      iniciar();

      expect(component).toBeTruthy();
    });

    it('debe iniciar en la primera página', () => {
      expect(component.paginaActual()).toBe(1);
    });

    it('debe establecer veinte registros por defecto', () => {
      expect(component.tamanoPagina()).toBe(20);
    });

    it('debe tener las cuatro opciones de tamaño', () => {
      expect(component.opcionesTamanoPagina)
        .toEqual([10, 20, 50, 100]);
    });

    it('debe consultar el reporte inicialmente', () => {
      iniciar();

      expect(
        reporteServiceMock.getReporteStockBajo,
      ).toHaveBeenCalledTimes(1);
    });

    it('debe enviar los filtros iniciales', () => {
      iniciar();

      expect(
        reporteServiceMock.getReporteStockBajo,
      ).toHaveBeenCalledWith({
        pagina: 1,
        tamanoPagina: 20,
      });
    });

    it('debe almacenar el resultado recibido', () => {
      iniciar();

      expect(component.resultado()).toEqual(
        reporteMock,
      );
    });

    it('debe finalizar la carga inicial', () => {
      iniciar();

      expect(component.isLoading()).toBe(false);
    });

    it('debe iniciar sin mensajes de error', () => {
      iniciar();

      expect(component.errorMessage()).toBe('');
    });
  });

  describe('Permisos', () => {
    it('debe comprobar el permiso correspondiente', () => {
      iniciar();

      expect(authServiceMock.hasPermission)
        .toHaveBeenCalledWith(Permisos.ReportesVer);
    });

    it('debe reconocer la ausencia de permiso', () => {
      permiso.set(false);

      iniciar();

      expect(component.puedeVerReportes()).toBe(false);
    });

    it('no debe consultar el reporte sin permiso', () => {
      permiso.set(false);

      iniciar();

      expect(
        reporteServiceMock.getReporteStockBajo,
      ).not.toHaveBeenCalled();
    });

    it('debe mostrar el mensaje de acceso denegado', () => {
      permiso.set(false);

      iniciar();

      expect(textoPantalla()).toContain(
        'No tenés permisos para consultar este reporte.',
      );
    });

    it('debe ocultar los resultados sin permiso', () => {
      iniciar();

      permiso.set(false);
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.stats-grid'),
      ).toBeNull();
    });

    it('no debe actualizar el reporte sin permiso', () => {
      iniciar();

      vi.clearAllMocks();
      permiso.set(false);

      component.actualizarReporte();

      expect(
        reporteServiceMock.getReporteStockBajo,
      ).not.toHaveBeenCalled();
    });

    it('no debe cambiar de página sin permiso', () => {
      iniciar();

      permiso.set(false);

      component.paginaSiguiente();

      expect(component.paginaActual()).toBe(1);
    });

    it('no debe cambiar el tamaño sin permiso', () => {
      iniciar();

      permiso.set(false);

      component.cambiarTamanoPagina(50);

      expect(component.tamanoPagina()).toBe(20);
    });
  });

  describe('Indicadores', () => {
    beforeEach(() => {
      iniciar();
    });

    it('debe obtener los productos de la página', () => {
      expect(component.productos())
        .toEqual(reporteMock.productos);
    });

    it('debe obtener el total general de registros', () => {
      expect(component.totalRegistros()).toBe(43);
    });

    it('debe obtener el total de páginas', () => {
      expect(component.totalPaginas()).toBe(3);
    });

    it('debe contar los productos sin stock de la página', () => {
      expect(component.productosSinStock()).toBe(2);
    });

    it('debe contar los productos con stock bajo de la página', () => {
      expect(component.productosStockBajo()).toBe(2);
    });

    it('debe reconocer que existen productos', () => {
      expect(component.hayProductos()).toBe(true);
    });

    it('debe conservar el orden del servidor', () => {
      expect(
        component.productos().map(
          producto => producto.productoId,
        ),
      ).toEqual([16, 25, 7, 27]);
    });

    it('debe conservar el stock fraccionario', () => {
      expect(component.productos()[2].stock)
        .toBe(2.625);
    });

    it('debe conservar cantidades faltantes fraccionarias', () => {
      expect(
        component.productos()[2].cantidadFaltante,
      ).toBe(7.375);
    });

    it('debe conservar productos sin SKU', () => {
      expect(component.productos()[3].codigoSku)
        .toBeNull();
    });
  });

  describe('Paginación', () => {
    beforeEach(() => {
      iniciar();

      vi.clearAllMocks();
    });

    it('debe indicar el registro inicial', () => {
      expect(component.registroInicial()).toBe(1);
    });

    it('debe indicar el registro final recibido', () => {
      expect(component.registroFinal()).toBe(4);
    });

    it('no debe permitir retroceder desde la primera página', () => {
      expect(
        component.tienePaginaAnterior(),
      ).toBe(false);
    });

    it('debe permitir avanzar desde la primera página', () => {
      expect(
        component.tienePaginaSiguiente(),
      ).toBe(true);
    });

    it('debe avanzar a la segunda página', () => {
      consultarSegundaPagina();

      expect(component.paginaActual()).toBe(2);
    });

    it('debe solicitar la segunda página al servidor', () => {
      consultarSegundaPagina();

      expect(
        reporteServiceMock.getReporteStockBajo,
      ).toHaveBeenCalledWith({
        pagina: 2,
        tamanoPagina: 20,
      });
    });

    it('debe calcular el primer registro de la segunda página', () => {
      consultarSegundaPagina();

      expect(component.registroInicial()).toBe(21);
    });

    it('debe calcular el último registro recibido de la segunda página', () => {
      consultarSegundaPagina();

      expect(component.registroFinal()).toBe(24);
    });

    it('debe permitir retroceder desde la segunda página', () => {
      consultarSegundaPagina();

      expect(
        component.tienePaginaAnterior(),
      ).toBe(true);
    });

    it('debe retroceder a la primera página', () => {
      consultarSegundaPagina();

      reporteServiceMock.getReporteStockBajo
        .mockReturnValue(of(reporteMock));

      component.paginaAnterior();

      expect(component.paginaActual()).toBe(1);
    });

    it('debe navegar a la última página', () => {
      consultarUltimaPagina();

      expect(component.paginaActual()).toBe(3);
    });

    it('debe calcular el último registro general', () => {
      consultarUltimaPagina();

      expect(component.registroFinal()).toBe(43);
    });

    it('no debe avanzar desde la última página', () => {
      consultarUltimaPagina();

      expect(
        component.tienePaginaSiguiente(),
      ).toBe(false);
    });

    it('debe navegar a la primera página', () => {
      consultarUltimaPagina();

      reporteServiceMock.getReporteStockBajo
        .mockReturnValue(of(reporteMock));

      component.primeraPagina();

      expect(component.paginaActual()).toBe(1);
    });

    it.each([0, -1, 4, 1.5, NaN, Infinity])(
      'debe rechazar la página inválida %s',
      pagina => {
        component.irAPagina(pagina);

        expect(component.paginaActual()).toBe(1);

        expect(
          reporteServiceMock.getReporteStockBajo,
        ).not.toHaveBeenCalled();
      },
    );

    it('no debe consultar nuevamente la página actual', () => {
      component.irAPagina(1);

      expect(
        reporteServiceMock.getReporteStockBajo,
      ).not.toHaveBeenCalled();
    });

    it('no debe consultar una página anterior inexistente', () => {
      component.paginaAnterior();

      expect(
        reporteServiceMock.getReporteStockBajo,
      ).not.toHaveBeenCalled();
    });

    it('no debe consultar una página siguiente inexistente', () => {
      consultarUltimaPagina();

      vi.clearAllMocks();

      component.paginaSiguiente();

      expect(
        reporteServiceMock.getReporteStockBajo,
      ).not.toHaveBeenCalled();
    });

    it('debe actualizar manteniendo la página actual', () => {
      consultarSegundaPagina();

      vi.clearAllMocks();

      component.actualizarReporte();

      expect(
        reporteServiceMock.getReporteStockBajo,
      ).toHaveBeenCalledWith({
        pagina: 2,
        tamanoPagina: 20,
      });
    });

    it('debe corregir una página que dejó de existir', () => {
      consultarUltimaPagina();

      const paginaFueraDeRango: ReporteStockBajoDto = {
        ...reporteMock,
        pagina: 3,
        totalRegistros: 5,
        totalPaginas: 1,
        productos: [],
        tienePaginaAnterior: true,
        tienePaginaSiguiente: false,
      };

      const paginaCorregida: ReporteStockBajoDto = {
        ...reporteMock,
        pagina: 1,
        totalRegistros: 5,
        totalPaginas: 1,
        tienePaginaSiguiente: false,
      };

      reporteServiceMock.getReporteStockBajo
        .mockReturnValueOnce(of(paginaFueraDeRango))
        .mockReturnValueOnce(of(paginaCorregida));

      component.actualizarReporte();

      expect(component.paginaActual()).toBe(1);

      expect(
        reporteServiceMock.getReporteStockBajo,
      ).toHaveBeenLastCalledWith({
        pagina: 1,
        tamanoPagina: 20,
      });
    });

    it('debe regresar a la primera página cuando el reporte queda vacío', () => {
      consultarUltimaPagina();

      reporteServiceMock.getReporteStockBajo
        .mockReturnValue(
          of({
            ...reporteVacioMock,
            pagina: 3,
          }),
        );

      component.actualizarReporte();

      expect(component.paginaActual()).toBe(1);
      expect(component.totalRegistros()).toBe(0);
    });
  });

  describe('Tamaño de página', () => {
    beforeEach(() => {
      iniciar();

      vi.clearAllMocks();
    });

    it.each([10, 50, 100])(
      'debe aceptar el tamaño %i',
      tamano => {
        reporteServiceMock.getReporteStockBajo
          .mockReturnValue(
            of({
              ...reporteMock,
              tamanoPagina: tamano,
              totalPaginas: Math.ceil(43 / tamano),
            }),
          );

        component.cambiarTamanoPagina(tamano);

        expect(component.tamanoPagina()).toBe(tamano);

        expect(
          reporteServiceMock.getReporteStockBajo,
        ).toHaveBeenCalledWith({
          pagina: 1,
          tamanoPagina: tamano,
        });
      },
    );

    it.each([0, -1, 5, 101, 1.5, NaN])(
      'debe rechazar el tamaño inválido %s',
      tamano => {
        component.cambiarTamanoPagina(tamano);

        expect(component.tamanoPagina()).toBe(20);

        expect(
          reporteServiceMock.getReporteStockBajo,
        ).not.toHaveBeenCalled();
      },
    );

    it('no debe consultar si el tamaño no cambia', () => {
      component.cambiarTamanoPagina(20);

      expect(
        reporteServiceMock.getReporteStockBajo,
      ).not.toHaveBeenCalled();
    });

    it('debe regresar a la primera página al cambiar el tamaño', () => {
      consultarSegundaPagina();

      reporteServiceMock.getReporteStockBajo
        .mockReturnValue(
          of({
            ...reporteMock,
            pagina: 1,
            tamanoPagina: 50,
            totalPaginas: 1,
            tienePaginaSiguiente: false,
          }),
        );

      component.cambiarTamanoPagina(50);

      expect(component.paginaActual()).toBe(1);
      expect(component.tamanoPagina()).toBe(50);
    });
  });

  describe('Estado de carga', () => {
    let respuesta: Subject<ReporteStockBajoDto>;

    beforeEach(() => {
      respuesta = new Subject<ReporteStockBajoDto>();

      reporteServiceMock.getReporteStockBajo
        .mockReturnValue(respuesta.asObservable());

      iniciar();
    });

    it('debe activar el estado de carga', () => {
      expect(component.isLoading()).toBe(true);
    });

    it('no debe duplicar solicitudes', () => {
      component.cargarReporte();

      expect(
        reporteServiceMock.getReporteStockBajo,
      ).toHaveBeenCalledTimes(1);
    });

    it('no debe actualizar durante la carga', () => {
      component.actualizarReporte();

      expect(
        reporteServiceMock.getReporteStockBajo,
      ).toHaveBeenCalledTimes(1);
    });

    it('no debe cambiar el tamaño durante la carga', () => {
      component.cambiarTamanoPagina(50);

      expect(component.tamanoPagina()).toBe(20);
    });

    it('no debe navegar durante la carga', () => {
      component.irAPagina(2);

      expect(component.paginaActual()).toBe(1);
    });

    it('debe mostrar el mensaje de carga', () => {
      expect(textoPantalla()).toContain(
        'Consultando estado del inventario...',
      );
    });

    it('debe deshabilitar el botón Actualizar', () => {
      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '.button-secondary',
        );

      expect(boton.disabled).toBe(true);
    });

    it('debe finalizar la carga al completar la solicitud', () => {
      respuesta.next(reporteMock);
      respuesta.complete();

      expect(component.isLoading()).toBe(false);
    });

    it('debe almacenar los productos recibidos', () => {
      respuesta.next(reporteMock);
      respuesta.complete();

      expect(component.productos()).toHaveLength(4);
    });

    it('debe cancelar la suscripción al destruirse', () => {
      fixture.destroy();

      expect(respuesta.observed).toBe(false);
    });

    it('debe bloquear la navegación anterior durante la carga', () => {
      expect(
        component.tienePaginaAnterior(),
      ).toBe(false);
    });

    it('debe bloquear la navegación siguiente durante la carga', () => {
      expect(
        component.tienePaginaSiguiente(),
      ).toBe(false);
    });
  });

  describe('Gestión de errores', () => {
    const errores = [
      [
        0,
        'No se pudo establecer conexión con el servidor.',
      ],
      [
        400,
        'Los filtros seleccionados no son válidos.',
      ],
      [
        401,
        'Tu sesión ha expirado.',
      ],
      [
        403,
        'No tenés permisos para consultar reportes.',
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
        'No se pudo generar el reporte de stock bajo.',
      ],
    ] as const;

    it.each(errores)(
      'debe manejar el error HTTP %i',
      (status, mensaje) => {
        reporteServiceMock.getReporteStockBajo
          .mockReturnValue(
            throwError(
              () => new HttpErrorResponse({ status }),
            ),
          );

        iniciar();

        expect(component.errorMessage()).toBe(mensaje);
        expect(component.isLoading()).toBe(false);
      },
    );

    it('debe mostrar mensajes personalizados del servidor', () => {
      reporteServiceMock.getReporteStockBajo
        .mockReturnValue(
          throwError(
            () => new HttpErrorResponse({
              status: 400,
              error: 'Página incorrecta.',
            }),
          ),
        );

      iniciar();

      expect(component.errorMessage())
        .toBe('Página incorrecta.');
    });

    it('debe limpiar los resultados anteriores ante un error', () => {
      iniciar();

      reporteServiceMock.getReporteStockBajo
        .mockReturnValue(
          throwError(
            () => new HttpErrorResponse({
              status: 500,
            }),
          ),
        );

      component.actualizarReporte();

      expect(component.resultado()).toBeNull();
    });

    it('debe permitir reintentar luego de un error', () => {
      reporteServiceMock.getReporteStockBajo
        .mockReturnValueOnce(
          throwError(
            () => new HttpErrorResponse({
              status: 500,
            }),
          ),
        );

      iniciar();

      component.actualizarReporte();

      expect(component.errorMessage()).toBe('');
      expect(component.resultado()).toEqual(reporteMock);
    });

    it('debe cerrar el mensaje de error', () => {
      iniciar();

      component.errorMessage.set('Error');
      component.cerrarMensajeError();

      expect(component.errorMessage()).toBe('');
    });

    it('debe bloquear la navegación cuando existe un error', () => {
      iniciar();

      component.errorMessage.set('Error');

      expect(
        component.tienePaginaSiguiente(),
      ).toBe(false);
    });
  });

  describe('Resultados vacíos', () => {
    beforeEach(() => {
      reporteServiceMock.getReporteStockBajo
        .mockReturnValue(of(reporteVacioMock));

      iniciar();
    });

    it('debe devolver un listado vacío', () => {
      expect(component.productos()).toEqual([]);
    });

    it('debe mostrar cero registros', () => {
      expect(component.totalRegistros()).toBe(0);
    });

    it('debe mostrar cero páginas', () => {
      expect(component.totalPaginas()).toBe(0);
    });

    it('debe mostrar cero productos sin stock', () => {
      expect(component.productosSinStock()).toBe(0);
    });

    it('debe mostrar cero productos con stock bajo', () => {
      expect(component.productosStockBajo()).toBe(0);
    });

    it('debe devolver cero como registro inicial', () => {
      expect(component.registroInicial()).toBe(0);
    });

    it('debe devolver cero como registro final', () => {
      expect(component.registroFinal()).toBe(0);
    });

    it('debe reconocer que no hay productos afectados', () => {
      expect(component.hayProductos()).toBe(false);
    });

    it('debe deshabilitar la navegación anterior', () => {
      expect(
        component.tienePaginaAnterior(),
      ).toBe(false);
    });

    it('debe deshabilitar la navegación siguiente', () => {
      expect(
        component.tienePaginaSiguiente(),
      ).toBe(false);
    });

    it('debe mostrar el mensaje de inventario al día', () => {
      expect(textoPantalla()).toContain(
        'Inventario al día',
      );
    });

    it('debe mostrar la alerta de inventario correcto', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.alert-success',
        ),
      ).toBeTruthy();
    });
  });

  describe('Cálculo del nivel de stock', () => {
    it.each([
      [0, 10, 0],
      [5, 10, 50],
      [10, 10, 100],
      [15, 10, 100],
      [-5, 10, 0],
      [0, 0, 0],
      [5, 0, 100],
      [2.625, 10, 26.25],
    ])(
      'debe calcular el nivel para stock %s y mínimo %s',
      (stock, minimo, esperado) => {
        expect(
          component.calcularPorcentajeStock(
            stock,
            minimo,
          ),
        ).toBeCloseTo(esperado, 3);
      },
    );
  });

  describe('Formateo', () => {
    it.each([
      [0, '0'],
      [10, '10'],
      [2.625, '2,625'],
      [7.375, '7,375'],
      [1500, '1.500'],
      [850.5, '850,5'],
    ] as const)(
      'debe formatear la cantidad %s',
      (valor, esperado) => {
        expect(
          component.formatearCantidad(valor),
        ).toBe(esperado);
      },
    );
  });

  describe('Interfaz', () => {
    beforeEach(async () => {
      iniciar();

      await fixture.whenStable();
    });

    it('debe mostrar el encabezado del reporte', () => {
      expect(textoPantalla()).toContain(
        'Estado del inventario',
      );
    });

    it('debe mostrar los tres indicadores', () => {
      expect(
        fixture.nativeElement.querySelectorAll(
          '.stat-card',
        ).length,
      ).toBe(3);
    });

    it('debe mostrar el total general de registros', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.stat-total strong',
        ).textContent.trim(),
      ).toBe('43');
    });

    it('debe mostrar los productos sin stock de la página', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.stat-empty strong',
        ).textContent.trim(),
      ).toBe('2');
    });

    it('debe mostrar los productos con stock bajo de la página', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.stat-low strong',
        ).textContent.trim(),
      ).toBe('2');
    });

    it('debe aclarar que los indicadores corresponden a la página', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.stat-empty small',
        ).textContent.trim(),
      ).toBe('En esta página');
    });

    it('debe mostrar las cuatro filas recibidas', () => {
      expect(
        fixture.nativeElement.querySelectorAll(
          'tbody tr',
        ).length,
      ).toBe(4);
    });

    it('debe identificar los productos sin stock', () => {
      expect(
        fixture.nativeElement.querySelectorAll(
          '.status-empty',
        ).length,
      ).toBe(2);
    });

    it('debe identificar los productos con stock bajo', () => {
      expect(
        fixture.nativeElement.querySelectorAll(
          '.status-low',
        ).length,
      ).toBe(2);
    });

    it('debe mostrar las barras de nivel de stock', () => {
      expect(
        fixture.nativeElement.querySelectorAll(
          '.stock-bar',
        ).length,
      ).toBe(4);
    });

    it('debe mostrar el stock fraccionario', () => {
      expect(textoPantalla()).toContain('2,625');
    });

    it('debe mostrar la cantidad faltante fraccionaria', () => {
      expect(textoPantalla()).toContain('7,375');
    });

    it('debe mostrar el texto Sin SKU', () => {
      expect(textoPantalla()).toContain('Sin SKU');
    });

    it('debe mostrar las opciones de tamaño de página', () => {
      expect(
        fixture.nativeElement.querySelectorAll(
          '#stock-tamano-pagina option',
        ).length,
      ).toBe(4);
    });

    it('debe mostrar la página actual', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.page-indicator',
        ).textContent.replace(/\s+/g, ' ').trim(),
      ).toBe('Página 1 de 3');
    });

    it('debe deshabilitar el botón Primera página', () => {
      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '[aria-label="Primera página"]',
        );

      expect(boton.disabled).toBe(true);
    });

    it('debe deshabilitar el botón Página anterior', () => {
      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '[aria-label="Página anterior"]',
        );

      expect(boton.disabled).toBe(true);
    });

    it('debe habilitar el botón Página siguiente', () => {
      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '[aria-label="Página siguiente"]',
        );

      expect(boton.disabled).toBe(false);
    });

    it('debe habilitar el botón Última página', () => {
      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '[aria-label="Última página"]',
        );

      expect(boton.disabled).toBe(false);
    });

    it('debe actualizar mediante el botón correspondiente', () => {
      vi.clearAllMocks();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '.button-secondary',
        );

      boton.click();

      expect(
        reporteServiceMock.getReporteStockBajo,
      ).toHaveBeenCalledTimes(1);
    });

    it('debe avanzar mediante el botón Página siguiente', () => {
      reporteServiceMock.getReporteStockBajo
        .mockReturnValue(of(segundaPaginaMock));

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '[aria-label="Página siguiente"]',
        );

      boton.click();

      expect(component.paginaActual()).toBe(2);
    });

    it('debe retroceder mediante el botón Página anterior', () => {
      consultarSegundaPagina();

      fixture.detectChanges();

      reporteServiceMock.getReporteStockBajo
        .mockReturnValue(of(reporteMock));

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '[aria-label="Página anterior"]',
        );

      boton.click();

      expect(component.paginaActual()).toBe(1);
    });

    it('debe navegar mediante el botón Última página', () => {
      reporteServiceMock.getReporteStockBajo
        .mockReturnValue(of(ultimaPaginaMock));

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '[aria-label="Última página"]',
        );

      boton.click();

      expect(component.paginaActual()).toBe(3);
    });

    it('debe mostrar el mensaje de error', () => {
      component.errorMessage.set('Error de prueba');

      fixture.detectChanges();

      expect(textoPantalla()).toContain(
        'Error de prueba',
      );
    });

    it('debe cerrar el mensaje de error mediante el botón', () => {
      component.errorMessage.set('Error de prueba');

      fixture.detectChanges();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '.alert-close',
        );

      boton.click();

      expect(component.errorMessage()).toBe('');
    });
  });
});