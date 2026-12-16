import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';

import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { of, Subject, throwError } from 'rxjs';
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { ReporteComercialComponent } from './reporte-comercial.component';
import { ReporteService } from '../../../core/services/reporte.service';
import { AuthService } from '../../../core/services/auth.service';
import { Permisos } from '../../../core/constants/permisos.constants';

import {
  ReporteVentasDto,
  ReporteComprasDto,
} from '../../../models/reporte.model';

describe('ReporteComercialComponent', () => {
  let fixture: ComponentFixture<ReporteComercialComponent>;
  let component: ReporteComercialComponent;

  const permiso = signal(true);

  const ventasMock: ReporteVentasDto = {
    desde: '2026-12-01T00:00:00Z',
    hasta: '2026-12-13T00:00:00Z',
    cantidadVentas: 5,
    totalVentas: 150000,
    promedioVenta: 30000,
    ventasPorDia: [
      {
        fecha: '2026-12-01',
        cantidad: 2,
        total: 50000,
      },
      {
        fecha: '2026-12-02',
        cantidad: 3,
        total: 100000,
      },
    ],
  };

  const comprasMock: ReporteComprasDto = {
    desde: '2026-12-01T00:00:00Z',
    hasta: '2026-12-13T00:00:00Z',
    cantidadCompras: 4,
    totalCompras: 200000,
    promedioCompra: 50000,
    comprasPorDia: [
      {
        fecha: '2026-12-01',
        cantidad: 1,
        total: 50000,
      },
      {
        fecha: '2026-12-02',
        cantidad: 3,
        total: 150000,
      },
    ],
  };

  const reporteServiceMock = {
    getReporteVentas: vi.fn(),
    getReporteCompras: vi.fn(),
  };

  const authServiceMock = {
    hasPermission: vi.fn(
      (codigo: string) =>
        codigo === Permisos.ReportesVer && permiso(),
    ),
  };

  function iniciar(
    tipo: 'ventas' | 'compras' = 'ventas',
  ): void {
    fixture.componentRef.setInput('tipo', tipo);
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

    reporteServiceMock.getReporteVentas
      .mockReset()
      .mockReturnValue(of(ventasMock));

    reporteServiceMock.getReporteCompras
      .mockReset()
      .mockReturnValue(of(comprasMock));

    await TestBed.configureTestingModule({
      imports: [ReporteComercialComponent],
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
      ReporteComercialComponent,
    );

    component = fixture.componentInstance;
  });

  describe('Inicialización', () => {
    it('debe crear el componente', () => {
      iniciar();

      expect(component).toBeTruthy();
    });

    it('debe establecer la fecha inicial', () => {
      iniciar();

      expect(component.desde()).toMatch(
        /^\d{4}-\d{2}-\d{2}$/,
      );
    });

    it('debe establecer la fecha final', () => {
      iniciar();

      expect(component.hasta()).toMatch(
        /^\d{4}-\d{2}-\d{2}$/,
      );
    });

    it('debe establecer un período de 30 días inclusive', () => {
      iniciar();

      const desde = new Date(component.desde());
      const hasta = new Date(component.hasta());

      expect(
        (hasta.getTime() - desde.getTime()) /
          86400000 + 1,
      ).toBe(30);
    });

    it('debe consultar ventas al inicializar', () => {
      iniciar('ventas');

      expect(
        reporteServiceMock.getReporteVentas,
      ).toHaveBeenCalledTimes(1);
    });

    it('no debe consultar compras cuando el reporte es de ventas', () => {
      iniciar('ventas');

      expect(
        reporteServiceMock.getReporteCompras,
      ).not.toHaveBeenCalled();
    });

    it('debe consultar compras al inicializar', () => {
      iniciar('compras');

      expect(
        reporteServiceMock.getReporteCompras,
      ).toHaveBeenCalledTimes(1);
    });

    it('no debe consultar ventas cuando el reporte es de compras', () => {
      iniciar('compras');

      expect(
        reporteServiceMock.getReporteVentas,
      ).not.toHaveBeenCalled();
    });
  });

  describe('Permisos', () => {
    it('debe reconocer el permiso para ver reportes', () => {
      iniciar();

      expect(
        component.puedeVerReportes(),
      ).toBe(true);
    });

    it('debe reconocer la ausencia del permiso', () => {
      permiso.set(false);

      iniciar();

      expect(
        component.puedeVerReportes(),
      ).toBe(false);
    });

    it('no debe consultar ventas sin permiso', () => {
      permiso.set(false);

      iniciar();

      expect(
        reporteServiceMock.getReporteVentas,
      ).not.toHaveBeenCalled();
    });

    it('no debe consultar compras sin permiso', () => {
      permiso.set(false);

      iniciar('compras');

      expect(
        reporteServiceMock.getReporteCompras,
      ).not.toHaveBeenCalled();
    });

    it('debe mostrar un mensaje de acceso denegado', () => {
      permiso.set(false);

      iniciar();

      expect(textoPantalla()).toContain(
        'No tenés permisos para consultar este reporte.',
      );
    });

    it('no debe mostrar los filtros sin permiso', () => {
      permiso.set(false);

      iniciar();

      expect(
        fixture.nativeElement.querySelector('.period-form'),
      ).toBeNull();
    });
  });

  describe('Reporte de ventas', () => {
    beforeEach(() => {
      iniciar('ventas');
    });

    it('debe reconocer el reporte de ventas', () => {
      expect(
        component.esReporteVentas(),
      ).toBe(true);
    });

    it('debe mostrar el nombre de las operaciones', () => {
      expect(component.nombreOperaciones()).toBe(
        'ventas',
      );
    });

    it('debe almacenar el resultado', () => {
      expect(component.resultado()).not.toBeNull();
    });

    it('debe obtener la cantidad de ventas', () => {
      expect(component.cantidadOperaciones()).toBe(5);
    });

    it('debe obtener el total vendido', () => {
      expect(component.importeTotal()).toBe(150000);
    });

    it('debe obtener el promedio de las ventas', () => {
      expect(component.importePromedio()).toBe(30000);
    });

    it('debe obtener los movimientos diarios', () => {
      expect(component.movimientos()).toEqual(
        ventasMock.ventasPorDia,
      );
    });

    it('debe obtener la cantidad de días con actividad', () => {
      expect(component.cantidadDias()).toBe(2);
    });

    it('debe reconocer que existen movimientos', () => {
      expect(component.hayMovimientos()).toBe(true);
    });

    it('debe obtener el importe máximo', () => {
      expect(component.importeMaximo()).toBe(100000);
    });

    it('debe calcular el porcentaje del primer movimiento', () => {
      expect(
        component.movimientosGrafico()[0].porcentaje,
      ).toBe(50);
    });

    it('debe calcular el porcentaje del mayor movimiento', () => {
      expect(
        component.movimientosGrafico()[1].porcentaje,
      ).toBe(100);
    });

    it('debe finalizar la carga', () => {
      expect(component.isLoading()).toBe(false);
    });

    it('debe almacenar el período consultado', () => {
      expect(component.periodoConsultado()).toEqual({
        desde: component.desde(),
        hasta: component.hasta(),
      });
    });
  });

  describe('Reporte de compras', () => {
    beforeEach(() => {
      iniciar('compras');
    });

    it('debe reconocer el reporte de compras', () => {
      expect(
        component.esReporteVentas(),
      ).toBe(false);
    });

    it('debe utilizar el nombre compras', () => {
      expect(component.nombreOperaciones()).toBe(
        'compras',
      );
    });

    it('debe obtener la cantidad de compras', () => {
      expect(component.cantidadOperaciones()).toBe(4);
    });

    it('debe obtener el importe total', () => {
      expect(component.importeTotal()).toBe(200000);
    });

    it('debe obtener el promedio de compra', () => {
      expect(component.importePromedio()).toBe(50000);
    });

    it('debe obtener los movimientos diarios', () => {
      expect(component.movimientos()).toEqual(
        comprasMock.comprasPorDia,
      );
    });

    it('debe obtener el importe máximo de compras', () => {
      expect(component.importeMaximo()).toBe(150000);
    });

    it('debe calcular los porcentajes de compras', () => {
      expect(
        component.movimientosGrafico()[0].porcentaje,
      ).toBeCloseTo(33.3333, 3);

      expect(
        component.movimientosGrafico()[1].porcentaje,
      ).toBe(100);
    });
  });

  describe('Filtros de período', () => {
    beforeEach(() => {
      iniciar();

      vi.clearAllMocks();
    });

    it('debe actualizar la fecha inicial', () => {
      component.actualizarDesde('2026-12-01');

      expect(component.desde()).toBe('2026-12-01');
    });

    it('debe actualizar la fecha final', () => {
      component.actualizarHasta('2026-12-10');

      expect(component.hasta()).toBe('2026-12-10');
    });

    it('debe enviar la fecha inicial en UTC', () => {
      establecerPeriodo('2026-12-01', '2026-12-10');

      component.consultarReporte();

      expect(
        reporteServiceMock.getReporteVentas,
      ).toHaveBeenCalledWith({
        desde: '2026-12-01T00:00:00.000Z',
        hasta: '2026-12-11T00:00:00.000Z',
      });
    });

    it('debe incluir el último día seleccionado', () => {
      establecerPeriodo('2026-12-01', '2026-12-31');

      component.consultarReporte();

      expect(
        reporteServiceMock.getReporteVentas,
      ).toHaveBeenCalledWith({
        desde: '2026-12-01T00:00:00.000Z',
        hasta: '2027-01-01T00:00:00.000Z',
      });
    });

    it('debe permitir consultar un único día', () => {
      establecerPeriodo('2026-12-10', '2026-12-10');

      component.consultarReporte();

      expect(
        reporteServiceMock.getReporteVentas,
      ).toHaveBeenCalledWith({
        desde: '2026-12-10T00:00:00.000Z',
        hasta: '2026-12-11T00:00:00.000Z',
      });
    });

    it('debe permitir un período de 366 días', () => {
      establecerPeriodo('2024-01-01', '2024-12-31');

      component.consultarReporte();

      expect(component.errorValidacion()).toBe('');

      expect(
        reporteServiceMock.getReporteVentas,
      ).toHaveBeenCalledTimes(1);
    });

    it('debe rechazar un período superior a 366 días', () => {
      establecerPeriodo('2024-01-01', '2025-01-01');

      component.consultarReporte();

      expect(component.errorValidacion()).toContain(
        '366 días',
      );

      expect(
        reporteServiceMock.getReporteVentas,
      ).not.toHaveBeenCalled();
    });

    it('debe rechazar una fecha inicial vacía', () => {
      establecerPeriodo('', '2026-12-10');

      component.consultarReporte();

      expect(component.errorValidacion()).not.toBe('');

      expect(
        reporteServiceMock.getReporteVentas,
      ).not.toHaveBeenCalled();
    });

    it('debe rechazar una fecha final vacía', () => {
      establecerPeriodo('2026-12-01', '');

      component.consultarReporte();

      expect(component.errorValidacion()).not.toBe('');
    });

    it('debe rechazar un formato de fecha incorrecto', () => {
      establecerPeriodo('01/12/2026', '2026-12-10');

      component.consultarReporte();

      expect(component.errorValidacion()).not.toBe('');
    });

    it('debe rechazar una fecha inexistente', () => {
      establecerPeriodo('2026-02-30', '2026-03-10');

      component.consultarReporte();

      expect(component.errorValidacion()).not.toBe('');
    });

    it('debe rechazar una fecha inicial posterior a la final', () => {
      establecerPeriodo('2026-12-10', '2026-12-01');

      component.consultarReporte();

      expect(component.errorValidacion()).toContain(
        'posterior',
      );

      expect(
        reporteServiceMock.getReporteVentas,
      ).not.toHaveBeenCalled();
    });

    it('debe aceptar el día adicional de un año bisiesto', () => {
      establecerPeriodo('2024-02-29', '2024-02-29');

      component.consultarReporte();

      expect(component.errorValidacion()).toBe('');

      expect(
        reporteServiceMock.getReporteVentas,
      ).toHaveBeenCalledTimes(1);
    });

    it('debe limpiar la validación al modificar desde', () => {
      component.errorValidacion.set('Error');

      component.actualizarDesde('2026-12-01');

      expect(component.errorValidacion()).toBe('');
    });

    it('debe limpiar la validación al modificar hasta', () => {
      component.errorValidacion.set('Error');

      component.actualizarHasta('2026-12-10');

      expect(component.errorValidacion()).toBe('');
    });

    it('debe reconocer filtros modificados', () => {
      component.actualizarDesde('2020-01-01');

      expect(component.filtrosModificados()).toBe(true);
    });

    it('debe reconocer filtros sin modificaciones', () => {
      expect(component.filtrosModificados()).toBe(false);
    });

    it('debe limpiar el estado de filtros modificados al consultar', () => {
      establecerPeriodo('2026-12-01', '2026-12-10');

      component.consultarReporte();

      expect(component.filtrosModificados()).toBe(false);
    });

    it('debe restablecer el período predeterminado', () => {
      establecerPeriodo('2026-01-01', '2026-01-05');

      component.restablecerPeriodo();

      const desde = new Date(component.desde());
      const hasta = new Date(component.hasta());

      expect(
        (hasta.getTime() - desde.getTime()) /
          86400000 + 1,
      ).toBe(30);
    });

    it('debe consultar al restablecer el período', () => {
      component.restablecerPeriodo();

      expect(
        reporteServiceMock.getReporteVentas,
      ).toHaveBeenCalledTimes(1);
    });

    it('debe conservar los resultados si la validación falla', () => {
      const resultadoAnterior = component.resultado();

      establecerPeriodo('', '');

      component.consultarReporte();

      expect(component.resultado()).toEqual(
        resultadoAnterior,
      );
    });
  });

  describe('Estado de carga', () => {
    let respuesta: Subject<ReporteVentasDto>;

    beforeEach(() => {
      respuesta = new Subject<ReporteVentasDto>();

      reporteServiceMock.getReporteVentas
        .mockReturnValue(respuesta.asObservable());

      iniciar();
    });

    it('debe activar el estado de carga', () => {
      expect(component.isLoading()).toBe(true);
    });

    it('no debe duplicar solicitudes durante la carga', () => {
      component.consultarReporte();

      expect(
        reporteServiceMock.getReporteVentas,
      ).toHaveBeenCalledTimes(1);
    });

    it('no debe restablecer durante la carga', () => {
      component.restablecerPeriodo();

      expect(
        reporteServiceMock.getReporteVentas,
      ).toHaveBeenCalledTimes(1);
    });

    it('debe mostrar el mensaje de carga', () => {
      expect(textoPantalla()).toContain(
        'Generando reporte...',
      );
    });

    it('debe deshabilitar la fecha inicial', () => {
      const input: HTMLInputElement =
        fixture.nativeElement.querySelector(
          '#reporte-desde',
        );

      expect(input.disabled).toBe(true);
    });

    it('debe deshabilitar la fecha final', () => {
      const input: HTMLInputElement =
        fixture.nativeElement.querySelector(
          '#reporte-hasta',
        );

      expect(input.disabled).toBe(true);
    });

    it('debe deshabilitar el botón Consultar', () => {
      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          'button[type="submit"]',
        );

      expect(boton.disabled).toBe(true);
    });

    it('debe deshabilitar el botón Restablecer', () => {
      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '.button-secondary',
        );

      expect(boton.disabled).toBe(true);
    });

    it('debe finalizar cuando la solicitud se completa', () => {
      respuesta.next(ventasMock);
      respuesta.complete();

      expect(component.isLoading()).toBe(false);
    });

    it('debe almacenar el resultado recibido', () => {
      respuesta.next(ventasMock);
      respuesta.complete();

      expect(component.importeTotal()).toBe(150000);
    });

    it('debe cancelar la suscripción al destruir el componente', () => {
      fixture.destroy();

      expect(respuesta.observed).toBe(false);
    });
  });

  describe('Gestión de errores', () => {
    const errores = [
      {
        status: 0,
        mensaje: 'No se pudo establecer conexión con el servidor.',
      },
      {
        status: 400,
        mensaje: 'El período seleccionado no es válido.',
      },
      {
        status: 401,
        mensaje: 'Tu sesión ha expirado.',
      },
      {
        status: 403,
        mensaje: 'No tenés permisos para consultar reportes.',
      },
      {
        status: 429,
        mensaje: 'Demasiadas solicitudes. Intentá nuevamente más tarde.',
      },
      {
        status: 500,
        mensaje: 'Ocurrió un error interno en el servidor.',
      },
      {
        status: 503,
        mensaje: 'No se pudo generar el reporte solicitado.',
      },
    ];

    it.each(errores)(
      'debe manejar el error HTTP $status',
      ({ status, mensaje }) => {
        reporteServiceMock.getReporteVentas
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
      reporteServiceMock.getReporteVentas
        .mockReturnValue(
          throwError(
            () => new HttpErrorResponse({
              status: 400,
              error: 'El rango solicitado no es válido.',
            }),
          ),
        );

      iniciar();

      expect(component.errorMessage()).toBe(
        'El rango solicitado no es válido.',
      );
    });

    it('debe manejar errores del reporte de compras', () => {
      reporteServiceMock.getReporteCompras
        .mockReturnValue(
          throwError(
            () => new HttpErrorResponse({
              status: 500,
            }),
          ),
        );

      iniciar('compras');

      expect(component.errorMessage()).toContain(
        'error interno',
      );
    });

    it('debe limpiar el mensaje de error', () => {
      iniciar();

      component.errorMessage.set('Error');

      component.cerrarMensajeError();

      expect(component.errorMessage()).toBe('');
    });

    it('debe permitir reintentar después de un error', () => {
      reporteServiceMock.getReporteVentas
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
      expect(component.importeTotal()).toBe(150000);
    });

    it('debe eliminar los resultados anteriores cuando falla una nueva consulta', () => {
      iniciar();

      reporteServiceMock.getReporteVentas
        .mockReturnValue(
          throwError(
            () => new HttpErrorResponse({
              status: 500,
            }),
          ),
        );

      component.consultarReporte();

      expect(component.resultado()).toBeNull();
      expect(component.periodoConsultado()).toBeNull();
    });
  });

  describe('Resultados vacíos', () => {
    beforeEach(() => {
      reporteServiceMock.getReporteVentas
        .mockReturnValue(
          of({
            ...ventasMock,
            cantidadVentas: 0,
            totalVentas: 0,
            promedioVenta: 0,
            ventasPorDia: [],
          }),
        );

      iniciar();
    });

    it('debe mostrar cero operaciones', () => {
      expect(component.cantidadOperaciones()).toBe(0);
    });

    it('debe mostrar importe total cero', () => {
      expect(component.importeTotal()).toBe(0);
    });

    it('debe mostrar promedio cero', () => {
      expect(component.importePromedio()).toBe(0);
    });

    it('debe reconocer que no hay movimientos', () => {
      expect(component.hayMovimientos()).toBe(false);
    });

    it('debe devolver un gráfico vacío', () => {
      expect(component.movimientosGrafico()).toEqual([]);
    });

    it('debe mostrar el mensaje sin movimientos', () => {
      expect(textoPantalla()).toContain(
        'No hay movimientos registrados',
      );
    });

    it('debe mostrar la tabla vacía', () => {
      expect(textoPantalla()).toContain(
        'No hay registros para mostrar.',
      );
    });
  });

  describe('Procesamiento de movimientos', () => {
    it('debe ordenar los movimientos cronológicamente', () => {
      reporteServiceMock.getReporteVentas
        .mockReturnValue(
          of({
            ...ventasMock,
            ventasPorDia: [
              ...ventasMock.ventasPorDia,
            ].reverse(),
          }),
        );

      iniciar();

      expect(component.movimientos()[0].fecha).toBe(
        '2026-12-01',
      );
    });

    it('no debe modificar los movimientos originales', () => {
      const movimientos = [
        ...ventasMock.ventasPorDia,
      ].reverse();

      reporteServiceMock.getReporteVentas
        .mockReturnValue(
          of({
            ...ventasMock,
            ventasPorDia: movimientos,
          }),
        );

      iniciar();

      component.movimientos();

      expect(movimientos[0].fecha).toBe(
        '2026-12-02',
      );
    });

    it('debe evitar una división por cero en el gráfico', () => {
      reporteServiceMock.getReporteVentas
        .mockReturnValue(
          of({
            ...ventasMock,
            ventasPorDia: [
              {
                fecha: '2026-12-01',
                cantidad: 1,
                total: 0,
              },
            ],
          }),
        );

      iniciar();

      expect(
        component.movimientosGrafico()[0].porcentaje,
      ).toBe(0);
    });
  });

  describe('Formateo', () => {
    beforeEach(() => {
      iniciar();
    });

    it('debe formatear los importes en pesos argentinos', () => {
      expect(
        component.formatearMoneda(150000),
      ).toContain('150.000,00');
    });

    it('debe formatear los decimales', () => {
      expect(
        component.formatearMoneda(850.5),
      ).toContain('850,50');
    });

    it('debe formatear importes en cero', () => {
      expect(
        component.formatearMoneda(0),
      ).toContain('0,00');
    });

    it('debe formatear cantidades enteras', () => {
      expect(
        component.formatearNumero(1500),
      ).toBe('1.500');
    });

    it('debe formatear fechas sin modificar el día', () => {
      expect(
        component.formatearFecha('2026-12-01'),
      ).toBe('01/12/2026');
    });

    it('debe manejar una fecha vacía', () => {
      expect(
        component.formatearFecha(''),
      ).toBe('Sin información');
    });

    it('debe manejar una fecha incorrecta', () => {
      expect(
        component.formatearFecha('incorrecta'),
      ).toBe('Sin información');
    });

    it('debe manejar una fecha inexistente', () => {
      expect(
        component.formatearFecha('2026-02-30'),
      ).toBe('Sin información');
    });
  });

  describe('Interfaz', () => {
    beforeEach(() => {
      iniciar();
    });

    it('debe mostrar el título de los filtros', () => {
      expect(textoPantalla()).toContain(
        'Período del reporte',
      );
    });

    it('debe mostrar los tres indicadores', () => {
      expect(
        fixture.nativeElement.querySelectorAll('.stat-card')
          .length,
      ).toBe(3);
    });

    it('debe mostrar la cantidad de ventas', () => {
      expect(textoPantalla()).toContain(
        'Cantidad de ventas',
      );
    });

    it('debe mostrar el importe total', () => {
      expect(textoPantalla()).toContain('150.000,00');
    });

    it('debe mostrar el promedio', () => {
      expect(textoPantalla()).toContain('30.000,00');
    });

    it('debe mostrar el gráfico diario', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.chart-container',
        ),
      ).toBeTruthy();
    });

    it('debe mostrar una barra por movimiento', () => {
      expect(
        fixture.nativeElement.querySelectorAll(
          '.chart-bar',
        ).length,
      ).toBe(2);
    });

    it('debe mostrar las dos filas de resultados', () => {
      expect(
        fixture.nativeElement.querySelectorAll(
          'tbody tr',
        ).length,
      ).toBe(2);
    });

    it('debe mostrar el total de la tabla', () => {
      expect(
        fixture.nativeElement.querySelector('tfoot')
          .textContent,
      ).toContain('150.000,00');
    });

    it('debe mostrar el período consultado', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.period-information',
        ),
      ).toBeTruthy();
    });

    it('debe mostrar un aviso cuando cambian los filtros', () => {
      component.actualizarDesde('2020-01-01');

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

    it('debe consultar mediante el formulario', () => {
      vi.clearAllMocks();

      const formulario: HTMLFormElement =
        fixture.nativeElement.querySelector(
          '.period-form',
        );

      formulario.dispatchEvent(
        new Event('submit', {
          bubbles: true,
          cancelable: true,
        }),
      );

      expect(
        reporteServiceMock.getReporteVentas,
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
        reporteServiceMock.getReporteVentas,
      ).toHaveBeenCalledTimes(1);
    });
  });

  describe('Interfaz de compras', () => {
    beforeEach(() => {
      iniciar('compras');
    });

    it('debe mostrar la cantidad de compras', () => {
      expect(textoPantalla()).toContain(
        'Cantidad de compras',
      );
    });

    it('debe mostrar el total de compras', () => {
      expect(textoPantalla()).toContain(
        '200.000,00',
      );
    });

    it('debe mostrar el título del gráfico de compras', () => {
      expect(textoPantalla()).toContain(
        'Evolución diaria de compras',
      );
    });

    it('debe aplicar los estilos correspondientes a compras', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.purchase-report',
        ),
      ).toBeTruthy();
    });
  });
});