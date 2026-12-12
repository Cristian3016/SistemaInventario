import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';

import { HttpErrorResponse } from '@angular/common/http';
import { Subject, of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { CajaDetalleComponent } from './caja-detalle.component';
import { CajaService } from '../../../core/services/caja.service';
import { MovimientoCajaService } from '../../../core/services/movimiento-caja.service';
import { AuthService } from '../../../core/services/auth.service';
import { Permisos } from '../../../core/constants/permisos.constants';

import {
  Caja,
  ResumenCaja,
} from '../../../models/caja.model';

import {
  MovimientoCaja,
  TipoMovimientoCaja,
} from '../../../models/movimiento-caja.model';

describe('CajaDetalleComponent', () => {
  let component: CajaDetalleComponent;
  let fixture: ComponentFixture<CajaDetalleComponent>;

  const cajaServiceMock = {
    getCajaPorId: vi.fn(),
    getResumenCaja: vi.fn(),
  };

  const movimientoServiceMock = {
    getMovimientosCaja: vi.fn(),
  };

  const authServiceMock = {
    hasPermission: vi.fn(),
  };

  const cajaMock: Caja = {
    id: 2,
    fechaApertura: '2026-11-26T18:05:33.400474',
    fechaCierre: '2026-11-26T18:26:57.6014568',
    montoInicial: 20000,
    montoEsperado: 75000,
    montoReal: 75000,
    diferencia: 0,
    estado: 'Cerrada',
    observaciones: 'Cierre diario',
  };

  const resumenMock: ResumenCaja = {
    cajaId: 2,
    estado: 'Cerrada',
    fechaApertura: cajaMock.fechaApertura,
    fechaCierre: cajaMock.fechaCierre,
    montoInicial: 20000,
    totalCobros: 150000,
    cobrosEfectivo: 50000,
    cobrosElectronicos: 100000,
    totalIngresos: 10000,
    totalEgresos: 5000,
    efectivoDisponible: null,
    montoEsperado: 75000,
    montoReal: 75000,
    diferencia: 0,
    cobrosPorMetodo: [
      {
        metodoPagoId: 1,
        metodoPago: 'Efectivo',
        esEfectivo: true,
        cantidadPagos: 1,
        total: 50000,
      },
      {
        metodoPagoId: 5,
        metodoPago: 'Transferencia bancaria',
        esEfectivo: false,
        cantidadPagos: 1,
        total: 100000,
      },
    ],
  };

  const ingresoMock: MovimientoCaja = {
    id: 1,
    cajaId: 2,
    tipo: TipoMovimientoCaja.Ingreso,
    tipoMovimiento: 'Ingreso',
    monto: 10000,
    concepto: 'Refuerzo de caja',
    observacion: 'Ingreso adicional',
    fechaMovimiento: '2026-11-26T18:10:00Z',
  };

  const egresoMock: MovimientoCaja = {
    id: 2,
    cajaId: 2,
    tipo: TipoMovimientoCaja.Egreso,
    tipoMovimiento: 'Egreso',
    monto: 5000,
    concepto: 'Gastos operativos',
    observacion: null,
    fechaMovimiento: '2026-11-26T18:15:00Z',
  };

  const movimientosMock = [
    egresoMock,
    ingresoMock,
  ];

  const crearError = (
    status: number,
    error: unknown = null,
  ): HttpErrorResponse =>
    new HttpErrorResponse({
      status,
      error,
    });

  beforeEach(async () => {
    vi.resetAllMocks();

    authServiceMock.hasPermission.mockReturnValue(true);

    cajaServiceMock.getCajaPorId.mockReturnValue(
      of(cajaMock),
    );

    cajaServiceMock.getResumenCaja.mockReturnValue(
      of(resumenMock),
    );

    movimientoServiceMock.getMovimientosCaja.mockReturnValue(
      of(movimientosMock),
    );

    await TestBed.configureTestingModule({
      imports: [CajaDetalleComponent],
      providers: [
        {
          provide: CajaService,
          useValue: cajaServiceMock,
        },
        {
          provide: MovimientoCajaService,
          useValue: movimientoServiceMock,
        },
        {
          provide: AuthService,
          useValue: authServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(
      CajaDetalleComponent,
    );

    component = fixture.componentInstance;

    fixture.componentRef.setInput('cajaId', 2);
  });

  describe('Inicialización', () => {
    it('debe crear el componente', () => {
      expect(component).toBeTruthy();
    });

    it('debe recibir el ID de la caja', () => {
      expect(component.cajaId()).toBe(2);
    });

    it('debe inicializar la caja y el resumen en null', () => {
      expect(component.caja()).toBeNull();
      expect(component.resumen()).toBeNull();
    });

    it('debe inicializar los movimientos vacíos', () => {
      expect(component.movimientos()).toEqual([]);
    });

    it('debe inicializar los estados de carga y error en false', () => {
      expect(component.isLoading()).toBe(false);
      expect(component.errorCarga()).toBe(false);
    });

    it('debe inicializar el mensaje de error vacío', () => {
      expect(component.errorMessage()).toBe('');
    });

    it('debe inicializar los filtros', () => {
      expect(component.busqueda()).toBe('');
      expect(component.filtroMovimiento()).toBe('todos');
      expect(component.hayFiltrosActivos()).toBe(false);
    });

    it('debe cargar los datos al inicializar', () => {
      fixture.detectChanges();

      expect(cajaServiceMock.getCajaPorId)
        .toHaveBeenCalledWith(2);

      expect(cajaServiceMock.getResumenCaja)
        .toHaveBeenCalledWith(2);

      expect(movimientoServiceMock.getMovimientosCaja)
        .toHaveBeenCalledWith(2);
    });
  });

  describe('Permisos', () => {
    it('debe comprobar el permiso de caja', () => {
      expect(component.puedeGestionarCaja()).toBe(true);

      expect(authServiceMock.hasPermission)
        .toHaveBeenCalledWith(Permisos.CajaGestionar);
    });

    it('debe detectar la ausencia del permiso', () => {
      authServiceMock.hasPermission.mockReturnValue(false);

      expect(component.puedeGestionarCaja()).toBe(false);
    });

    it('no debe consultar el servidor sin permiso', () => {
      authServiceMock.hasPermission.mockReturnValue(false);

      component.cargarDetalle();

      expect(cajaServiceMock.getCajaPorId)
        .not.toHaveBeenCalled();

      expect(cajaServiceMock.getResumenCaja)
        .not.toHaveBeenCalled();

      expect(movimientoServiceMock.getMovimientosCaja)
        .not.toHaveBeenCalled();
    });

    it('debe mostrar un mensaje de acceso denegado', () => {
      authServiceMock.hasPermission.mockReturnValue(false);

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('No tenés permisos para consultar caja.');
    });
  });

  describe('Validación del ID', () => {
    it.each([
      0,
      -1,
      1.5,
      NaN,
      Infinity,
      Number.MAX_SAFE_INTEGER + 1,
    ])('debe rechazar el ID inválido %s', id => {
      fixture.componentRef.setInput('cajaId', id);

      component.cargarDetalle();

      expect(component.errorCarga()).toBe(true);
      expect(component.errorMessage())
        .toBe('El ID de la caja no es válido.');

      expect(cajaServiceMock.getCajaPorId)
        .not.toHaveBeenCalled();
    });

    it('debe utilizar el ID recibido', () => {
      fixture.componentRef.setInput('cajaId', 8);

      component.cargarDetalle();

      expect(cajaServiceMock.getCajaPorId)
        .toHaveBeenCalledWith(8);

      expect(cajaServiceMock.getResumenCaja)
        .toHaveBeenCalledWith(8);

      expect(movimientoServiceMock.getMovimientosCaja)
        .toHaveBeenCalledWith(8);
    });
  });

  describe('Carga de datos', () => {
    it('debe almacenar la caja', () => {
      component.cargarDetalle();

      expect(component.caja()).toEqual(cajaMock);
    });

    it('debe almacenar el resumen', () => {
      component.cargarDetalle();

      expect(component.resumen()).toEqual(resumenMock);
    });

    it('debe almacenar los movimientos', () => {
      component.cargarDetalle();

      expect(component.movimientos())
        .toEqual(movimientosMock);
    });

    it('debe finalizar la carga correctamente', () => {
      component.cargarDetalle();

      expect(component.isLoading()).toBe(false);
      expect(component.errorCarga()).toBe(false);
    });

    it('debe activar el estado de carga mientras espera', () => {
      const respuesta = new Subject<Caja>();

      cajaServiceMock.getCajaPorId.mockReturnValue(respuesta);

      component.cargarDetalle();

      expect(component.isLoading()).toBe(true);

      respuesta.next(cajaMock);
      respuesta.complete();

      expect(component.isLoading()).toBe(false);
    });

    it('no debe cargar dos veces simultáneamente', () => {
      const respuesta = new Subject<Caja>();

      cajaServiceMock.getCajaPorId.mockReturnValue(respuesta);

      component.cargarDetalle();
      component.cargarDetalle();

      expect(cajaServiceMock.getCajaPorId)
        .toHaveBeenCalledTimes(1);

      respuesta.next(cajaMock);
      respuesta.complete();
    });

    it('debe esperar a que finalicen las tres consultas', () => {
      const respuesta = new Subject<MovimientoCaja[]>();

      movimientoServiceMock.getMovimientosCaja
        .mockReturnValue(respuesta);

      component.cargarDetalle();

      expect(component.isLoading()).toBe(true);
      expect(component.caja()).toBeNull();

      respuesta.next(movimientosMock);
      respuesta.complete();

      expect(component.isLoading()).toBe(false);
      expect(component.caja()).toEqual(cajaMock);
    });

    it('debe limpiar los errores al recargar', () => {
      component.errorCarga.set(true);
      component.errorMessage.set('Error anterior');

      component.cargarDetalle();

      expect(component.errorCarga()).toBe(false);
      expect(component.errorMessage()).toBe('');
    });

    it('debe permitir actualizar los datos', () => {
      component.cargarDetalle();
      component.cargarDetalle();

      expect(cajaServiceMock.getCajaPorId)
        .toHaveBeenCalledTimes(2);

      expect(cajaServiceMock.getResumenCaja)
        .toHaveBeenCalledTimes(2);

      expect(movimientoServiceMock.getMovimientosCaja)
        .toHaveBeenCalledTimes(2);
    });
  });

  describe('Estado de caja', () => {
    it('debe detectar una caja cerrada', () => {
      component.cargarDetalle();

      expect(component.esCerrada()).toBe(true);
      expect(component.esAbierta()).toBe(false);
    });

    it('debe detectar una caja abierta', () => {
      component.caja.set({
        ...cajaMock,
        estado: 'Abierta',
        fechaCierre: null,
        montoEsperado: null,
        montoReal: null,
        diferencia: null,
      });

      expect(component.esAbierta()).toBe(true);
      expect(component.esCerrada()).toBe(false);
    });

    it('no debe detectar un estado sin información', () => {
      expect(component.esAbierta()).toBe(false);
      expect(component.esCerrada()).toBe(false);
    });

    it('debe conservar el efectivo disponible nulo de una caja cerrada', () => {
      component.cargarDetalle();

      expect(component.resumen()?.efectivoDisponible)
        .toBeNull();
    });

    it('debe conservar el monto esperado al cierre', () => {
      component.cargarDetalle();

      expect(component.resumen()?.montoEsperado)
        .toBe(75000);
    });
  });

  describe('Arqueo', () => {
    it('debe mostrar pendiente sin resumen', () => {
      expect(component.resultadoArqueo()).toBe('Pendiente');
    });

    it('debe detectar una caja cuadrada', () => {
      component.cargarDetalle();

      expect(component.resultadoArqueo())
        .toBe('Caja cuadrada');
    });

    it('debe detectar un sobrante', () => {
      component.resumen.set({
        ...resumenMock,
        montoReal: 75500,
        diferencia: 500,
      });

      expect(component.resultadoArqueo())
        .toBe('Sobrante');
    });

    it('debe detectar un faltante', () => {
      component.resumen.set({
        ...resumenMock,
        montoReal: 74500,
        diferencia: -500,
      });

      expect(component.resultadoArqueo())
        .toBe('Faltante');
    });

    it('debe mostrar pendiente para una caja abierta', () => {
      component.resumen.set({
        ...resumenMock,
        estado: 'Abierta',
        diferencia: null,
      });

      expect(component.resultadoArqueo())
        .toBe('Pendiente');
    });

    it('debe mostrar pendiente cuando la diferencia es nula', () => {
      component.resumen.set({
        ...resumenMock,
        diferencia: null,
      });

      expect(component.resultadoArqueo())
        .toBe('Pendiente');
    });
  });

  describe('Indicadores', () => {
    beforeEach(() => {
      component.cargarDetalle();
    });

    it('debe obtener el total de movimientos', () => {
      expect(component.totalMovimientos()).toBe(2);
    });

    it('debe contar los ingresos', () => {
      expect(component.cantidadIngresos()).toBe(1);
    });

    it('debe contar los egresos', () => {
      expect(component.cantidadEgresos()).toBe(1);
    });

    it('debe obtener los cobros por método', () => {
      expect(component.cobrosPorMetodo())
        .toEqual(resumenMock.cobrosPorMetodo);
    });

    it('debe devolver una lista vacía sin resumen', () => {
      component.resumen.set(null);

      expect(component.cobrosPorMetodo()).toEqual([]);
    });

    it('debe devolver cantidades en cero sin movimientos', () => {
      component.movimientos.set([]);

      expect(component.totalMovimientos()).toBe(0);
      expect(component.cantidadIngresos()).toBe(0);
      expect(component.cantidadEgresos()).toBe(0);
    });
  });

  describe('Filtros de movimientos', () => {
    beforeEach(() => {
      component.cargarDetalle();
    });

    it('debe mostrar todos los movimientos inicialmente', () => {
      expect(component.movimientosFiltrados())
        .toEqual(movimientosMock);
    });

    it('debe filtrar únicamente ingresos', () => {
      component.cambiarFiltroMovimiento(
        TipoMovimientoCaja.Ingreso,
      );

      expect(component.movimientosFiltrados())
        .toEqual([ingresoMock]);
    });

    it('debe filtrar únicamente egresos', () => {
      component.cambiarFiltroMovimiento(
        TipoMovimientoCaja.Egreso,
      );

      expect(component.movimientosFiltrados())
        .toEqual([egresoMock]);
    });

    it('debe buscar por ID', () => {
      component.actualizarBusqueda('2');

      expect(component.movimientosFiltrados())
        .toEqual([egresoMock]);
    });

    it('debe buscar por concepto', () => {
      component.actualizarBusqueda('refuerzo');

      expect(component.movimientosFiltrados())
        .toEqual([ingresoMock]);
    });

    it('debe buscar por observación', () => {
      component.actualizarBusqueda('adicional');

      expect(component.movimientosFiltrados())
        .toEqual([ingresoMock]);
    });

    it('debe ignorar mayúsculas y minúsculas', () => {
      component.actualizarBusqueda('GASTOS');

      expect(component.movimientosFiltrados())
        .toEqual([egresoMock]);
    });

    it('debe ignorar espacios al inicio y al final', () => {
      component.actualizarBusqueda('  GASTOS  ');

      expect(component.movimientosFiltrados())
        .toEqual([egresoMock]);
    });

    it('debe manejar observaciones nulas', () => {
      component.actualizarBusqueda('operativos');

      expect(component.movimientosFiltrados())
        .toEqual([egresoMock]);
    });

    it('debe combinar búsqueda y tipo', () => {
      component.actualizarBusqueda('refuerzo');

      component.cambiarFiltroMovimiento(
        TipoMovimientoCaja.Ingreso,
      );

      expect(component.movimientosFiltrados())
        .toEqual([ingresoMock]);
    });

    it('debe devolver una lista vacía sin coincidencias', () => {
      component.actualizarBusqueda('inexistente');

      expect(component.movimientosFiltrados()).toEqual([]);
    });

    it('debe devolver una lista vacía con filtros incompatibles', () => {
      component.actualizarBusqueda('refuerzo');

      component.cambiarFiltroMovimiento(
        TipoMovimientoCaja.Egreso,
      );

      expect(component.movimientosFiltrados()).toEqual([]);
    });

    it('debe detectar una búsqueda activa', () => {
      component.actualizarBusqueda('caja');

      expect(component.hayFiltrosActivos()).toBe(true);
    });

    it('debe detectar un filtro de tipo activo', () => {
      component.cambiarFiltroMovimiento(
        TipoMovimientoCaja.Ingreso,
      );

      expect(component.hayFiltrosActivos()).toBe(true);
    });

    it('no debe considerar espacios como filtro activo', () => {
      component.actualizarBusqueda('   ');

      expect(component.hayFiltrosActivos()).toBe(false);
    });

    it('debe limpiar todos los filtros', () => {
      component.actualizarBusqueda('refuerzo');

      component.cambiarFiltroMovimiento(
        TipoMovimientoCaja.Ingreso,
      );

      component.limpiarFiltros();

      expect(component.busqueda()).toBe('');
      expect(component.filtroMovimiento()).toBe('todos');
      expect(component.hayFiltrosActivos()).toBe(false);
      expect(component.movimientosFiltrados())
        .toEqual(movimientosMock);
    });

    it('no debe consultar nuevamente el servidor al filtrar', () => {
      movimientoServiceMock.getMovimientosCaja.mockClear();

      component.actualizarBusqueda('refuerzo');

      component.cambiarFiltroMovimiento(
        TipoMovimientoCaja.Ingreso,
      );

      expect(movimientoServiceMock.getMovimientosCaja)
        .not.toHaveBeenCalled();
    });
  });

  describe('Formato de moneda', () => {
    const normalizar = (valor: string): string =>
      valor.replace(/\s/g, '');

    it('debe formatear pesos argentinos', () => {
      expect(
        normalizar(component.formatearMoneda(75000)),
      ).toBe('$75.000,00');
    });

    it('debe formatear valores decimales', () => {
      expect(
        normalizar(component.formatearMoneda(1500.75)),
      ).toBe('$1.500,75');
    });

    it('debe formatear valores negativos', () => {
      expect(
        normalizar(component.formatearMoneda(-500)),
      ).toBe('-$500,00');
    });

    it('debe formatear el valor cero', () => {
      expect(
        normalizar(component.formatearMoneda(0)),
      ).toBe('$0,00');
    });

    it.each([
      null,
      NaN,
      Infinity,
    ])('debe mostrar un guion para el valor %s', valor => {
      expect(component.formatearMoneda(valor)).toBe('—');
    });
  });

  describe('Formato de fecha', () => {
    it('debe mostrar el horario de Argentina', () => {
      expect(
        component.formatearFecha('2026-11-26T18:05:33Z'),
      ).toContain('15:05');
    });

    it('debe normalizar fechas sin zona horaria', () => {
      expect(
        component.formatearFecha('2026-11-26T18:05:33'),
      ).toBe(
        component.formatearFecha('2026-11-26T18:05:33Z'),
      );
    });

    it('debe respetar zonas horarias explícitas', () => {
      expect(
        component.formatearFecha(
          '2026-11-26T15:05:33-03:00',
        ),
      ).toBe(
        component.formatearFecha('2026-11-26T18:05:33Z'),
      );
    });

    it('debe manejar las fechas devueltas por SQL Server', () => {
      expect(
        component.formatearFecha(
          '2026-11-26T18:26:57.6014568',
        ),
      ).toContain('15:26');
    });

    it('debe utilizar el formato de 24 horas', () => {
      expect(
        component.formatearFecha('2026-11-26T23:00:00Z'),
      ).toContain('20:00');
    });

    it.each([
      null,
      '',
      'fecha-invalida',
    ])('debe manejar la fecha inválida %s', fecha => {
      expect(component.formatearFecha(fecha))
        .toBe('Sin información');
    });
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
        'No tenés permisos para consultar caja.',
      ],
      [
        404,
        'Caja no encontrada.',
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
        'No se pudo cargar el detalle de caja.',
      ],
    ])('debe manejar el error HTTP %s', (status, mensaje) => {
      cajaServiceMock.getCajaPorId.mockReturnValue(
        throwError(() => crearError(status)),
      );

      component.cargarDetalle();

      expect(component.errorCarga()).toBe(true);
      expect(component.errorMessage()).toBe(mensaje);
      expect(component.isLoading()).toBe(false);
      expect(component.caja()).toBeNull();
    });

    it('debe mostrar el mensaje enviado por el backend', () => {
      cajaServiceMock.getCajaPorId.mockReturnValue(
        throwError(() => crearError(
          400,
          'ID de caja inválido.',
        )),
      );

      component.cargarDetalle();

      expect(component.errorMessage())
        .toBe('ID de caja inválido.');
    });

    it('debe manejar errores estructurados', () => {
      cajaServiceMock.getCajaPorId.mockReturnValue(
        throwError(() => crearError(
          409,
          {
            mensaje: 'Conflicto de caja.',
          },
        )),
      );

      component.cargarDetalle();

      expect(component.errorMessage())
        .toBe('Conflicto de caja.');
    });

    it('debe manejar un error al consultar el resumen', () => {
      cajaServiceMock.getResumenCaja.mockReturnValue(
        throwError(() => crearError(500)),
      );

      component.cargarDetalle();

      expect(component.errorCarga()).toBe(true);
      expect(component.resumen()).toBeNull();
    });

    it('debe manejar un error al consultar movimientos', () => {
      movimientoServiceMock.getMovimientosCaja.mockReturnValue(
        throwError(() => crearError(500)),
      );

      component.cargarDetalle();

      expect(component.errorCarga()).toBe(true);
      expect(component.movimientos()).toEqual([]);
    });

    it('debe limpiar los datos anteriores al fallar la carga', () => {
      component.cargarDetalle();

      cajaServiceMock.getCajaPorId.mockReturnValue(
        throwError(() => crearError(500)),
      );

      component.cargarDetalle();

      expect(component.caja()).toBeNull();
      expect(component.resumen()).toBeNull();
      expect(component.movimientos()).toEqual([]);
    });

    it('debe permitir cerrar el mensaje de error', () => {
      component.errorMessage.set('Error de prueba');

      component.cerrarMensajeError();

      expect(component.errorMessage()).toBe('');
    });

    it('debe permitir recuperar los datos después de un error', () => {
      cajaServiceMock.getCajaPorId.mockReturnValue(
        throwError(() => crearError(500)),
      );

      component.cargarDetalle();

      cajaServiceMock.getCajaPorId.mockReturnValue(
        of(cajaMock),
      );

      component.cargarDetalle();

      expect(component.errorCarga()).toBe(false);
      expect(component.errorMessage()).toBe('');
      expect(component.caja()).toEqual(cajaMock);
    });
  });

  describe('Cierre del modal', () => {
    it('debe emitir el evento cerrar', () => {
      const emitir = vi.spyOn(component.cerrar, 'emit');

      component.cerrarDetalle();

      expect(emitir).toHaveBeenCalledTimes(1);
    });

    it('debe cerrar mediante Escape', () => {
      const emitir = vi.spyOn(component.cerrar, 'emit');

      fixture.detectChanges();

      document.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
        }),
      );

      expect(emitir).toHaveBeenCalledTimes(1);
    });

    it('debe permitir cerrar mientras consulta información', () => {
      const emitir = vi.spyOn(component.cerrar, 'emit');

      component.isLoading.set(true);
      component.cerrarDetalle();

      expect(emitir).toHaveBeenCalledTimes(1);
    });

    it('debe cerrar mediante el botón Cerrar', () => {
      const emitir = vi.spyOn(component.cerrar, 'emit');

      fixture.detectChanges();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '.modal-footer button:last-child',
        );

      boton.click();

      expect(emitir).toHaveBeenCalledTimes(1);
    });
  });

  describe('Interfaz', () => {
    it('debe mostrar el título del detalle', () => {
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Detalle de caja #2');
    });

    it('debe mostrar un diálogo modal accesible', () => {
      fixture.detectChanges();

      const modal: HTMLElement =
        fixture.nativeElement.querySelector('[role="dialog"]');

      expect(modal.getAttribute('aria-modal')).toBe('true');
    });

    it('debe mostrar la información general', () => {
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Información general');
    });

    it('debe mostrar las observaciones', () => {
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Cierre diario');
    });

    it('debe mostrar un mensaje sin observaciones', () => {
      cajaServiceMock.getCajaPorId.mockReturnValue(
        of({
          ...cajaMock,
          observaciones: null,
        }),
      );

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Sin observaciones');
    });

    it('debe mostrar cuatro indicadores financieros', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelectorAll('.stat-card')
          .length,
      ).toBe(4);
    });

    it('debe mostrar el resumen de efectivo', () => {
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Resumen de efectivo');
    });

    it('debe mostrar los cobros electrónicos', () => {
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Transferencia bancaria');
    });

    it('debe mostrar el monto esperado para una caja cerrada', () => {
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Monto esperado al cierre');
    });

    it('debe mostrar la sección de arqueo de una caja cerrada', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.audit-section'),
      ).toBeTruthy();
    });

    it('debe mostrar el resultado de caja cuadrada', () => {
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Caja cuadrada');
    });

    it('debe mostrar tres indicadores de arqueo', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelectorAll('.audit-card')
          .length,
      ).toBe(3);
    });

    it('debe ocultar el arqueo de una caja abierta', () => {
      cajaServiceMock.getCajaPorId.mockReturnValue(
        of({
          ...cajaMock,
          estado: 'Abierta',
          fechaCierre: null,
          montoReal: null,
          diferencia: null,
        }),
      );

      cajaServiceMock.getResumenCaja.mockReturnValue(
        of({
          ...resumenMock,
          estado: 'Abierta',
          fechaCierre: null,
          efectivoDisponible: 75000,
          montoReal: null,
          diferencia: null,
        }),
      );

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.audit-section'),
      ).toBeNull();

      expect(fixture.nativeElement.textContent)
        .toContain('Efectivo disponible');
    });

    it('debe mostrar el historial de movimientos', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelectorAll('tbody tr')
          .length,
      ).toBe(2);
    });

    it('debe actualizar el historial al filtrar', () => {
      fixture.detectChanges();

      component.cambiarFiltroMovimiento(
        TipoMovimientoCaja.Ingreso,
      );

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelectorAll('tbody tr')
          .length,
      ).toBe(1);
    });

    it('debe mostrar un mensaje cuando no hay coincidencias', () => {
      fixture.detectChanges();

      component.actualizarBusqueda('inexistente');

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('No se encontraron movimientos');
    });

    it('debe mostrar un mensaje cuando no hay movimientos', () => {
      movimientoServiceMock.getMovimientosCaja.mockReturnValue(
        of([]),
      );

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('No hay movimientos registrados');
    });

    it('debe mostrar un mensaje cuando no hay cobros', () => {
      cajaServiceMock.getResumenCaja.mockReturnValue(
        of({
          ...resumenMock,
          totalCobros: 0,
          cobrosEfectivo: 0,
          cobrosElectronicos: 0,
          cobrosPorMetodo: [],
        }),
      );

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('No hay cobros registrados.');
    });

    it('debe mostrar el estado de carga', () => {
      const respuesta = new Subject<Caja>();

      cajaServiceMock.getCajaPorId.mockReturnValue(respuesta);

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Cargando detalle de caja');

      respuesta.next(cajaMock);
      respuesta.complete();
    });

    it('debe deshabilitar Actualizar durante la carga', () => {
      const respuesta = new Subject<Caja>();

      cajaServiceMock.getCajaPorId.mockReturnValue(respuesta);

      fixture.detectChanges();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '.modal-footer button:first-child',
        );

      expect(boton.disabled).toBe(true);

      respuesta.next(cajaMock);
      respuesta.complete();
    });

    it('debe recargar mediante el botón Actualizar', () => {
      fixture.detectChanges();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '.modal-footer button:first-child',
        );

      boton.click();

      expect(cajaServiceMock.getCajaPorId)
        .toHaveBeenCalledTimes(2);
    });

    it('debe ocultar la información cuando existe un error', () => {
      cajaServiceMock.getCajaPorId.mockReturnValue(
        throwError(() => crearError(500)),
      );

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.stats-grid'),
      ).toBeNull();

      expect(
        fixture.nativeElement.querySelector('.movements-section'),
      ).toBeNull();
    });

    it('debe mostrar el mensaje de error', () => {
      cajaServiceMock.getCajaPorId.mockReturnValue(
        throwError(() => crearError(500)),
      );

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Ocurrió un error interno en el servidor.');
    });
  });

  describe('Destrucción', () => {
    it('debe cancelar las consultas al destruirse', () => {
      const respuesta = new Subject<Caja>();

      cajaServiceMock.getCajaPorId.mockReturnValue(respuesta);

      fixture.detectChanges();

      expect(component.isLoading()).toBe(true);

      fixture.destroy();

      expect(component.isLoading()).toBe(false);
    });

    it('no debe actualizar datos después de destruirse', () => {
      const respuesta = new Subject<Caja>();

      cajaServiceMock.getCajaPorId.mockReturnValue(respuesta);

      fixture.detectChanges();
      fixture.destroy();

      respuesta.next(cajaMock);
      respuesta.complete();

      expect(component.caja()).toBeNull();
    });
  });
});
