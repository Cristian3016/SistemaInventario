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

import { ReporteValorizacionComponent } from './reporte-valorizacion.component';
import { ReporteService } from '../../../core/services/reporte.service';
import { AuthService } from '../../../core/services/auth.service';
import { Permisos } from '../../../core/constants/permisos.constants';

import {
  ReporteValorizacionInventarioDto,
} from '../../../models/reporte.model';

describe('ReporteValorizacionComponent', () => {
  let fixture: ComponentFixture<ReporteValorizacionComponent>;
  let component: ReporteValorizacionComponent;

  const permiso = signal(true);

  const reporteMock: ReporteValorizacionInventarioDto = {
    cantidadProductos: 100,
    productosConStock: 80,
    valorizacionTotal: 5000000,
    productosActivos: {
      cantidad: 90,
      valorizacion: 4500000,
    },
    productosInactivos: {
      cantidad: 10,
      valorizacion: 500000,
    },
    fechaConsultaUtc: '2026-12-12T18:00:00Z',
  };

  const reporteVacioMock: ReporteValorizacionInventarioDto = {
    cantidadProductos: 0,
    productosConStock: 0,
    valorizacionTotal: 0,
    productosActivos: {
      cantidad: 0,
      valorizacion: 0,
    },
    productosInactivos: {
      cantidad: 0,
      valorizacion: 0,
    },
    fechaConsultaUtc: '2026-12-12T18:00:00Z',
  };

  const reporteServiceMock = {
    getValorizacionInventario: vi.fn(),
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

  beforeEach(async () => {
    permiso.set(true);

    vi.clearAllMocks();

    reporteServiceMock.getValorizacionInventario
      .mockReset()
      .mockReturnValue(of(reporteMock));

    await TestBed.configureTestingModule({
      imports: [ReporteValorizacionComponent],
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
      ReporteValorizacionComponent,
    );

    component = fixture.componentInstance;
  });

  describe('Inicialización', () => {
    it('debe crear el componente', () => {
      iniciar();

      expect(component).toBeTruthy();
    });

    it('debe iniciar sin resultados', () => {
      expect(component.resultado()).toBeNull();
    });

    it('debe consultar inicialmente', () => {
      iniciar();

      expect(
        reporteServiceMock.getValorizacionInventario,
      ).toHaveBeenCalledTimes(1);
    });

    it('debe consultar sin parámetros', () => {
      iniciar();

      expect(
        reporteServiceMock.getValorizacionInventario,
      ).toHaveBeenCalledWith();
    });

    it('debe almacenar el resultado recibido', () => {
      iniciar();

      expect(component.resultado()).toEqual(reporteMock);
    });

    it('debe finalizar la carga inicial', () => {
      iniciar();

      expect(component.isLoading()).toBe(false);
    });

    it('debe iniciar sin errores', () => {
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

    it('debe reconocer la ausencia del permiso', () => {
      permiso.set(false);

      iniciar();

      expect(component.puedeVerReportes()).toBe(false);
    });

    it('no debe consultar sin permiso', () => {
      permiso.set(false);

      iniciar();

      expect(
        reporteServiceMock.getValorizacionInventario,
      ).not.toHaveBeenCalled();
    });

    it('no debe actualizar sin permiso', () => {
      iniciar();

      vi.clearAllMocks();
      permiso.set(false);

      component.actualizarReporte();

      expect(
        reporteServiceMock.getValorizacionInventario,
      ).not.toHaveBeenCalled();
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
        fixture.nativeElement.querySelector(
          '.valuation-hero',
        ),
      ).toBeNull();
    });

    it('debe ocultar el botón Actualizar sin permiso', () => {
      permiso.set(false);

      iniciar();

      expect(
        fixture.nativeElement.querySelector(
          '.button-secondary',
        ),
      ).toBeNull();
    });
  });

  describe('Indicadores', () => {
    beforeEach(() => {
      iniciar();
    });

    it('debe obtener la cantidad total de productos', () => {
      expect(component.cantidadProductos()).toBe(100);
    });

    it('debe obtener los productos con stock', () => {
      expect(component.productosConStock()).toBe(80);
    });

    it('debe calcular los productos sin stock', () => {
      expect(component.productosSinStock()).toBe(20);
    });

    it('debe obtener la valorización total', () => {
      expect(component.valorizacionTotal()).toBe(5000000);
    });

    it('debe obtener la cantidad de productos activos', () => {
      expect(component.cantidadActivos()).toBe(90);
    });

    it('debe obtener la cantidad de productos inactivos', () => {
      expect(component.cantidadInactivos()).toBe(10);
    });

    it('debe obtener la valorización de productos activos', () => {
      expect(component.valorizacionActivos()).toBe(4500000);
    });

    it('debe obtener la valorización de productos inactivos', () => {
      expect(component.valorizacionInactivos()).toBe(500000);
    });

    it('debe calcular la participación de activos', () => {
      expect(component.porcentajeActivos()).toBe(90);
    });

    it('debe calcular la participación de inactivos', () => {
      expect(component.porcentajeInactivos()).toBe(10);
    });

    it('debe calcular el porcentaje con stock', () => {
      expect(
        component.porcentajeProductosConStock(),
      ).toBe(80);
    });

    it('debe calcular el porcentaje sin stock', () => {
      expect(
        component.porcentajeProductosSinStock(),
      ).toBe(20);
    });

    it('debe obtener la fecha de consulta', () => {
      expect(component.fechaConsulta()).toBe(
        reporteMock.fechaConsultaUtc,
      );
    });

    it('debe reconocer que existe valorización', () => {
      expect(component.hayValorizacion()).toBe(true);
    });

    it('debe generar dos grupos de valorización', () => {
      expect(
        component.distribucionValorizacion(),
      ).toHaveLength(2);
    });

    it('debe configurar la distribución de activos', () => {
      expect(
        component.distribucionValorizacion()[0],
      ).toEqual({
        estado: 'Activos',
        cantidad: 90,
        valorizacion: 4500000,
        porcentaje: 90,
        clase: 'active',
      });
    });

    it('debe configurar la distribución de inactivos', () => {
      expect(
        component.distribucionValorizacion()[1],
      ).toEqual({
        estado: 'Inactivos',
        cantidad: 10,
        valorizacion: 500000,
        porcentaje: 10,
        clase: 'inactive',
      });
    });
  });

  describe('Cálculo de porcentajes', () => {
    it.each([
      [50, 100, 50],
      [100, 100, 100],
      [0, 100, 0],
      [25, 100, 25],
      [150, 100, 100],
      [-10, 100, 0],
      [10, 0, 0],
      [0, 0, 0],
      [10, -100, 0],
      [NaN, 100, 0],
      [10, NaN, 0],
      [Infinity, 100, 0],
      [10, Infinity, 0],
    ])(
      'debe calcular el porcentaje de %s sobre %s',
      (valor, total, esperado) => {
        expect(
          component.calcularPorcentaje(valor, total),
        ).toBeCloseTo(esperado, 3);
      },
    );

    it('debe calcular porcentajes con decimales', () => {
      expect(
        component.calcularPorcentaje(1, 3),
      ).toBeCloseTo(33.3333, 3);
    });

    it('no debe devolver productos sin stock negativos', () => {
      component.resultado.set({
        ...reporteMock,
        cantidadProductos: 10,
        productosConStock: 20,
      });

      expect(component.productosSinStock()).toBe(0);
    });
  });

  describe('Actualización', () => {
    beforeEach(() => {
      iniciar();

      vi.clearAllMocks();
    });

    it('debe volver a consultar el reporte', () => {
      component.actualizarReporte();

      expect(
        reporteServiceMock.getValorizacionInventario,
      ).toHaveBeenCalledTimes(1);
    });

    it('debe actualizar los indicadores', () => {
      reporteServiceMock.getValorizacionInventario
        .mockReturnValue(
          of({
            ...reporteMock,
            valorizacionTotal: 6000000,
            productosActivos: {
              cantidad: 90,
              valorizacion: 5500000,
            },
          }),
        );

      component.actualizarReporte();

      expect(component.valorizacionTotal()).toBe(6000000);

      expect(component.valorizacionActivos()).toBe(5500000);
    });

    it('debe actualizar la fecha de consulta', () => {
      reporteServiceMock.getValorizacionInventario
        .mockReturnValue(
          of({
            ...reporteMock,
            fechaConsultaUtc: '2026-12-12T20:00:00Z',
          }),
        );

      component.actualizarReporte();

      expect(component.fechaConsulta()).toBe(
        '2026-12-12T20:00:00Z',
      );
    });

    it('debe limpiar errores anteriores al actualizar', () => {
      component.errorMessage.set('Error anterior');

      component.actualizarReporte();

      expect(component.errorMessage()).toBe('');
    });
  });

  describe('Estado de carga', () => {
    let respuesta: Subject<ReporteValorizacionInventarioDto>;

    beforeEach(() => {
      respuesta =
        new Subject<ReporteValorizacionInventarioDto>();

      reporteServiceMock.getValorizacionInventario
        .mockReturnValue(respuesta.asObservable());

      iniciar();
    });

    it('debe activar la carga', () => {
      expect(component.isLoading()).toBe(true);
    });

    it('no debe duplicar solicitudes', () => {
      component.cargarReporte();

      expect(
        reporteServiceMock.getValorizacionInventario,
      ).toHaveBeenCalledTimes(1);
    });

    it('no debe actualizar durante la carga', () => {
      component.actualizarReporte();

      expect(
        reporteServiceMock.getValorizacionInventario,
      ).toHaveBeenCalledTimes(1);
    });

    it('debe mostrar el mensaje de carga', () => {
      expect(textoPantalla()).toContain(
        'Calculando valorización del inventario...',
      );
    });

    it('debe mostrar el indicador de carga', () => {
      expect(
        fixture.nativeElement.querySelector('.spinner'),
      ).toBeTruthy();
    });

    it('debe deshabilitar el botón Actualizar', () => {
      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '.button-secondary',
        );

      expect(boton.disabled).toBe(true);
    });

    it('debe ocultar los indicadores durante la carga', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.valuation-hero',
        ),
      ).toBeNull();
    });

    it('debe finalizar la carga al completar la solicitud', () => {
      respuesta.next(reporteMock);
      respuesta.complete();

      expect(component.isLoading()).toBe(false);
    });

    it('debe almacenar el resultado recibido', () => {
      respuesta.next(reporteMock);
      respuesta.complete();

      expect(component.resultado()).toEqual(reporteMock);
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
        'No se pudo procesar la consulta.',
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
        'No se pudo generar el reporte de valorización.',
      ],
    ] as const;

    it.each(errores)(
      'debe manejar el error HTTP %i',
      (status, mensaje) => {
        reporteServiceMock.getValorizacionInventario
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

    it('debe mostrar el mensaje personalizado del servidor', () => {
      reporteServiceMock.getValorizacionInventario
        .mockReturnValue(
          throwError(
            () => new HttpErrorResponse({
              status: 400,
              error: 'Consulta incorrecta.',
            }),
          ),
        );

      iniciar();

      expect(component.errorMessage()).toBe(
        'Consulta incorrecta.',
      );
    });

    it('debe limpiar resultados anteriores ante un error', () => {
      iniciar();

      reporteServiceMock.getValorizacionInventario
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

    it('debe permitir reintentar después de un error', () => {
      reporteServiceMock.getValorizacionInventario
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

    it('debe mostrar la alerta de error', () => {
      reporteServiceMock.getValorizacionInventario
        .mockReturnValue(
          throwError(
            () => new HttpErrorResponse({
              status: 500,
            }),
          ),
        );

      iniciar();

      expect(
        fixture.nativeElement.querySelector('.alert-error'),
      ).toBeTruthy();
    });
  });

  describe('Resultados vacíos', () => {
    beforeEach(() => {
      reporteServiceMock.getValorizacionInventario
        .mockReturnValue(of(reporteVacioMock));

      iniciar();
    });

    it('debe mostrar cero productos', () => {
      expect(component.cantidadProductos()).toBe(0);
    });

    it('debe mostrar cero productos con stock', () => {
      expect(component.productosConStock()).toBe(0);
    });

    it('debe mostrar cero productos sin stock', () => {
      expect(component.productosSinStock()).toBe(0);
    });

    it('debe mostrar valorización total cero', () => {
      expect(component.valorizacionTotal()).toBe(0);
    });

    it('debe mostrar cero productos activos', () => {
      expect(component.cantidadActivos()).toBe(0);
    });

    it('debe mostrar cero productos inactivos', () => {
      expect(component.cantidadInactivos()).toBe(0);
    });

    it('debe mostrar valorización de activos cero', () => {
      expect(component.valorizacionActivos()).toBe(0);
    });

    it('debe mostrar valorización de inactivos cero', () => {
      expect(component.valorizacionInactivos()).toBe(0);
    });

    it('debe mostrar porcentaje de activos cero', () => {
      expect(component.porcentajeActivos()).toBe(0);
    });

    it('debe mostrar porcentaje de inactivos cero', () => {
      expect(component.porcentajeInactivos()).toBe(0);
    });

    it('debe mostrar porcentaje con stock cero', () => {
      expect(
        component.porcentajeProductosConStock(),
      ).toBe(0);
    });

    it('debe mostrar porcentaje sin stock cero', () => {
      expect(
        component.porcentajeProductosSinStock(),
      ).toBe(0);
    });

    it('debe reconocer que no existe valorización', () => {
      expect(component.hayValorizacion()).toBe(false);
    });

    it('debe mostrar el mensaje sin valorización', () => {
      expect(textoPantalla()).toContain(
        'No hay valorización disponible.',
      );
    });

    it('debe mostrar el gráfico vacío', () => {
      expect(
        fixture.nativeElement.querySelector('.empty-chart'),
      ).toBeTruthy();
    });

    it('no debe mostrar barras de valorización', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.distribution-track',
        ),
      ).toBeNull();
    });
  });

  describe('Formateo', () => {
    it.each([
      [5000000, '5.000.000,00'],
      [1500.5, '1.500,50'],
      [0, '0,00'],
      [850.25, '850,25'],
    ] as const)(
      'debe formatear el importe %s',
      (valor, esperado) => {
        expect(
          component.formatearMoneda(valor),
        ).toContain(esperado);
      },
    );

    it.each([
      [0, '0'],
      [100, '100'],
      [1500, '1.500'],
      [1000000, '1.000.000'],
    ] as const)(
      'debe formatear el número %s',
      (valor, esperado) => {
        expect(
          component.formatearNumero(valor),
        ).toBe(esperado);
      },
    );

    it.each([
      [0, '0,0 %'],
      [50, '50,0 %'],
      [100, '100,0 %'],
      [33.3333, '33,3 %'],
    ] as const)(
      'debe formatear el porcentaje %s',
      (valor, esperado) => {
        expect(
          component.formatearPorcentaje(valor),
        ).toBe(esperado);
      },
    );

    it('debe convertir la fecha UTC al horario argentino', () => {
      const fecha = component.formatearFecha(
        '2026-12-12T18:30:00Z',
      );

      expect(fecha).toContain('15:30');
    });

    it('debe interpretar fechas sin zona horaria como UTC', () => {
      const fecha = component.formatearFecha(
        '2026-12-12T18:30:00',
      );

      expect(fecha).toContain('15:30');
    });

    it('debe respetar una zona horaria explícita', () => {
      const fecha = component.formatearFecha(
        '2026-12-12T15:30:00-03:00',
      );

      expect(fecha).toContain('15:30');
    });

    it.each(['', 'incorrecta'])(
      'debe manejar la fecha inválida %s',
      fecha => {
        expect(component.formatearFecha(fecha))
          .toBe('Sin información');
      },
    );
  });

  describe('Interfaz', () => {
    beforeEach(() => {
      iniciar();
    });

    it('debe mostrar el encabezado del reporte', () => {
      expect(textoPantalla()).toContain(
        'Valor actual del inventario',
      );
    });

    it('debe aclarar el método de valorización', () => {
      expect(textoPantalla()).toContain(
        'por el precio de venta de cada producto',
      );
    });

    it('debe aclarar que no representa el costo', () => {
      expect(textoPantalla()).toContain(
        'No representa el costo de adquisición.',
      );
    });

    it('debe mostrar la valorización principal', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.hero-content strong',
        ).textContent,
      ).toContain('5.000.000,00');
    });

    it('debe mostrar la moneda argentina', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.currency-badge',
        ).textContent.trim(),
      ).toBe('ARS');
    });

    it('debe mostrar los tres indicadores', () => {
      expect(
        fixture.nativeElement.querySelectorAll(
          '.stat-card',
        ).length,
      ).toBe(3);
    });

    it('debe mostrar la cantidad total de productos', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.stat-products strong',
        ).textContent.trim(),
      ).toBe('100');
    });

    it('debe mostrar los productos con stock', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.stat-in-stock strong',
        ).textContent.trim(),
      ).toBe('80');
    });

    it('debe mostrar los productos sin stock', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.stat-out-of-stock strong',
        ).textContent.trim(),
      ).toBe('20');
    });

    it('debe mostrar la distribución de valorización', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.distribution-track',
        ),
      ).toBeTruthy();
    });

    it('debe mostrar los dos segmentos de valorización', () => {
      expect(
        fixture.nativeElement.querySelectorAll(
          '.distribution-segment',
        ).length,
      ).toBe(2);
    });

    it('debe mostrar el segmento de activos al noventa por ciento', () => {
      const segmento: HTMLElement =
        fixture.nativeElement.querySelector(
          '.segment-active',
        );

      expect(segmento.style.width).toBe('90%');
    });

    it('debe mostrar el segmento de inactivos al diez por ciento', () => {
      const segmento: HTMLElement =
        fixture.nativeElement.querySelector(
          '.segment-inactive',
        );

      expect(segmento.style.width).toBe('10%');
    });

    it('debe mostrar el gráfico de disponibilidad', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.availability-chart',
        ),
      ).toBeTruthy();
    });

    it('debe mostrar el porcentaje de disponibilidad', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.chart-center strong',
        ).textContent.trim(),
      ).toBe('80,0 %');
    });

    it('debe mostrar los dos registros de valorización', () => {
      expect(
        fixture.nativeElement.querySelectorAll(
          'tbody tr',
        ).length,
      ).toBe(2);
    });

    it('debe mostrar el estado activo', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.status-active',
        ).textContent.trim(),
      ).toBe('Activos');
    });

    it('debe mostrar el estado inactivo', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.status-inactive',
        ).textContent.trim(),
      ).toBe('Inactivos');
    });

    it('debe mostrar la valorización de activos', () => {
      expect(textoPantalla()).toContain('4.500.000,00');
    });

    it('debe mostrar la valorización de inactivos', () => {
      expect(
        fixture.nativeElement.querySelector(
          'tbody tr:last-child .amount',
        ).textContent,
      ).toContain('500.000,00');
    });

    it('debe mostrar el total general de la tabla', () => {
      expect(
        fixture.nativeElement.querySelector(
          'tfoot .amount',
        ).textContent,
      ).toContain('5.000.000,00');
    });

    it('debe mostrar la fecha de última consulta', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.update-information',
        ).textContent,
      ).toContain('15:00');
    });

    it('debe actualizar mediante el botón correspondiente', () => {
      vi.clearAllMocks();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '.button-secondary',
        );

      boton.click();

      expect(
        reporteServiceMock.getValorizacionInventario,
      ).toHaveBeenCalledTimes(1);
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
        fixture.nativeElement.querySelector('.alert-close');

      boton.click();

      expect(component.errorMessage()).toBe('');
    });
  });
});