import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';

import { signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { Subject, of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { ReporteResumenComponent } from './reporte-resumen.component';
import { ReporteService } from '../../../core/services/reporte.service';
import { AuthService } from '../../../core/services/auth.service';
import { Permisos } from '../../../core/constants/permisos.constants';

import {
  ReporteResumenGeneralDto,
} from '../../../models/reporte.model';

describe('ReporteResumenComponent', () => {
  let component: ReporteResumenComponent;
  let fixture: ComponentFixture<ReporteResumenComponent>;

  const permiso = signal(true);

  const authServiceMock = {
    hasPermission: vi.fn(
      (_codigo: string) => permiso(),
    ),
  };

  const reporteServiceMock = {
    getResumenGeneral: vi.fn(),
  };

  const resumenMock: ReporteResumenGeneralDto = {
    productos: {
      total: 30,
      activos: 25,
      inactivos: 5,
      stockBajo: 8,
      sinStock: 4,
    },
    clientes: {
      activos: 10,
    },
    proveedores: {
      activos: 6,
    },
    ventas: {
      cantidad: 15,
      total: 350000,
      totalCobrado: 280000,
      saldoPendiente: 70000,
    },
    compras: {
      cantidad: 8,
      total: 200000,
    },
    caja: {
      abierta: true,
      datos: {
        id: 4,
        fechaApertura: '2026-12-12T03:44:00Z',
        montoInicial: 20000,
        estado: 'Abierta',
      },
    },
    fechaConsultaUtc: '2026-12-12T17:00:00Z',
  };

  const resumenVacio: ReporteResumenGeneralDto = {
    productos: {
      total: 0,
      activos: 0,
      inactivos: 0,
      stockBajo: 0,
      sinStock: 0,
    },
    clientes: {
      activos: 0,
    },
    proveedores: {
      activos: 0,
    },
    ventas: {
      cantidad: 0,
      total: 0,
      totalCobrado: 0,
      saldoPendiente: 0,
    },
    compras: {
      cantidad: 0,
      total: 0,
    },
    caja: {
      abierta: false,
      datos: null,
    },
    fechaConsultaUtc: resumenMock.fechaConsultaUtc,
  };

  const crearError = (
    status: number,
    error: unknown = null,
  ): HttpErrorResponse =>
    new HttpErrorResponse({
      status,
      error,
    });

  beforeEach(async () => {
    vi.clearAllMocks();

    permiso.set(true);

    reporteServiceMock.getResumenGeneral.mockReset();

    reporteServiceMock.getResumenGeneral.mockReturnValue(
      of(resumenMock),
    );

    await TestBed.configureTestingModule({
      imports: [ReporteResumenComponent],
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
      ReporteResumenComponent,
    );

    component = fixture.componentInstance;
  });

  describe('Inicialización', () => {
    it('debe crear el componente', () => {
      expect(component).toBeTruthy();
    });

    it('debe inicializar el resumen en null', () => {
      expect(component.resumen()).toBeNull();
    });

    it('debe inicializar los estados correctamente', () => {
      expect(component.isLoading()).toBe(false);
      expect(component.errorCarga()).toBe(false);
      expect(component.errorMessage()).toBe('');
    });

    it('debe cargar el resumen al inicializar', () => {
      fixture.detectChanges();

      expect(reporteServiceMock.getResumenGeneral)
        .toHaveBeenCalledTimes(1);
    });

    it('debe almacenar la respuesta del backend', () => {
      component.cargarResumen();

      expect(component.resumen()).toEqual(resumenMock);
    });

    it('debe finalizar la carga correctamente', () => {
      component.cargarResumen();

      expect(component.isLoading()).toBe(false);
      expect(component.errorCarga()).toBe(false);
    });
  });

  describe('Permisos', () => {
    it('debe comprobar el permiso de reportes', () => {
      expect(component.puedeVerReportes()).toBe(true);

      expect(authServiceMock.hasPermission)
        .toHaveBeenCalledWith(Permisos.ReportesVer);
    });

    it('debe detectar la falta de permiso', () => {
      permiso.set(false);

      expect(component.puedeVerReportes()).toBe(false);
    });

    it('no debe consultar el backend sin permiso', () => {
      permiso.set(false);

      component.cargarResumen();

      expect(reporteServiceMock.getResumenGeneral)
        .not.toHaveBeenCalled();
    });

    it('debe reaccionar al cambio de permisos', () => {
      expect(component.puedeVerReportes()).toBe(true);

      permiso.set(false);

      expect(component.puedeVerReportes()).toBe(false);
    });
  });

  describe('Carga de información', () => {
    it('debe mantener el estado de carga mientras espera', () => {
      const respuesta =
        new Subject<ReporteResumenGeneralDto>();

      reporteServiceMock.getResumenGeneral
        .mockReturnValue(respuesta);

      component.cargarResumen();

      expect(component.isLoading()).toBe(true);

      respuesta.next(resumenMock);
      respuesta.complete();

      expect(component.isLoading()).toBe(false);
    });

    it('no debe realizar consultas simultáneas', () => {
      const respuesta =
        new Subject<ReporteResumenGeneralDto>();

      reporteServiceMock.getResumenGeneral
        .mockReturnValue(respuesta);

      component.cargarResumen();
      component.cargarResumen();

      expect(reporteServiceMock.getResumenGeneral)
        .toHaveBeenCalledTimes(1);

      respuesta.complete();
    });

    it('debe permitir actualizar el resumen', () => {
      component.cargarResumen();
      component.cargarResumen();

      expect(reporteServiceMock.getResumenGeneral)
        .toHaveBeenCalledTimes(2);
    });

    it('debe limpiar los errores al consultar nuevamente', () => {
      component.errorMessage.set('Error anterior');
      component.errorCarga.set(true);

      component.cargarResumen();

      expect(component.errorMessage()).toBe('');
      expect(component.errorCarga()).toBe(false);
    });
  });

  describe('Indicadores de inventario', () => {
    beforeEach(() => {
      component.cargarResumen();
    });

    it('debe obtener el total de productos', () => {
      expect(component.totalProductos()).toBe(30);
    });

    it('debe obtener los productos activos', () => {
      expect(component.productosActivos()).toBe(25);
    });

    it('debe obtener los productos inactivos', () => {
      expect(component.productosInactivos()).toBe(5);
    });

    it('debe obtener los productos con stock bajo', () => {
      expect(component.productosStockBajo()).toBe(8);
    });

    it('debe obtener los productos sin stock', () => {
      expect(component.productosSinStock()).toBe(4);
    });

    it('debe calcular los productos con stock suficiente', () => {
      expect(component.productosStockSuficiente()).toBe(17);
    });

    it('no debe descontar dos veces los productos sin stock', () => {
      expect(component.productosStockSuficiente())
        .toBe(25 - 8);
    });

    it('debe calcular el porcentaje de productos activos', () => {
      expect(component.porcentajeProductosActivos())
        .toBe(83.33);
    });

    it('debe calcular el porcentaje de stock bajo', () => {
      expect(component.porcentajeStockBajo()).toBe(32);
    });
  });

  describe('Indicadores comerciales', () => {
    beforeEach(() => {
      component.cargarResumen();
    });

    it('debe obtener la cantidad de ventas', () => {
      expect(component.cantidadVentas()).toBe(15);
    });

    it('debe obtener el importe total de ventas', () => {
      expect(component.totalVentas()).toBe(350000);
    });

    it('debe obtener el importe cobrado', () => {
      expect(component.totalCobrado()).toBe(280000);
    });

    it('debe obtener el saldo pendiente', () => {
      expect(component.saldoPendiente()).toBe(70000);
    });

    it('debe calcular el porcentaje cobrado', () => {
      expect(component.porcentajeCobrado()).toBe(80);
    });

    it('debe obtener la cantidad de compras', () => {
      expect(component.cantidadCompras()).toBe(8);
    });

    it('debe obtener el importe total de compras', () => {
      expect(component.totalCompras()).toBe(200000);
    });

    it('debe obtener los clientes activos', () => {
      expect(component.clientesActivos()).toBe(10);
    });

    it('debe obtener los proveedores activos', () => {
      expect(component.proveedoresActivos()).toBe(6);
    });
  });

  describe('Resumen vacío', () => {
    it('debe conservar los indicadores en cero sin datos', () => {
      expect(component.totalProductos()).toBe(0);
      expect(component.productosActivos()).toBe(0);
      expect(component.productosInactivos()).toBe(0);
      expect(component.productosStockBajo()).toBe(0);
      expect(component.productosSinStock()).toBe(0);
      expect(component.productosStockSuficiente()).toBe(0);
      expect(component.cantidadVentas()).toBe(0);
      expect(component.totalVentas()).toBe(0);
      expect(component.totalCobrado()).toBe(0);
      expect(component.saldoPendiente()).toBe(0);
      expect(component.totalCompras()).toBe(0);
      expect(component.cantidadCompras()).toBe(0);
      expect(component.clientesActivos()).toBe(0);
      expect(component.proveedoresActivos()).toBe(0);
    });

    it('debe manejar una respuesta con todos los indicadores en cero', () => {
      reporteServiceMock.getResumenGeneral.mockReturnValue(
        of(resumenVacio),
      );

      component.cargarResumen();

      expect(component.resumen()).toEqual(resumenVacio);
      expect(component.errorCarga()).toBe(false);
    });

    it('debe mantener los porcentajes en cero sin datos', () => {
      component.resumen.set(resumenVacio);

      expect(component.porcentajeCobrado()).toBe(0);
      expect(component.porcentajeProductosActivos()).toBe(0);
      expect(component.porcentajeStockBajo()).toBe(0);
    });
  });

  describe('Estado de caja', () => {
    it('debe detectar una caja abierta', () => {
      component.cargarResumen();

      expect(component.hayCajaAbierta()).toBe(true);
    });

    it('debe conservar los datos de la caja abierta', () => {
      component.cargarResumen();

      expect(component.cajaAbierta())
        .toEqual(resumenMock.caja.datos);
    });

    it('debe detectar la ausencia de una caja abierta', () => {
      component.resumen.set(resumenVacio);

      expect(component.hayCajaAbierta()).toBe(false);
      expect(component.cajaAbierta()).toBeNull();
    });

    it('debe manejar el estado inicial sin caja', () => {
      expect(component.hayCajaAbierta()).toBe(false);
      expect(component.cajaAbierta()).toBeNull();
    });
  });

  describe('Cálculo de porcentajes', () => {
    it.each([
      [50, 100, 50],
      [25, 100, 25],
      [1, 3, 33.33],
      [2, 3, 66.67],
      [100, 100, 100],
      [0, 100, 0],
      [0, 0, 0],
      [100, 0, 0],
      [100, -1, 0],
      [-50, 100, 0],
      [120, 100, 100],
      [NaN, 100, 0],
      [Infinity, 100, 0],
      [10, NaN, 0],
      [10, Infinity, 0],
    ])(
      'debe calcular el porcentaje de %s sobre %s',
      (valor, total, esperado) => {
        expect(component.calcularPorcentaje(valor, total))
          .toBe(esperado);
      },
    );
  });

  describe('Formatos', () => {
    const normalizar = (valor: string): string =>
      valor.replace(/\s/g, '');

    it.each([
      [350000, '$350.000,00'],
      [1500.75, '$1.500,75'],
      [0, '$0,00'],
      [-500, '-$500,00'],
    ] as const)(
      'debe formatear en pesos argentinos el importe %s',
      (valor, esperado) => {
        expect(
          normalizar(component.formatearMoneda(valor)),
        ).toBe(esperado);
      },
    );

    it.each([NaN, Infinity, -Infinity])(
      'debe manejar el importe inválido %s',
      importe => {
        expect(component.formatearMoneda(importe))
          .toBe('—');
      },
    );

    it('debe formatear números enteros', () => {
      expect(component.formatearNumero(15000))
        .toBe('15.000');
    });

    it('debe manejar números inválidos', () => {
      expect(component.formatearNumero(NaN)).toBe('—');
    });

    it('debe formatear un porcentaje entero', () => {
      expect(component.formatearPorcentaje(80))
        .toBe('80 %');
    });

    it('debe formatear un porcentaje decimal', () => {
      expect(component.formatearPorcentaje(83.33))
        .toBe('83,33 %');
    });

    it('debe manejar porcentajes inválidos', () => {
      expect(component.formatearPorcentaje(NaN))
        .toBe('—');
    });

    it('debe mostrar la fecha en horario de Argentina', () => {
      expect(
        component.formatearFecha(
          '2026-12-12T17:00:00Z',
        ),
      ).toContain('14:00');
    });

    it('debe normalizar fechas sin indicador UTC', () => {
      expect(
        component.formatearFecha('2026-12-12T17:00:00'),
      ).toBe(
        component.formatearFecha('2026-12-12T17:00:00Z'),
      );
    });

    it('debe respetar zonas horarias explícitas', () => {
      expect(
        component.formatearFecha(
          '2026-12-12T14:00:00-03:00',
        ),
      ).toBe(
        component.formatearFecha(
          '2026-12-12T17:00:00Z',
        ),
      );
    });

    it.each([null, '', 'fecha-invalida'])(
      'debe manejar la fecha inválida %s',
      fecha => {
        expect(component.formatearFecha(fecha))
          .toBe('Sin información');
      },
    );
  });

  describe('Manejo de errores', () => {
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
        'No tenés permisos para consultar reportes.',
      ],
      [
        404,
        'No se encontró la información solicitada.',
      ],
      [
        409,
        'No se pudo completar la consulta debido a un conflicto.',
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
        'No se pudo cargar el resumen general.',
      ],
    ] as const)(
      'debe manejar el error HTTP %s',
      (status, mensaje) => {
        reporteServiceMock.getResumenGeneral.mockReturnValue(
          throwError(() => crearError(status)),
        );

        component.cargarResumen();

        expect(component.errorMessage()).toBe(mensaje);
        expect(component.errorCarga()).toBe(true);
        expect(component.isLoading()).toBe(false);
        expect(component.resumen()).toBeNull();
      },
    );

    it('debe conservar los mensajes enviados por el backend', () => {
      reporteServiceMock.getResumenGeneral.mockReturnValue(
        throwError(() => crearError(
          400,
          'Consulta inválida.',
        )),
      );

      component.cargarResumen();

      expect(component.errorMessage())
        .toBe('Consulta inválida.');
    });

    it('debe manejar mensajes estructurados', () => {
      reporteServiceMock.getResumenGeneral.mockReturnValue(
        throwError(() => crearError(
          409,
          {
            mensaje: 'Conflicto de consulta.',
          },
        )),
      );

      component.cargarResumen();

      expect(component.errorMessage())
        .toBe('Conflicto de consulta.');
    });

    it('debe limpiar los datos anteriores al fallar', () => {
      component.cargarResumen();

      reporteServiceMock.getResumenGeneral.mockReturnValue(
        throwError(() => crearError(500)),
      );

      component.cargarResumen();

      expect(component.resumen()).toBeNull();
    });

    it('debe permitir recuperar los datos después de un error', () => {
      reporteServiceMock.getResumenGeneral.mockReturnValue(
        throwError(() => crearError(500)),
      );

      component.cargarResumen();

      reporteServiceMock.getResumenGeneral.mockReturnValue(
        of(resumenMock),
      );

      component.cargarResumen();

      expect(component.resumen()).toEqual(resumenMock);
      expect(component.errorCarga()).toBe(false);
      expect(component.errorMessage()).toBe('');
    });

    it('debe permitir cerrar el mensaje de error', () => {
      component.errorMessage.set('Error anterior');

      component.cerrarMensajeError();

      expect(component.errorMessage()).toBe('');
    });
  });

  describe('Interfaz', () => {
    it.each([
      'Indicadores comerciales',
      'Situación del inventario',
      'Clientes y proveedores',
      'Estado actual de caja',
    ])('debe mostrar la sección %s', titulo => {
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain(titulo);
    });

    it('debe mostrar cuatro indicadores comerciales', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelectorAll(
          '.stats-grid .stat-card',
        ).length,
      ).toBe(4);
    });

    it('debe mostrar dos tarjetas de inventario', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelectorAll(
          '.inventory-card',
        ).length,
      ).toBe(2);
    });

    it('debe mostrar dos tarjetas de clientes y proveedores', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelectorAll(
          '.contacts-grid .stat-card',
        ).length,
      ).toBe(2);
    });

    it('debe mostrar el porcentaje de cobros', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector(
          '.progress-heading strong',
        ).textContent.trim(),
      ).toBe('80 %');
    });

    it('debe mostrar las tres barras de progreso', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelectorAll(
          '[role="progressbar"]',
        ).length,
      ).toBe(3);
    });

    it('debe actualizar el ancho de la barra de cobros', () => {
      fixture.detectChanges();

      const barra: HTMLElement =
        fixture.nativeElement.querySelector(
          '.progress-panel .progress-fill',
        );

      expect(barra.style.width).toBe('80%');
    });

    it('debe mostrar los datos de la caja abierta', () => {
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Caja #4');

      expect(
        fixture.nativeElement.querySelector('.cash-open'),
      ).toBeTruthy();
    });

    it('debe mostrar el estado sin caja abierta', () => {
      reporteServiceMock.getResumenGeneral.mockReturnValue(
        of(resumenVacio),
      );

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('No hay una caja abierta');

      expect(
        fixture.nativeElement.querySelector('.cash-closed'),
      ).toBeTruthy();
    });

    it('debe mostrar la fecha de consulta', () => {
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Última consulta:');

      expect(fixture.nativeElement.textContent)
        .toContain('14:00');
    });

    it('debe mostrar el estado de carga', () => {
      const respuesta =
        new Subject<ReporteResumenGeneralDto>();

      reporteServiceMock.getResumenGeneral
        .mockReturnValue(respuesta);

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Cargando resumen general...');

      respuesta.complete();
    });

    it('debe deshabilitar Actualizar durante la carga', () => {
      const respuesta =
        new Subject<ReporteResumenGeneralDto>();

      reporteServiceMock.getResumenGeneral
        .mockReturnValue(respuesta);

      fixture.detectChanges();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '.summary-toolbar button',
        );

      expect(boton.disabled).toBe(true);

      respuesta.complete();
    });

    it('debe actualizar mediante el botón Actualizar', () => {
      fixture.detectChanges();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '.summary-toolbar button',
        );

      boton.click();

      expect(reporteServiceMock.getResumenGeneral)
        .toHaveBeenCalledTimes(2);
    });

    it('debe mostrar los errores del servidor', () => {
      reporteServiceMock.getResumenGeneral.mockReturnValue(
        throwError(() => crearError(500)),
      );

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Ocurrió un error interno en el servidor.');
    });

    it('debe ocultar los indicadores cuando falla la consulta', () => {
      reporteServiceMock.getResumenGeneral.mockReturnValue(
        throwError(() => crearError(500)),
      );

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.report-section'),
      ).toBeNull();
    });

    it('debe mostrar el mensaje de acceso denegado', () => {
      permiso.set(false);

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('No tenés permisos para consultar reportes.');
    });

    it('debe ocultar la información sin permiso', () => {
      fixture.detectChanges();

      permiso.set(false);

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.report-section'),
      ).toBeNull();
    });
  });

  describe('Destrucción', () => {
    it('debe cancelar las consultas pendientes', () => {
      const respuesta =
        new Subject<ReporteResumenGeneralDto>();

      reporteServiceMock.getResumenGeneral
        .mockReturnValue(respuesta);

      fixture.detectChanges();

      expect(component.isLoading()).toBe(true);

      fixture.destroy();

      expect(component.isLoading()).toBe(false);
    });

    it('no debe actualizar datos después de destruirse', () => {
      const respuesta =
        new Subject<ReporteResumenGeneralDto>();

      reporteServiceMock.getResumenGeneral
        .mockReturnValue(respuesta);

      fixture.detectChanges();
      fixture.destroy();

      respuesta.next(resumenMock);
      respuesta.complete();

      expect(component.resumen()).toBeNull();
    });
  });
});