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

import { ReporteCobrosComponent } from './reporte-cobros.component';
import { ReporteService } from '../../../core/services/reporte.service';
import { AuthService } from '../../../core/services/auth.service';
import { Permisos } from '../../../core/constants/permisos.constants';
import { ReporteCobrosPorMetodoDto } from '../../../models/reporte.model';

describe('ReporteCobrosComponent', () => {
  let fixture: ComponentFixture<ReporteCobrosComponent>;
  let component: ReporteCobrosComponent;

  const permiso = signal(true);

  const reporteMock: ReporteCobrosPorMetodoDto = {
    desde: '2026-12-01T00:00:00Z',
    hasta: '2026-12-13T00:00:00Z',
    cantidadPagos: 5,
    totalCobrado: 100000,
    totalEfectivo: 40000,
    totalElectronico: 60000,
    metodosPago: [
      {
        metodoPagoId: 5,
        metodoPago: 'Transferencia bancaria',
        esEfectivo: false,
        cantidadPagos: 3,
        total: 60000,
        porcentaje: 60,
      },
      {
        metodoPagoId: 1,
        metodoPago: 'Efectivo',
        esEfectivo: true,
        cantidadPagos: 2,
        total: 40000,
        porcentaje: 40,
      },
    ],
  };

  const reporteServiceMock = {
    getCobrosPorMetodo: vi.fn(),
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

  function establecerPeriodo(desde: string, hasta: string): void {
    component.actualizarDesde(desde);
    component.actualizarHasta(hasta);
  }

  function textoPantalla(): string {
    return fixture.nativeElement.textContent;
  }

  beforeEach(async () => {
    permiso.set(true);
    vi.clearAllMocks();

    reporteServiceMock.getCobrosPorMetodo
      .mockReset()
      .mockReturnValue(of(reporteMock));

    await TestBed.configureTestingModule({
      imports: [ReporteCobrosComponent],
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

    fixture = TestBed.createComponent(ReporteCobrosComponent);
    component = fixture.componentInstance;
  });

  describe('Inicialización y permisos', () => {
    it('debe crear el componente', () => {
      iniciar();
      expect(component).toBeTruthy();
    });

    it('debe consultar inicialmente', () => {
      iniciar();

      expect(reporteServiceMock.getCobrosPorMetodo)
        .toHaveBeenCalledTimes(1);
    });

    it('debe establecer treinta días inclusive', () => {
      iniciar();

      expect(
        (new Date(component.hasta()).getTime() -
          new Date(component.desde()).getTime()) / 86400000 + 1,
      ).toBe(30);
    });

    it('debe almacenar el resultado', () => {
      iniciar();
      expect(component.resultado()).toEqual(reporteMock);
    });

    it('debe finalizar la carga inicial', () => {
      iniciar();
      expect(component.isLoading()).toBe(false);
    });

    it('debe comprobar el permiso correspondiente', () => {
      iniciar();

      expect(authServiceMock.hasPermission)
        .toHaveBeenCalledWith(Permisos.ReportesVer);
    });

    it('no debe consultar sin permiso', () => {
      permiso.set(false);
      iniciar();

      expect(reporteServiceMock.getCobrosPorMetodo)
        .not.toHaveBeenCalled();
    });

    it('debe ocultar los filtros sin permiso', () => {
      permiso.set(false);
      iniciar();

      expect(
        fixture.nativeElement.querySelector('.period-form'),
      ).toBeNull();
    });

    it('debe mostrar acceso denegado', () => {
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
    beforeEach(() => iniciar());

    it('debe obtener la cantidad de pagos', () => {
      expect(component.cantidadPagos()).toBe(5);
    });

    it('debe obtener el total cobrado', () => {
      expect(component.totalCobrado()).toBe(100000);
    });

    it('debe obtener los cobros en efectivo', () => {
      expect(component.totalEfectivo()).toBe(40000);
    });

    it('debe obtener los cobros electrónicos', () => {
      expect(component.totalElectronico()).toBe(60000);
    });

    it('debe calcular el porcentaje de efectivo', () => {
      expect(component.porcentajeEfectivo()).toBe(40);
    });

    it('debe calcular el porcentaje electrónico', () => {
      expect(component.porcentajeElectronico()).toBe(60);
    });

    it('debe obtener los métodos de pago', () => {
      expect(component.metodosPago())
        .toEqual(reporteMock.metodosPago);
    });
  });

  describe('Filtros', () => {
    beforeEach(() => {
      iniciar();
      vi.clearAllMocks();
    });

    it('debe enviar el período en UTC', () => {
      establecerPeriodo('2026-12-01', '2026-12-12');
      component.consultarReporte();

      expect(reporteServiceMock.getCobrosPorMetodo)
        .toHaveBeenCalledWith({
          desde: '2026-12-01T00:00:00.000Z',
          hasta: '2026-12-13T00:00:00.000Z',
        });
    });

    it('debe permitir consultar un único día', () => {
      establecerPeriodo('2026-12-12', '2026-12-12');
      component.consultarReporte();

      expect(reporteServiceMock.getCobrosPorMetodo)
        .toHaveBeenCalledWith({
          desde: '2026-12-12T00:00:00.000Z',
          hasta: '2026-12-13T00:00:00.000Z',
        });
    });

    it.each([
      ['', '2026-12-12'],
      ['2026-12-01', ''],
      ['incorrecta', '2026-12-12'],
      ['2026-02-30', '2026-03-01'],
      ['2026-12-12', '2026-12-01'],
      ['0000-01-01', '0000-01-01'],
      ['9999-12-31', '9999-12-31'],
      ['2024-01-01', '2025-01-01'],
    ])('debe rechazar el período %s al %s', (desde, hasta) => {
      establecerPeriodo(desde, hasta);
      component.consultarReporte();

      expect(component.errorValidacion()).not.toBe('');

      expect(reporteServiceMock.getCobrosPorMetodo)
        .not.toHaveBeenCalled();
    });

    it('debe aceptar un período de 366 días', () => {
      establecerPeriodo('2024-01-01', '2024-12-31');
      component.consultarReporte();

      expect(component.errorValidacion()).toBe('');

      expect(reporteServiceMock.getCobrosPorMetodo)
        .toHaveBeenCalledTimes(1);
    });

    it('debe reconocer filtros modificados', () => {
      component.actualizarDesde('2020-01-01');
      expect(component.filtrosModificados()).toBe(true);
    });

    it('debe limpiar la validación al cambiar las fechas', () => {
      component.errorValidacion.set('Error');
      component.actualizarDesde('2026-12-01');
      expect(component.errorValidacion()).toBe('');

      component.errorValidacion.set('Error');
      component.actualizarHasta('2026-12-12');
      expect(component.errorValidacion()).toBe('');
    });

    it('debe limpiar el aviso después de consultar', () => {
      establecerPeriodo('2026-12-01', '2026-12-12');
      component.consultarReporte();

      expect(component.filtrosModificados()).toBe(false);
    });

    it('debe conservar los resultados ante una validación incorrecta', () => {
      establecerPeriodo('', '');
      component.consultarReporte();

      expect(component.resultado()).toEqual(reporteMock);
    });

    it('debe restablecer el período y consultar', () => {
      establecerPeriodo('2026-01-01', '2026-01-05');
      component.restablecerPeriodo();

      expect(
        (new Date(component.hasta()).getTime() -
          new Date(component.desde()).getTime()) / 86400000 + 1,
      ).toBe(30);

      expect(reporteServiceMock.getCobrosPorMetodo)
        .toHaveBeenCalledTimes(1);
    });
  });

  describe('Estado de carga', () => {
    let respuesta: Subject<ReporteCobrosPorMetodoDto>;

    beforeEach(async () => {
      respuesta = new Subject<ReporteCobrosPorMetodoDto>();

      reporteServiceMock.getCobrosPorMetodo
        .mockReturnValue(respuesta.asObservable());

      iniciar();
      await fixture.whenStable();
    });

    it('debe activar el estado de carga', () => {
      expect(component.isLoading()).toBe(true);
    });

    it('no debe duplicar solicitudes', () => {
      component.consultarReporte();
      component.restablecerPeriodo();

      expect(reporteServiceMock.getCobrosPorMetodo)
        .toHaveBeenCalledTimes(1);
    });

    it('debe mostrar el indicador de carga', () => {
      expect(textoPantalla()).toContain(
        'Generando reporte de cobros...',
      );
    });

    it.each([
      '#cobros-desde',
      '#cobros-hasta',
      '.button-primary',
      '.button-secondary',
    ])('debe deshabilitar el control %s', selector => {
      const elemento: HTMLInputElement | HTMLButtonElement =
        fixture.nativeElement.querySelector(selector);

      expect(elemento.disabled).toBe(true);
    });

    it('debe finalizar la solicitud correctamente', () => {
      respuesta.next(reporteMock);
      respuesta.complete();

      expect(component.isLoading()).toBe(false);
      expect(component.resultado()).toEqual(reporteMock);
    });

    it('debe cancelar la suscripción al destruirse', () => {
      fixture.destroy();
      expect(respuesta.observed).toBe(false);
    });
  });

  describe('Errores', () => {
    it.each([
      [0, 'No se pudo establecer conexión'],
      [400, 'El período seleccionado no es válido'],
      [401, 'Tu sesión ha expirado'],
      [403, 'No tenés permisos'],
      [429, 'Demasiadas solicitudes'],
      [500, 'Ocurrió un error interno'],
      [503, 'No se pudo generar el reporte de cobros'],
    ] as const)('debe manejar el error HTTP %i', (status, mensaje) => {
      reporteServiceMock.getCobrosPorMetodo.mockReturnValue(
        throwError(() => new HttpErrorResponse({ status })),
      );

      iniciar();

      expect(component.errorMessage()).toContain(mensaje);
      expect(component.isLoading()).toBe(false);
    });

    it('debe mostrar mensajes personalizados', () => {
      reporteServiceMock.getCobrosPorMetodo.mockReturnValue(
        throwError(() => new HttpErrorResponse({
          status: 400,
          error: 'Período incorrecto.',
        })),
      );

      iniciar();

      expect(component.errorMessage()).toBe('Período incorrecto.');
    });

    it('debe permitir reintentar después de un error', () => {
      reporteServiceMock.getCobrosPorMetodo.mockReturnValueOnce(
        throwError(() => new HttpErrorResponse({ status: 500 })),
      );

      iniciar();
      component.consultarReporte();

      expect(component.errorMessage()).toBe('');
      expect(component.resultado()).toEqual(reporteMock);
    });

    it('debe eliminar los resultados anteriores ante un error', () => {
      iniciar();

      reporteServiceMock.getCobrosPorMetodo.mockReturnValue(
        throwError(() => new HttpErrorResponse({ status: 500 })),
      );

      component.consultarReporte();

      expect(component.resultado()).toBeNull();
      expect(component.periodoConsultado()).toBeNull();
    });

    it('debe cerrar el mensaje de error', () => {
      iniciar();
      component.errorMessage.set('Error');
      component.cerrarMensajeError();

      expect(component.errorMessage()).toBe('');
    });
  });

  describe('Resultados vacíos y cálculos', () => {
    it('debe mostrar correctamente un reporte vacío', () => {
      reporteServiceMock.getCobrosPorMetodo.mockReturnValue(
        of({
          ...reporteMock,
          cantidadPagos: 0,
          totalCobrado: 0,
          totalEfectivo: 0,
          totalElectronico: 0,
          metodosPago: [],
        }),
      );

      iniciar();

      expect(component.totalCobrado()).toBe(0);
      expect(component.cantidadPagos()).toBe(0);
      expect(component.metodosPago()).toEqual([]);
      expect(component.porcentajeEfectivo()).toBe(0);
      expect(component.porcentajeElectronico()).toBe(0);

      expect(textoPantalla()).toContain(
        'No hay cobros registrados',
      );
    });

    it.each([
      [50, 100, 50],
      [0, 100, 0],
      [10, 0, 0],
      [150, 100, 100],
      [-5, 100, 0],
      [NaN, 100, 0],
      [10, Infinity, 0],
    ])('debe calcular %s sobre %s', (valor, total, esperado) => {
      expect(component.calcularPorcentaje(valor, total))
        .toBe(esperado);
    });

    it.each([
      [-5, 0],
      [50, 50],
      [125, 100],
      [NaN, 0],
    ])('debe normalizar el porcentaje %s', (valor, esperado) => {
      expect(component.normalizarPorcentaje(valor))
        .toBe(esperado);
    });

    it('debe formatear moneda argentina', () => {
      expect(component.formatearMoneda(100000))
        .toContain('100.000,00');
    });

    it('debe formatear porcentajes', () => {
      expect(component.formatearPorcentaje(25.5))
        .toBe('25,5 %');
    });

    it('debe formatear la fecha sin desplazamientos', () => {
      expect(component.formatearFecha('2026-12-12'))
        .toBe('12/12/2026');
    });

    it('debe manejar fechas inválidas', () => {
      expect(component.formatearFecha('incorrecta'))
        .toBe('Sin información');
    });
  });

  describe('Interfaz', () => {
    beforeEach(async () => {
      iniciar();
      await fixture.whenStable();
    });

    it('debe mostrar los cuatro indicadores', () => {
      expect(
        fixture.nativeElement.querySelectorAll('.stat-card').length,
      ).toBe(4);
    });

    it('debe mostrar el importe total', () => {
      expect(
        fixture.nativeElement.querySelector('.stat-total').textContent,
      ).toContain('100.000,00');
    });

    it('debe mostrar el total en efectivo', () => {
      expect(
        fixture.nativeElement.querySelector('.stat-cash').textContent,
      ).toContain('40.000,00');
    });

    it('debe mostrar el total electrónico', () => {
      expect(
        fixture.nativeElement.querySelector('.stat-electronic').textContent,
      ).toContain('60.000,00');
    });

    it('debe mostrar dos métodos de pago', () => {
      expect(
        fixture.nativeElement.querySelectorAll('tbody tr').length,
      ).toBe(2);
    });

    it('debe mostrar los nombres de los métodos', () => {
      expect(textoPantalla()).toContain('Transferencia bancaria');
      expect(textoPantalla()).toContain('Efectivo');
    });

    it('debe mostrar las dos barras del gráfico', () => {
      expect(
        fixture.nativeElement.querySelectorAll('.chart-bar').length,
      ).toBe(2);
    });

    it('debe mostrar una barra correspondiente al efectivo', () => {
      expect(
        fixture.nativeElement.querySelectorAll('.cash-bar').length,
      ).toBe(1);
    });

    it('debe representar el porcentaje electrónico', () => {
      const barra: HTMLElement =
        fixture.nativeElement.querySelector('.chart-bar');

      expect(barra.style.width).toBe('60%');
    });

    it('debe representar el porcentaje en efectivo', () => {
      const barra: HTMLElement =
        fixture.nativeElement.querySelector('.cash-bar');

      expect(barra.style.width).toBe('40%');
    });

    it('debe identificar los tipos de cobro', () => {
      expect(
        fixture.nativeElement.querySelector('.status-cash'),
      ).toBeTruthy();

      expect(
        fixture.nativeElement.querySelector('.status-electronic'),
      ).toBeTruthy();
    });

    it('debe mostrar el total de la tabla', () => {
      expect(
        fixture.nativeElement.querySelector('tfoot .amount').textContent,
      ).toContain('100.000,00');
    });

    it('debe mostrar el período consultado', () => {
      expect(
        fixture.nativeElement.querySelector('.period-information'),
      ).toBeTruthy();
    });

    it('debe mostrar el aviso de filtros modificados', () => {
      component.actualizarDesde('2020-01-01');
      fixture.detectChanges();

      expect(textoPantalla()).toContain(
        'Los filtros fueron modificados.',
      );
    });

    it('debe mostrar los errores de validación', () => {
      establecerPeriodo('', '');
      component.consultarReporte();
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.alert-error'),
      ).toBeTruthy();
    });

    it('debe consultar mediante el formulario', () => {
      vi.clearAllMocks();

      fixture.nativeElement
        .querySelector('.period-form')
        .dispatchEvent(new Event('submit', {
          bubbles: true,
          cancelable: true,
        }));

      expect(reporteServiceMock.getCobrosPorMetodo)
        .toHaveBeenCalledTimes(1);
    });

    it('debe restablecer mediante el botón correspondiente', () => {
      vi.clearAllMocks();

      fixture.nativeElement
        .querySelector('.button-secondary')
        .click();

      expect(reporteServiceMock.getCobrosPorMetodo)
        .toHaveBeenCalledTimes(1);
    });

    it('debe cerrar la alerta mediante el botón', () => {
      component.errorMessage.set('Error de prueba');
      fixture.detectChanges();

      fixture.nativeElement.querySelector('.alert-close').click();

      expect(component.errorMessage()).toBe('');
    });
  });
});