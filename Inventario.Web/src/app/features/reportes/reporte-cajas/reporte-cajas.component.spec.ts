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

import { ReporteCajasComponent } from './reporte-cajas.component';
import { ReporteService } from '../../../core/services/reporte.service';
import { AuthService } from '../../../core/services/auth.service';
import { Permisos } from '../../../core/constants/permisos.constants';
import { ReporteCajasDto } from '../../../models/reporte.model';

describe('ReporteCajasComponent', () => {
  let fixture: ComponentFixture<ReporteCajasComponent>;
  let component: ReporteCajasComponent;

  const permiso = signal(true);

  const reporteMock: ReporteCajasDto = {
    desde: '2026-12-01T00:00:00Z',
    hasta: '2026-12-13T00:00:00Z',
    cantidadCajas: 4,
    cajasAbiertas: 1,
    cajasCerradas: 3,
    totalCobros: 300000,
    totalEfectivo: 120000,
    totalElectronico: 180000,
    totalIngresos: 15000,
    totalEgresos: 8000,
    cajasCuadradas: 1,
    cajasConSobrante: 1,
    cajasConFaltante: 1,
    diferenciaTotal: -500,
    cajas: [
      {
        cajaId: 4,
        estado: 'Abierta',
        fechaApertura: '2026-12-12T03:44:00Z',
        fechaCierre: null,
        montoInicial: 20000,
        totalCobros: 0,
        cobrosEfectivo: 0,
        cobrosElectronicos: 0,
        totalIngresos: 0,
        totalEgresos: 0,
        montoEsperado: 20000,
        montoReal: null,
        diferencia: null,
        resultadoArqueo: 'Pendiente',
      },
      {
        cajaId: 3,
        estado: 'Cerrada',
        fechaApertura: '2026-12-10T12:00:00Z',
        fechaCierre: '2026-12-10T21:00:00Z',
        montoInicial: 50000,
        totalCobros: 100000,
        cobrosEfectivo: 40000,
        cobrosElectronicos: 60000,
        totalIngresos: 5000,
        totalEgresos: 2000,
        montoEsperado: 93000,
        montoReal: 93000,
        diferencia: 0,
        resultadoArqueo: 'Caja cuadrada',
      },
      {
        cajaId: 2,
        estado: 'Cerrada',
        fechaApertura: '2026-12-09T12:00:00Z',
        fechaCierre: '2026-12-09T21:00:00Z',
        montoInicial: 20000,
        totalCobros: 100000,
        cobrosEfectivo: 40000,
        cobrosElectronicos: 60000,
        totalIngresos: 5000,
        totalEgresos: 3000,
        montoEsperado: 62000,
        montoReal: 63000,
        diferencia: 1000,
        resultadoArqueo: 'Sobrante',
      },
      {
        cajaId: 1,
        estado: 'Cerrada',
        fechaApertura: '2026-12-08T12:00:00Z',
        fechaCierre: '2026-12-08T21:00:00Z',
        montoInicial: 20000,
        totalCobros: 100000,
        cobrosEfectivo: 40000,
        cobrosElectronicos: 60000,
        totalIngresos: 5000,
        totalEgresos: 3000,
        montoEsperado: 62000,
        montoReal: 60500,
        diferencia: -1500,
        resultadoArqueo: 'Faltante',
      },
    ],
  };

  const reporteVacioMock: ReporteCajasDto = {
    desde: reporteMock.desde,
    hasta: reporteMock.hasta,
    cantidadCajas: 0,
    cajasAbiertas: 0,
    cajasCerradas: 0,
    totalCobros: 0,
    totalEfectivo: 0,
    totalElectronico: 0,
    totalIngresos: 0,
    totalEgresos: 0,
    cajasCuadradas: 0,
    cajasConSobrante: 0,
    cajasConFaltante: 0,
    diferenciaTotal: 0,
    cajas: [],
  };

  const reporteServiceMock = {
    getReporteCajas: vi.fn(),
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

    reporteServiceMock.getReporteCajas
      .mockReset()
      .mockReturnValue(of(reporteMock));

    await TestBed.configureTestingModule({
      imports: [ReporteCajasComponent],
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

    fixture = TestBed.createComponent(ReporteCajasComponent);
    component = fixture.componentInstance;
  });

  describe('Inicialización', () => {
    it('debe crear el componente', () => {
      iniciar();
      expect(component).toBeTruthy();
    });

    it('debe consultar inicialmente', () => {
      iniciar();

      expect(reporteServiceMock.getReporteCajas)
        .toHaveBeenCalledTimes(1);
    });

    it('debe establecer un período de treinta días', () => {
      iniciar();

      expect(
        (new Date(component.hasta()).getTime() -
          new Date(component.desde()).getTime()) / 86400000 + 1,
      ).toBe(30);
    });

    it('debe almacenar el resultado recibido', () => {
      iniciar();
      expect(component.resultado()).toEqual(reporteMock);
    });

    it('debe finalizar la carga inicial', () => {
      iniciar();
      expect(component.isLoading()).toBe(false);
    });

    it('debe iniciar con todos los estados', () => {
      expect(component.filtroEstado()).toBe('todos');
    });
  });

  describe('Permisos', () => {
    it('debe comprobar el permiso correspondiente', () => {
      iniciar();

      expect(authServiceMock.hasPermission)
        .toHaveBeenCalledWith(Permisos.ReportesVer);
    });

    it('no debe consultar sin permiso', () => {
      permiso.set(false);
      iniciar();

      expect(reporteServiceMock.getReporteCajas)
        .not.toHaveBeenCalled();
    });

    it('debe mostrar el acceso denegado', () => {
      permiso.set(false);
      iniciar();

      expect(textoPantalla()).toContain(
        'No tenés permisos para consultar este reporte.',
      );
    });

    it('debe ocultar los filtros sin permiso', () => {
      permiso.set(false);
      iniciar();

      expect(
        fixture.nativeElement.querySelector('.period-form'),
      ).toBeNull();
    });

    it('debe ocultar resultados al perder el permiso', () => {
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

    it('debe obtener la cantidad de cajas', () => {
      expect(component.cantidadCajas()).toBe(4);
    });

    it('debe obtener las cajas abiertas', () => {
      expect(component.cajasAbiertas()).toBe(1);
    });

    it('debe obtener las cajas cerradas', () => {
      expect(component.cajasCerradas()).toBe(3);
    });

    it('debe obtener el total cobrado', () => {
      expect(component.totalCobros()).toBe(300000);
    });

    it('debe obtener el total en efectivo', () => {
      expect(component.totalEfectivo()).toBe(120000);
    });

    it('debe obtener el total electrónico', () => {
      expect(component.totalElectronico()).toBe(180000);
    });

    it('debe obtener los ingresos adicionales', () => {
      expect(component.totalIngresos()).toBe(15000);
    });

    it('debe obtener los egresos', () => {
      expect(component.totalEgresos()).toBe(8000);
    });

    it('debe obtener las cajas cuadradas', () => {
      expect(component.cajasCuadradas()).toBe(1);
    });

    it('debe obtener las cajas con sobrante', () => {
      expect(component.cajasConSobrante()).toBe(1);
    });

    it('debe obtener las cajas con faltante', () => {
      expect(component.cajasConFaltante()).toBe(1);
    });

    it('debe conservar una diferencia total negativa', () => {
      expect(component.diferenciaTotal()).toBe(-500);
    });

    it('debe calcular el porcentaje de efectivo', () => {
      expect(component.porcentajeEfectivo()).toBe(40);
    });

    it('debe calcular el porcentaje electrónico', () => {
      expect(component.porcentajeElectronico()).toBe(60);
    });

    it('debe conservar importes pendientes como nulos', () => {
      expect(component.cajas()[0].montoReal).toBeNull();
      expect(component.cajas()[0].diferencia).toBeNull();
    });
  });

  describe('Filtros de período', () => {
    beforeEach(() => {
      iniciar();
      vi.clearAllMocks();
    });

    it('debe enviar correctamente el período UTC', () => {
      establecerPeriodo('2026-12-01', '2026-12-12');
      component.consultarReporte();

      expect(reporteServiceMock.getReporteCajas)
        .toHaveBeenCalledWith({
          desde: '2026-12-01T00:00:00.000Z',
          hasta: '2026-12-13T00:00:00.000Z',
        });
    });

    it('debe permitir consultar un único día', () => {
      establecerPeriodo('2026-12-12', '2026-12-12');
      component.consultarReporte();

      expect(reporteServiceMock.getReporteCajas)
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

      expect(reporteServiceMock.getReporteCajas)
        .not.toHaveBeenCalled();
    });

    it('debe aceptar un período de 366 días', () => {
      establecerPeriodo('2024-01-01', '2024-12-31');
      component.consultarReporte();

      expect(component.errorValidacion()).toBe('');

      expect(reporteServiceMock.getReporteCajas)
        .toHaveBeenCalledTimes(1);
    });

    it('debe reconocer filtros modificados', () => {
      component.actualizarDesde('2020-01-01');
      expect(component.filtrosModificados()).toBe(true);
    });

    it('debe limpiar el aviso después de consultar', () => {
      establecerPeriodo('2026-12-01', '2026-12-12');
      component.consultarReporte();

      expect(component.filtrosModificados()).toBe(false);
    });

    it('debe conservar resultados si el período no es válido', () => {
      establecerPeriodo('', '');
      component.consultarReporte();

      expect(component.resultado()).toEqual(reporteMock);
    });

    it('debe limpiar los errores de validación al modificar fechas', () => {
      component.errorValidacion.set('Error');
      component.actualizarDesde('2026-12-01');
      expect(component.errorValidacion()).toBe('');

      component.errorValidacion.set('Error');
      component.actualizarHasta('2026-12-12');
      expect(component.errorValidacion()).toBe('');
    });

    it('debe restablecer el período y consultar', () => {
      component.restablecerPeriodo();

      expect(reporteServiceMock.getReporteCajas)
        .toHaveBeenCalledTimes(1);

      expect(
        (new Date(component.hasta()).getTime() -
          new Date(component.desde()).getTime()) / 86400000 + 1,
      ).toBe(30);
    });
  });

  describe('Filtro por estado', () => {
    beforeEach(() => {
      iniciar();
      vi.clearAllMocks();
    });

    it('debe mostrar todas las cajas inicialmente', () => {
      expect(component.cajasFiltradas()).toHaveLength(4);
    });

    it('debe filtrar las cajas abiertas', () => {
      component.cambiarFiltroEstado('Abierta');

      expect(component.cajasFiltradas()).toHaveLength(1);
      expect(component.cajasFiltradas()[0].cajaId).toBe(4);
    });

    it('debe filtrar las cajas cerradas', () => {
      component.cambiarFiltroEstado('Cerrada');

      expect(component.cajasFiltradas()).toHaveLength(3);
    });

    it('debe permitir restablecer todos los estados', () => {
      component.cambiarFiltroEstado('Abierta');
      component.cambiarFiltroEstado('todos');

      expect(component.cajasFiltradas()).toHaveLength(4);
    });

    it('no debe realizar solicitudes al filtrar por estado', () => {
      component.cambiarFiltroEstado('Cerrada');

      expect(reporteServiceMock.getReporteCajas)
        .not.toHaveBeenCalled();
    });

    it('no debe modificar los indicadores generales', () => {
      component.cambiarFiltroEstado('Abierta');

      expect(component.cantidadCajas()).toBe(4);
      expect(component.totalCobros()).toBe(300000);
    });

    it('debe restablecer el estado junto con el período', () => {
      component.cambiarFiltroEstado('Cerrada');
      component.restablecerPeriodo();

      expect(component.filtroEstado()).toBe('todos');
    });
  });

  describe('Estado de carga', () => {
    let respuesta: Subject<ReporteCajasDto>;

    beforeEach(async () => {
      respuesta = new Subject<ReporteCajasDto>();

      reporteServiceMock.getReporteCajas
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

      expect(reporteServiceMock.getReporteCajas)
        .toHaveBeenCalledTimes(1);
    });

    it('debe mostrar el mensaje de carga', () => {
      expect(textoPantalla()).toContain(
        'Generando reporte de cajas...',
      );
    });

    it.each([
      '#cajas-desde',
      '#cajas-hasta',
      '.button-primary',
      '.button-secondary',
    ])('debe deshabilitar el control %s', selector => {
      const elemento: HTMLInputElement | HTMLButtonElement =
        fixture.nativeElement.querySelector(selector);

      expect(elemento.disabled).toBe(true);
    });

    it('debe finalizar la carga al recibir la respuesta', () => {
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

  describe('Gestión de errores', () => {
    it.each([
      [0, 'No se pudo establecer conexión'],
      [400, 'El período seleccionado no es válido'],
      [401, 'Tu sesión ha expirado'],
      [403, 'No tenés permisos'],
      [429, 'Demasiadas solicitudes'],
      [500, 'Ocurrió un error interno'],
      [503, 'No se pudo generar el reporte de cajas'],
    ] as const)('debe manejar el error HTTP %i', (status, mensaje) => {
      reporteServiceMock.getReporteCajas.mockReturnValue(
        throwError(() => new HttpErrorResponse({ status })),
      );

      iniciar();

      expect(component.errorMessage()).toContain(mensaje);
      expect(component.isLoading()).toBe(false);
    });

    it('debe mostrar mensajes personalizados del servidor', () => {
      reporteServiceMock.getReporteCajas.mockReturnValue(
        throwError(() => new HttpErrorResponse({
          status: 400,
          error: 'Período incorrecto.',
        })),
      );

      iniciar();

      expect(component.errorMessage()).toBe('Período incorrecto.');
    });

    it('debe permitir reintentar después de un error', () => {
      reporteServiceMock.getReporteCajas.mockReturnValueOnce(
        throwError(() => new HttpErrorResponse({ status: 500 })),
      );

      iniciar();
      component.consultarReporte();

      expect(component.errorMessage()).toBe('');
      expect(component.resultado()).toEqual(reporteMock);
    });

    it('debe eliminar resultados anteriores ante un error', () => {
      iniciar();

      reporteServiceMock.getReporteCajas.mockReturnValue(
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

  describe('Resultados vacíos', () => {
    beforeEach(() => {
      reporteServiceMock.getReporteCajas
        .mockReturnValue(of(reporteVacioMock));

      iniciar();
    });

    it('debe devolver un listado vacío', () => {
      expect(component.cajas()).toEqual([]);
    });

    it('debe mostrar cero cajas', () => {
      expect(component.cantidadCajas()).toBe(0);
      expect(component.cajasAbiertas()).toBe(0);
      expect(component.cajasCerradas()).toBe(0);
    });

    it('debe mostrar cero importes', () => {
      expect(component.totalCobros()).toBe(0);
      expect(component.totalIngresos()).toBe(0);
      expect(component.totalEgresos()).toBe(0);
      expect(component.diferenciaTotal()).toBe(0);
    });

    it('debe evitar la división por cero', () => {
      expect(component.porcentajeEfectivo()).toBe(0);
      expect(component.porcentajeElectronico()).toBe(0);
    });

    it('debe mostrar la tabla vacía', () => {
      expect(textoPantalla()).toContain(
        'No hay cajas para mostrar.',
      );
    });
  });

  describe('Cálculos y formateo', () => {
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

    it('debe formatear moneda argentina', () => {
      expect(component.formatearMoneda(120000))
        .toContain('120.000,00');
    });

    it('debe conservar el signo de los importes negativos', () => {
      expect(component.formatearMoneda(-1500)).toContain('-');
      expect(component.formatearMoneda(-1500)).toContain('1.500,00');
    });

    it('debe distinguir valores nulos de importes en cero', () => {
      expect(component.formatearMoneda(null)).toBe('—');
      expect(component.formatearMoneda(0)).toContain('0,00');
    });

    it('debe formatear cantidades', () => {
      expect(component.formatearNumero(1500)).toBe('1.500');
    });

    it('debe formatear porcentajes', () => {
      expect(component.formatearPorcentaje(40)).toBe('40,0 %');
    });

    it('debe formatear fechas del período sin desplazamiento', () => {
      expect(component.formatearFechaPeriodo('2026-12-12'))
        .toBe('12/12/2026');
    });

    it('debe convertir fechas UTC al horario argentino', () => {
      expect(component.formatearFecha('2026-12-12T18:30:00Z'))
        .toContain('15:30');
    });

    it('debe interpretar fechas sin zona horaria como UTC', () => {
      expect(component.formatearFecha('2026-12-12T18:30:00'))
        .toContain('15:30');
    });

    it('debe manejar fechas de cierre nulas', () => {
      expect(component.formatearFecha(null)).toBe('—');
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

    it('debe mostrar los seis indicadores', () => {
      expect(
        fixture.nativeElement.querySelectorAll('.stat-card').length,
      ).toBe(6);
    });

    it.each([
      ['.stat-total strong', '4'],
      ['.stat-open strong', '1'],
      ['.stat-closed strong', '3'],
      ['.stat-collections strong', '300.000,00'],
      ['.stat-incomes strong', '15.000,00'],
      ['.stat-expenses strong', '8.000,00'],
    ])('debe mostrar correctamente el indicador %s', (selector, valor) => {
      expect(
        fixture.nativeElement.querySelector(selector).textContent,
      ).toContain(valor);
    });

    it('debe mostrar las cuatro cajas', () => {
      expect(
        fixture.nativeElement.querySelectorAll('tbody tr').length,
      ).toBe(4);
    });

    it('debe mostrar una caja abierta', () => {
      expect(
        fixture.nativeElement.querySelectorAll('.status-open').length,
      ).toBe(1);
    });

    it('debe mostrar tres cajas cerradas', () => {
      expect(
        fixture.nativeElement.querySelectorAll('.status-closed').length,
      ).toBe(3);
    });

    it.each([
      ['.status-balanced', 'Caja cuadrada'],
      ['.status-surplus', 'Sobrante'],
      ['.status-shortage', 'Faltante'],
      ['.status-pending', 'Pendiente'],
    ])('debe identificar el resultado %s', (selector, valor) => {
      expect(
        fixture.nativeElement.querySelector(selector).textContent,
      ).toContain(valor);
    });

    it('debe representar el porcentaje de efectivo', () => {
      const barra: HTMLElement =
        fixture.nativeElement.querySelector('.cash-bar');

      expect(barra.style.width).toBe('40%');
    });

    it('debe representar el porcentaje electrónico', () => {
      const barra: HTMLElement =
        fixture.nativeElement.querySelector('.electronic-bar');

      expect(barra.style.width).toBe('60%');
    });

    it('debe mostrar la diferencia total negativa', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.audit-total .shortage-value',
        ).textContent,
      ).toContain('500,00');
    });

    it('debe mostrar guiones para los importes pendientes', () => {
      expect(
        fixture.nativeElement.querySelector(
          'tbody tr:first-child .difference',
        ).textContent.trim(),
      ).toBe('—');
    });

    it('debe actualizar la tabla al filtrar cajas abiertas', () => {
      component.cambiarFiltroEstado('Abierta');
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelectorAll('tbody tr').length,
      ).toBe(1);
    });

    it('debe actualizar la tabla al filtrar cajas cerradas', () => {
      component.cambiarFiltroEstado('Cerrada');
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelectorAll('tbody tr').length,
      ).toBe(3);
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
        fixture.nativeElement.querySelector('.validation-error'),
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

      expect(reporteServiceMock.getReporteCajas)
        .toHaveBeenCalledTimes(1);
    });

    it('debe restablecer mediante el botón correspondiente', () => {
      vi.clearAllMocks();

      fixture.nativeElement
        .querySelector('.button-secondary')
        .click();

      expect(reporteServiceMock.getReporteCajas)
        .toHaveBeenCalledTimes(1);
    });

    it('debe cerrar la alerta de error mediante el botón', () => {
      component.errorMessage.set('Error de prueba');
      fixture.detectChanges();

      fixture.nativeElement.querySelector('.alert-close').click();

      expect(component.errorMessage()).toBe('');
    });

    it('debe aclarar el alcance del filtro de fechas', () => {
      expect(
        fixture.nativeElement.querySelector('.information-note')
          .textContent,
      ).toContain(
        'todas las operaciones de las cajas',
      );
    });
  });
});