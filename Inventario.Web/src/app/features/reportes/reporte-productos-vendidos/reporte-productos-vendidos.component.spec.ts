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

import { ReporteProductosVendidosComponent } from './reporte-productos-vendidos.component';
import { ReporteService } from '../../../core/services/reporte.service';
import { AuthService } from '../../../core/services/auth.service';
import { Permisos } from '../../../core/constants/permisos.constants';

import {
  ReporteProductosMasVendidosDto,
} from '../../../models/reporte.model';

describe('ReporteProductosVendidosComponent', () => {
  let fixture: ComponentFixture<ReporteProductosVendidosComponent>;
  let component: ReporteProductosVendidosComponent;

  const permiso = signal(true);

  const reporteMock: ReporteProductosMasVendidosDto = {
    desde: '2026-12-01T00:00:00Z',
    hasta: '2026-12-13T00:00:00Z',
    limite: 10,
    cantidadProductos: 3,
    productos: [
      {
        productoId: 17,
        nombre: 'Tornillo hexagonal',
        codigoSku: 'TOR-HEX-001',
        cantidadVendida: 100,
        totalVendido: 35000,
        cantidadVentas: 5,
      },
      {
        productoId: 7,
        nombre: 'Cable unipolar',
        codigoSku: 'ELE-CAB-001',
        cantidadVendida: 25.625,
        totalVendido: 21794.06,
        cantidadVentas: 3,
      },
      {
        productoId: 22,
        nombre: 'Alicate de corte',
        codigoSku: null,
        cantidadVendida: 2,
        totalVendido: 28400,
        cantidadVentas: 1,
      },
    ],
  };

  const reporteServiceMock = {
    getProductosMasVendidos: vi.fn(),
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

  function establecerPeriodo(
    desde: string,
    hasta: string,
  ): void {
    component.actualizarDesde(desde);
    component.actualizarHasta(hasta);
  }

  function textoPantalla(): string {
    return fixture.nativeElement.textContent;
  }

  beforeEach(async () => {
    permiso.set(true);

    vi.clearAllMocks();

    reporteServiceMock.getProductosMasVendidos
      .mockReset()
      .mockReturnValue(of(reporteMock));

    await TestBed.configureTestingModule({
      imports: [ReporteProductosVendidosComponent],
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
      ReporteProductosVendidosComponent,
    );

    component = fixture.componentInstance;
  });

  describe('Inicialización', () => {
    it('debe crear el componente', () => {
      iniciar();

      expect(component).toBeTruthy();
    });

    it('debe establecer un límite predeterminado de diez productos', () => {
      iniciar();

      expect(component.limite()).toBe(10);
    });

    it('debe tener cuatro opciones de límite', () => {
      expect(component.opcionesLimite)
        .toEqual([10, 20, 50, 100]);
    });

    it('debe establecer un período de treinta días', () => {
      iniciar();

      const desde = new Date(component.desde());
      const hasta = new Date(component.hasta());

      expect(
        (hasta.getTime() - desde.getTime()) /
          86400000 + 1,
      ).toBe(30);
    });

    it('debe consultar el ranking inicialmente', () => {
      iniciar();

      expect(
        reporteServiceMock.getProductosMasVendidos,
      ).toHaveBeenCalledTimes(1);
    });

    it('debe almacenar el resultado recibido', () => {
      iniciar();

      expect(component.resultado()).toEqual(reporteMock);
    });

    it('debe finalizar la carga inicial', () => {
      iniciar();

      expect(component.isLoading()).toBe(false);
    });
  });

  describe('Permisos', () => {
    it('debe comprobar el permiso correspondiente', () => {
      iniciar();

      expect(authServiceMock.hasPermission)
        .toHaveBeenCalledWith(Permisos.ReportesVer);
    });

    it('debe reconocer la ausencia del permiso', () => {
      permiso.set(false);

      iniciar();

      expect(component.puedeVerReportes()).toBe(false);
    });

    it('no debe consultar sin permiso', () => {
      permiso.set(false);

      iniciar();

      expect(
        reporteServiceMock.getProductosMasVendidos,
      ).not.toHaveBeenCalled();
    });

    it('debe ocultar los filtros sin permiso', () => {
      permiso.set(false);

      iniciar();

      expect(
        fixture.nativeElement.querySelector('.filter-form'),
      ).toBeNull();
    });

    it('debe mostrar el mensaje de acceso denegado', () => {
      permiso.set(false);

      iniciar();

      expect(textoPantalla()).toContain(
        'No tenés permisos para consultar este reporte.',
      );
    });

    it('debe ocultar los resultados al perder el permiso', () => {
      iniciar();

      permiso.set(false);
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.stats-grid'),
      ).toBeNull();
    });
  });

  describe('Indicadores', () => {
    beforeEach(() => {
      iniciar();
    });

    it('debe obtener los productos', () => {
      expect(component.productos())
        .toEqual(reporteMock.productos);
    });

    it('debe obtener la cantidad de productos', () => {
      expect(component.cantidadProductos()).toBe(3);
    });

    it('debe reconocer la existencia de productos', () => {
      expect(component.hayProductos()).toBe(true);
    });

    it('debe calcular el importe total del ranking', () => {
      expect(component.totalVendido())
        .toBeCloseTo(85194.06, 2);
    });

    it('debe identificar el producto líder', () => {
      expect(component.productoLider())
        .toEqual(reporteMock.productos[0]);
    });

    it('debe obtener la cantidad máxima vendida', () => {
      expect(component.cantidadMaxima()).toBe(100);
    });

    it('debe conservar el orden del ranking del servidor', () => {
      expect(
        component.productos().map(
          producto => producto.productoId,
        ),
      ).toEqual([17, 7, 22]);
    });

    it('debe conservar cantidades fraccionarias', () => {
      expect(
        component.productos()[1].cantidadVendida,
      ).toBe(25.625);
    });

    it('debe conservar los productos sin SKU', () => {
      expect(
        component.productos()[2].codigoSku,
      ).toBeNull();
    });
  });

  describe('Gráfico', () => {
    it('debe generar tres barras', () => {
      iniciar();

      expect(component.productosGrafico())
        .toHaveLength(3);
    });

    it('debe asignar posiciones consecutivas', () => {
      iniciar();

      expect(
        component.productosGrafico().map(
          producto => producto.posicion,
        ),
      ).toEqual([1, 2, 3]);
    });

    it('debe asignar el cien por ciento al producto líder', () => {
      iniciar();

      expect(
        component.productosGrafico()[0].porcentaje,
      ).toBe(100);
    });

    it('debe calcular porcentajes para cantidades fraccionarias', () => {
      iniciar();

      expect(
        component.productosGrafico()[1].porcentaje,
      ).toBeCloseTo(25.625, 3);
    });

    it('debe calcular el porcentaje del último producto', () => {
      iniciar();

      expect(
        component.productosGrafico()[2].porcentaje,
      ).toBe(2);
    });

    it('debe limitar el gráfico a diez productos', () => {
      const productos = Array.from(
        { length: 20 },
        (_, indice) => ({
          ...reporteMock.productos[0],
          productoId: indice + 1,
          cantidadVendida: 100 - indice,
        }),
      );

      reporteServiceMock.getProductosMasVendidos
        .mockReturnValue(
          of({
            ...reporteMock,
            limite: 20,
            cantidadProductos: 20,
            productos,
          }),
        );

      iniciar();

      expect(component.productosGrafico())
        .toHaveLength(10);

      expect(component.productos())
        .toHaveLength(20);
    });

    it('debe evitar la división por cero', () => {
      reporteServiceMock.getProductosMasVendidos
        .mockReturnValue(
          of({
            ...reporteMock,
            productos: [
              {
                ...reporteMock.productos[0],
                cantidadVendida: 0,
              },
            ],
          }),
        );

      iniciar();

      expect(
        component.productosGrafico()[0].porcentaje,
      ).toBe(0);
    });

    it('no debe modificar los productos originales', () => {
      iniciar();

      component.productosGrafico();

      expect(reporteMock.productos[0])
        .not.toHaveProperty('porcentaje');

      expect(reporteMock.productos[0])
        .not.toHaveProperty('posicion');
    });
  });

  describe('Filtros', () => {
    beforeEach(() => {
      iniciar();
      vi.clearAllMocks();
    });

    it('debe actualizar la fecha inicial', () => {
      component.actualizarDesde('2026-12-01');

      expect(component.desde()).toBe('2026-12-01');
    });

    it('debe actualizar la fecha final', () => {
      component.actualizarHasta('2026-12-12');

      expect(component.hasta()).toBe('2026-12-12');
    });

    it.each([10, 20, 50, 100])(
      'debe aceptar el límite %i',
      limite => {
        component.actualizarLimite(limite);

        expect(component.limite()).toBe(limite);
      },
    );

    it.each([0, -1, 5, 101, 1.5, NaN])(
      'debe rechazar el límite %s',
      limite => {
        component.actualizarLimite(limite);

        expect(component.limite()).toBe(10);
      },
    );

    it('debe enviar los filtros seleccionados', () => {
      establecerPeriodo('2026-12-01', '2026-12-12');
      component.actualizarLimite(50);

      component.consultarReporte();

      expect(
        reporteServiceMock.getProductosMasVendidos,
      ).toHaveBeenCalledWith({
        desde: '2026-12-01T00:00:00.000Z',
        hasta: '2026-12-13T00:00:00.000Z',
        limite: 50,
      });
    });

    it('debe incluir el último día del período', () => {
      establecerPeriodo('2026-12-01', '2026-12-31');

      component.consultarReporte();

      expect(
        reporteServiceMock.getProductosMasVendidos,
      ).toHaveBeenCalledWith({
        desde: '2026-12-01T00:00:00.000Z',
        hasta: '2027-01-01T00:00:00.000Z',
        limite: 10,
      });
    });

    it('debe permitir consultar un único día', () => {
      establecerPeriodo('2026-12-12', '2026-12-12');

      component.consultarReporte();

      expect(
        reporteServiceMock.getProductosMasVendidos,
      ).toHaveBeenCalledWith({
        desde: '2026-12-12T00:00:00.000Z',
        hasta: '2026-12-13T00:00:00.000Z',
        limite: 10,
      });
    });

    it.each([
      ['', '2026-12-12'],
      ['2026-12-01', ''],
      ['incorrecta', '2026-12-12'],
      ['2026-12-01', 'incorrecta'],
      ['2026-02-30', '2026-03-10'],
      ['2026-12-12', '2026-12-01'],
      ['0000-01-01', '0000-01-01'],
      ['9999-12-31', '9999-12-31'],
    ])(
      'debe rechazar el período %s al %s',
      (desde, hasta) => {
        establecerPeriodo(desde, hasta);

        component.consultarReporte();

        expect(component.errorValidacion())
          .not.toBe('');

        expect(
          reporteServiceMock.getProductosMasVendidos,
        ).not.toHaveBeenCalled();
      },
    );

    it('debe permitir un período de 366 días', () => {
      establecerPeriodo('2024-01-01', '2024-12-31');

      component.consultarReporte();

      expect(component.errorValidacion()).toBe('');

      expect(
        reporteServiceMock.getProductosMasVendidos,
      ).toHaveBeenCalledTimes(1);
    });

    it('debe rechazar períodos superiores a 366 días', () => {
      establecerPeriodo('2024-01-01', '2025-01-01');

      component.consultarReporte();

      expect(component.errorValidacion())
        .toContain('366 días');

      expect(
        reporteServiceMock.getProductosMasVendidos,
      ).not.toHaveBeenCalled();
    });

    it('debe rechazar un límite inválido al consultar', () => {
      component.limite.set(150);

      component.consultarReporte();

      expect(component.errorValidacion())
        .toContain('límite');

      expect(
        reporteServiceMock.getProductosMasVendidos,
      ).not.toHaveBeenCalled();
    });

    it('debe almacenar los filtros consultados', () => {
      establecerPeriodo('2026-12-01', '2026-12-12');
      component.actualizarLimite(20);

      component.consultarReporte();

      expect(component.filtrosConsultados()).toEqual({
        desde: '2026-12-01',
        hasta: '2026-12-12',
        limite: 20,
      });
    });

    it('debe reconocer los filtros sin modificaciones', () => {
      expect(component.filtrosModificados()).toBe(false);
    });

    it('debe reconocer una fecha inicial modificada', () => {
      component.actualizarDesde('2020-01-01');

      expect(component.filtrosModificados()).toBe(true);
    });

    it('debe reconocer una fecha final modificada', () => {
      component.actualizarHasta('2020-01-01');

      expect(component.filtrosModificados()).toBe(true);
    });

    it('debe reconocer un límite modificado', () => {
      component.actualizarLimite(100);

      expect(component.filtrosModificados()).toBe(true);
    });

    it('debe limpiar el aviso después de consultar', () => {
      component.actualizarLimite(50);
      component.consultarReporte();

      expect(component.filtrosModificados()).toBe(false);
    });

    it('debe restablecer el límite predeterminado', () => {
      component.actualizarLimite(100);

      component.restablecerFiltros();

      expect(component.limite()).toBe(10);
    });

    it('debe consultar al restablecer los filtros', () => {
      component.restablecerFiltros();

      expect(
        reporteServiceMock.getProductosMasVendidos,
      ).toHaveBeenCalledTimes(1);
    });

    it('debe conservar resultados si falla la validación', () => {
      const resultado = component.resultado();

      establecerPeriodo('', '');

      component.consultarReporte();

      expect(component.resultado()).toEqual(resultado);
    });

    it('debe limpiar la validación al cambiar desde', () => {
      component.errorValidacion.set('Error');

      component.actualizarDesde('2026-12-01');

      expect(component.errorValidacion()).toBe('');
    });

    it('debe limpiar la validación al cambiar hasta', () => {
      component.errorValidacion.set('Error');

      component.actualizarHasta('2026-12-12');

      expect(component.errorValidacion()).toBe('');
    });

    it('debe limpiar la validación al cambiar el límite', () => {
      component.errorValidacion.set('Error');

      component.actualizarLimite(50);

      expect(component.errorValidacion()).toBe('');
    });
  });

  describe('Estado de carga', () => {
    let respuesta: Subject<ReporteProductosMasVendidosDto>;

    beforeEach(async () => {
      respuesta = new Subject<ReporteProductosMasVendidosDto>();

      reporteServiceMock.getProductosMasVendidos
        .mockReturnValue(respuesta.asObservable());

      iniciar();

      await fixture.whenStable();
    });

    it('debe activar la carga', () => {
      expect(component.isLoading()).toBe(true);
    });

    it('no debe duplicar solicitudes', () => {
      component.consultarReporte();

      expect(
        reporteServiceMock.getProductosMasVendidos,
      ).toHaveBeenCalledTimes(1);
    });

    it('no debe restablecer durante la carga', () => {
      component.restablecerFiltros();

      expect(
        reporteServiceMock.getProductosMasVendidos,
      ).toHaveBeenCalledTimes(1);
    });

    it('debe mostrar el mensaje de carga', () => {
      expect(textoPantalla()).toContain(
        'Generando ranking de productos...',
      );
    });

    it.each([
      '#productos-desde',
      '#productos-hasta',
      '#productos-limite',
      '.button-primary',
      '.button-secondary',
    ])(
      'debe deshabilitar el control %s',
      selector => {
        const elemento:
          HTMLInputElement |
          HTMLSelectElement |
          HTMLButtonElement =
            fixture.nativeElement.querySelector(selector);

        expect(elemento.disabled).toBe(true);
      },
    );

    it('debe finalizar la carga al completar la solicitud', () => {
      respuesta.next(reporteMock);
      respuesta.complete();

      expect(component.isLoading()).toBe(false);
    });

    it('debe almacenar los productos recibidos', () => {
      respuesta.next(reporteMock);
      respuesta.complete();

      expect(component.productos())
        .toHaveLength(3);
    });

    it('debe cancelar la suscripción al destruirse', () => {
      fixture.destroy();

      expect(respuesta.observed).toBe(false);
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
        'No se pudo generar el reporte solicitado.',
      ],
    ] as const;

    it.each(errores)(
      'debe manejar el error HTTP %i',
      (status, mensaje) => {
        reporteServiceMock.getProductosMasVendidos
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

    it('debe mostrar un mensaje personalizado del servidor', () => {
      reporteServiceMock.getProductosMasVendidos
        .mockReturnValue(
          throwError(
            () => new HttpErrorResponse({
              status: 400,
              error: 'Período incorrecto.',
            }),
          ),
        );

      iniciar();

      expect(component.errorMessage())
        .toBe('Período incorrecto.');
    });

    it('debe permitir reintentar después de un error', () => {
      reporteServiceMock.getProductosMasVendidos
        .mockReturnValueOnce(
          throwError(
            () => new HttpErrorResponse({
              status: 500,
            }),
          ),
        );

      iniciar();

      component.consultarReporte();

      expect(component.errorMessage()).toBe('');
      expect(component.resultado()).toEqual(reporteMock);
    });

    it('debe limpiar resultados anteriores ante un error', () => {
      iniciar();

      reporteServiceMock.getProductosMasVendidos
        .mockReturnValue(
          throwError(
            () => new HttpErrorResponse({
              status: 500,
            }),
          ),
        );

      component.consultarReporte();

      expect(component.resultado()).toBeNull();
      expect(component.filtrosConsultados()).toBeNull();
    });

    it('debe cerrar el mensaje de error', () => {
      iniciar();

      component.errorMessage.set('Error');
      component.cerrarMensajeError();

      expect(component.errorMessage()).toBe('');
    });
  });

  describe('Resultados vacíos', () => {
    beforeEach(() => {
      reporteServiceMock.getProductosMasVendidos
        .mockReturnValue(
          of({
            ...reporteMock,
            cantidadProductos: 0,
            productos: [],
          }),
        );

      iniciar();
    });

    it('debe devolver un listado vacío', () => {
      expect(component.productos()).toEqual([]);
    });

    it('debe mostrar cero productos', () => {
      expect(component.cantidadProductos()).toBe(0);
    });

    it('debe mostrar un importe total de cero', () => {
      expect(component.totalVendido()).toBe(0);
    });

    it('debe devolver un producto líder nulo', () => {
      expect(component.productoLider()).toBeNull();
    });

    it('debe devolver un gráfico vacío', () => {
      expect(component.productosGrafico()).toEqual([]);
    });

    it('debe reconocer la ausencia de productos', () => {
      expect(component.hayProductos()).toBe(false);
    });

    it('debe mostrar el mensaje sin productos vendidos', () => {
      expect(textoPantalla()).toContain(
        'No hay productos vendidos',
      );
    });

    it('debe mostrar la tabla vacía', () => {
      expect(textoPantalla()).toContain(
        'No hay productos para mostrar.',
      );
    });
  });

  describe('Formateo', () => {
    it.each([
      [100, '100'],
      [25.625, '25,625'],
      [850.5, '850,5'],
      [0, '0'],
      [1500, '1.500'],
    ] as const)(
      'debe formatear la cantidad %s',
      (valor, esperado) => {
        expect(component.formatearCantidad(valor))
          .toBe(esperado);
      },
    );

    it.each([
      [35000, '35.000,00'],
      [850.5, '850,50'],
      [0, '0,00'],
    ] as const)(
      'debe formatear el importe %s',
      (valor, esperado) => {
        expect(component.formatearMoneda(valor))
          .toContain(esperado);
      },
    );

    it('debe formatear fechas sin desplazamiento', () => {
      expect(
        component.formatearFecha('2026-12-01'),
      ).toBe('01/12/2026');
    });

    it.each([
      '',
      'incorrecta',
      '2026-02-30',
    ])(
      'debe manejar la fecha inválida %s',
      fecha => {
        expect(component.formatearFecha(fecha))
          .toBe('Sin información');
      },
    );
  });

  describe('Interfaz', () => {
    beforeEach(async () => {
      iniciar();

      await fixture.whenStable();
    });

    it('debe mostrar el encabezado de filtros', () => {
      expect(textoPantalla()).toContain(
        'Filtros del ranking',
      );
    });

    it('debe mostrar los tres indicadores', () => {
      expect(
        fixture.nativeElement.querySelectorAll('.stat-card')
          .length,
      ).toBe(3);
    });

    it('debe mostrar las cuatro opciones del límite', () => {
      expect(
        fixture.nativeElement.querySelectorAll(
          '#productos-limite option',
        ).length,
      ).toBe(4);
    });

    it('debe mostrar el producto líder', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.leader-name',
        ).textContent,
      ).toContain('Tornillo hexagonal');
    });

    it('debe mostrar el importe total del ranking', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.stat-total',
        ).textContent,
      ).toContain('85.194,06');
    });

    it('debe mostrar las barras del gráfico', () => {
      expect(
        fixture.nativeElement.querySelectorAll('.chart-bar')
          .length,
      ).toBe(3);
    });

    it('debe mostrar las tres filas de productos', () => {
      expect(
        fixture.nativeElement.querySelectorAll('tbody tr')
          .length,
      ).toBe(3);
    });

    it('debe mostrar las cantidades fraccionarias', () => {
      expect(textoPantalla()).toContain('25,625');
    });

    it('debe mostrar el texto Sin SKU cuando corresponde', () => {
      expect(textoPantalla()).toContain('Sin SKU');
    });

    it('debe mostrar el total de la tabla', () => {
      expect(
        fixture.nativeElement.querySelector('tfoot')
          .textContent,
      ).toContain('85.194,06');
    });

    it('debe mostrar el período consultado', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.period-information',
        ),
      ).toBeTruthy();
    });

    it('debe mostrar el aviso de filtros modificados', () => {
      component.actualizarLimite(50);

      fixture.detectChanges();

      expect(textoPantalla()).toContain(
        'Los filtros fueron modificados.',
      );
    });

    it('debe mostrar el mensaje de validación', () => {
      establecerPeriodo('', '');

      component.consultarReporte();
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector(
          '.validation-error',
        ),
      ).toBeTruthy();
    });

    it('debe mostrar el mensaje de error', () => {
      component.errorMessage.set('Error de prueba');

      fixture.detectChanges();

      expect(textoPantalla()).toContain('Error de prueba');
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

    it('debe consultar mediante el formulario', () => {
      vi.clearAllMocks();

      const formulario: HTMLFormElement =
        fixture.nativeElement.querySelector(
          '.filter-form',
        );

      formulario.dispatchEvent(
        new Event('submit', {
          bubbles: true,
          cancelable: true,
        }),
      );

      expect(
        reporteServiceMock.getProductosMasVendidos,
      ).toHaveBeenCalledTimes(1);
    });

    it('debe restablecer mediante el botón correspondiente', () => {
      vi.clearAllMocks();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '.button-secondary',
        );

      boton.click();

      expect(
        reporteServiceMock.getProductosMasVendidos,
      ).toHaveBeenCalledTimes(1);
    });
  });
});