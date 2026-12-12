import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';

import { HttpErrorResponse } from '@angular/common/http';
import { Subject, of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { CajaComponent } from './caja.component';
import { CajaService } from '../../core/services/caja.service';
import { AuthService } from '../../core/services/auth.service';
import { Permisos } from '../../core/constants/permisos.constants';
import { Overlay } from '@angular/cdk/overlay';
import { AbrirCajaResponse } from '../../models/caja.model';
import {MovimientoCajaService,} from '../../core/services/movimiento-caja.service';
import {Caja,ResumenCaja,} from '../../models/caja.model';
import {TipoMovimientoCaja,RegistrarMovimientoCajaResponse,} from '../../models/movimiento-caja.model';
import {CerrarCajaResponse,} from '../../models/caja.model';

describe('CajaComponent', () => {
  let component: CajaComponent;
  let fixture: ComponentFixture<CajaComponent>;

  const cajaServiceMock = {
    getCajas: vi.fn(),
    getCajaAbierta: vi.fn(),
    getResumenCaja: vi.fn(),
    getCajaPorId: vi.fn(),
    cerrarCaja: vi.fn(),
  };
  const movimientoServiceMock = {
  getMovimientosCaja: vi.fn(),
  registrarMovimiento: vi.fn(),
};

  const authServiceMock = {
    hasPermission: vi.fn(),
  };
  const scrollStrategyMock = {
  enable: vi.fn(),
  disable: vi.fn(),
};

const overlayMock = {
  scrollStrategies: {
    block: () => scrollStrategyMock,
  },
};

  const cajaAbierta: Caja = {
    id: 3,
    fechaApertura: '2026-12-10T16:07:47.016291Z',
    fechaCierre: null,
    montoInicial: 50000,
    montoEsperado: null,
    montoReal: null,
    diferencia: null,
    estado: 'Abierta',
    observaciones: 'Apertura de caja para pruebas',
  };

  const cajaCerrada: Caja = {
    id: 2,
    fechaApertura: '2026-12-09T12:00:00Z',
    fechaCierre: '2026-12-09T21:00:00Z',
    montoInicial: 30000,
    montoEsperado: 45000,
    montoReal: 45000,
    diferencia: 0,
    estado: 'Cerrada',
    observaciones: 'Cierre diario',
  };

  const cajaConSobrante: Caja = {
    ...cajaCerrada,
    id: 1,
    montoReal: 45500,
    diferencia: 500,
    observaciones: null,
  };

  const cajaConFaltante: Caja = {
    ...cajaCerrada,
    id: 4,
    montoReal: 44500,
    diferencia: -500,
    observaciones: 'Faltante detectado',
  };

  const cajasMock: Caja[] = [
    cajaAbierta,
    cajaCerrada,
    cajaConSobrante,
    cajaConFaltante,
  ];

  const resumenMock: ResumenCaja = {
    cajaId: 3,
    estado: 'Abierta',
    fechaApertura: cajaAbierta.fechaApertura,
    fechaCierre: null,
    montoInicial: 50000,
    totalCobros: 28400,
    cobrosEfectivo: 10000,
    cobrosElectronicos: 18400,
    totalIngresos: 5000,
    totalEgresos: 2000,
    efectivoDisponible: 63000,
    montoEsperado: 63000,
    montoReal: null,
    diferencia: null,
    cobrosPorMetodo: [
      {
        metodoPagoId: 1,
        metodoPago: 'Efectivo',
        esEfectivo: true,
        cantidadPagos: 1,
        total: 10000,
      },
      {
        metodoPagoId: 5,
        metodoPago: 'Transferencia bancaria',
        esEfectivo: false,
        cantidadPagos: 1,
        total: 18400,
      },
    ],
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
    vi.resetAllMocks();
    cajaServiceMock.getCajaPorId.mockReturnValue(
  of(cajaAbierta),
);

movimientoServiceMock.getMovimientosCaja.mockReturnValue(
  of([]),
);

    authServiceMock.hasPermission.mockReturnValue(true);

    cajaServiceMock.getCajas.mockReturnValue(
      of(cajasMock),
    );

    cajaServiceMock.getCajaAbierta.mockReturnValue(
      of(cajaAbierta),
    );

    cajaServiceMock.getResumenCaja.mockReturnValue(
      of(resumenMock),
    );

    await TestBed.configureTestingModule({
      imports: [CajaComponent],
      providers: [
        {
          provide: CajaService,
          useValue: cajaServiceMock,
        },
        {
          provide: AuthService,
          useValue: authServiceMock,
        },
        {
  provide: MovimientoCajaService,
  useValue: movimientoServiceMock,
},
        {
  provide: Overlay,
  useValue: overlayMock,
},
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CajaComponent);
    component = fixture.componentInstance;
  });

  describe('Inicialización', () => {
    it('debe crear el componente', () => {
      expect(component).toBeTruthy();
    });

    it('debe inicializar el listado vacío', () => {
      expect(component.cajas()).toEqual([]);
    });

    it('debe inicializar la caja abierta como null', () => {
      expect(component.cajaAbierta()).toBeNull();
    });

    it('debe inicializar el resumen como null', () => {
      expect(component.resumenCaja()).toBeNull();
    });

    it('debe inicializar el estado de carga en false', () => {
      expect(component.isLoading()).toBe(false);
    });

    it('debe inicializar el mensaje de error vacío', () => {
      expect(component.errorMessage()).toBe('');
    });

    it('debe inicializar el mensaje de éxito vacío', () => {
      expect(component.successMessage()).toBe('');
    });

    it('debe inicializar el filtro de estado en todos', () => {
      expect(component.filtroEstado()).toBe('todos');
    });

    it('debe inicializar la búsqueda vacía', () => {
      expect(component.busqueda()).toBe('');
    });

    it('debe cargar las cajas al inicializar', () => {
      fixture.detectChanges();

      expect(cajaServiceMock.getCajas)
        .toHaveBeenCalledTimes(1);
    });

    it('debe consultar la caja abierta al inicializar', () => {
      fixture.detectChanges();

      expect(cajaServiceMock.getCajaAbierta)
        .toHaveBeenCalledTimes(1);
    });

    it('debe consultar el resumen de la caja abierta', () => {
      fixture.detectChanges();

      expect(cajaServiceMock.getResumenCaja)
        .toHaveBeenCalledWith(3);
    });
  });

  describe('Permisos', () => {
    it('debe comprobar el permiso de gestión de caja', () => {
      expect(component.puedeGestionarCaja()).toBe(true);

      expect(authServiceMock.hasPermission)
        .toHaveBeenCalledWith(Permisos.CajaGestionar);
    });

    it('debe detectar que el usuario no tiene permiso', () => {
      authServiceMock.hasPermission.mockReturnValue(false);

      expect(component.puedeGestionarCaja()).toBe(false);
    });

    it('no debe cargar cajas sin permiso', () => {
      authServiceMock.hasPermission.mockReturnValue(false);

      fixture.detectChanges();

      expect(cajaServiceMock.getCajas)
        .not.toHaveBeenCalled();

      expect(cajaServiceMock.getCajaAbierta)
        .not.toHaveBeenCalled();

      expect(cajaServiceMock.getResumenCaja)
        .not.toHaveBeenCalled();
    });

    it('no debe actualizar el listado sin permiso', () => {
      authServiceMock.hasPermission.mockReturnValue(false);

      component.actualizarListado();

      expect(cajaServiceMock.getCajas)
        .not.toHaveBeenCalled();
    });

    it('debe mostrar un mensaje cuando no tiene permiso', () => {
      authServiceMock.hasPermission.mockReturnValue(false);

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('No tenés permisos para gestionar caja.');
    });
  });

  describe('Carga de información', () => {
    it('debe almacenar todas las cajas', () => {
      component.cargarCajas();

      expect(component.cajas()).toEqual(cajasMock);
    });

    it('debe almacenar la caja abierta', () => {
      component.cargarCajas();

      expect(component.cajaAbierta()).toEqual(cajaAbierta);
    });

    it('debe almacenar el resumen', () => {
      component.cargarCajas();

      expect(component.resumenCaja()).toEqual(resumenMock);
    });

    it('debe detectar una caja abierta', () => {
      component.cargarCajas();

      expect(component.hayCajaAbierta()).toBe(true);
    });

    it('debe finalizar el estado de carga', () => {
      component.cargarCajas();

      expect(component.isLoading()).toBe(false);
    });

    it('debe activar el estado de carga mientras espera', () => {
      const respuesta = new Subject<Caja[]>();

      cajaServiceMock.getCajas.mockReturnValue(respuesta);

      component.cargarCajas();

      expect(component.isLoading()).toBe(true);

      respuesta.next(cajasMock);
      respuesta.complete();

      expect(component.isLoading()).toBe(false);
    });

    it('no debe realizar dos cargas simultáneas', () => {
      const respuesta = new Subject<Caja[]>();

      cajaServiceMock.getCajas.mockReturnValue(respuesta);

      component.cargarCajas();
      component.cargarCajas();

      expect(cajaServiceMock.getCajas)
        .toHaveBeenCalledTimes(1);

      respuesta.next(cajasMock);
      respuesta.complete();
    });

    it('no debe actualizar mientras está cargando', () => {
      const respuesta = new Subject<Caja[]>();

      cajaServiceMock.getCajas.mockReturnValue(respuesta);

      component.cargarCajas();
      component.actualizarListado();

      expect(cajaServiceMock.getCajas)
        .toHaveBeenCalledTimes(1);

      respuesta.next(cajasMock);
      respuesta.complete();
    });

    it('debe limpiar los errores al realizar una nueva carga', () => {
      component.errorCarga.set(true);
      component.errorMessage.set('Error anterior');

      component.cargarCajas();

      expect(component.errorCarga()).toBe(false);
      expect(component.errorMessage()).toBe('');
    });

    it('debe limpiar el mensaje de éxito al actualizar', () => {
      component.successMessage.set('Operación exitosa');

      component.actualizarListado();

      expect(component.successMessage()).toBe('');
    });

    it('debe recargar el listado al actualizar', () => {
      component.cargarCajas();
      component.actualizarListado();

      expect(cajaServiceMock.getCajas)
        .toHaveBeenCalledTimes(2);
    });
  });

  describe('Sin caja abierta', () => {
    beforeEach(() => {
      cajaServiceMock.getCajaAbierta.mockReturnValue(
        throwError(() => crearError(
          404,
          'No hay una caja abierta.',
        )),
      );

      cajaServiceMock.getCajas.mockReturnValue(
        of([cajaCerrada]),
      );
    });

    it('debe tratar el error 404 como ausencia de caja abierta', () => {
      component.cargarCajas();

      expect(component.cajaAbierta()).toBeNull();
      expect(component.errorCarga()).toBe(false);
    });

    it('no debe mostrar un mensaje de error por ausencia de caja', () => {
      component.cargarCajas();

      expect(component.errorMessage()).toBe('');
    });

    it('no debe consultar el resumen', () => {
      component.cargarCajas();

      expect(cajaServiceMock.getResumenCaja)
        .not.toHaveBeenCalled();
    });

    it('debe conservar el historial de cajas cerradas', () => {
      component.cargarCajas();

      expect(component.cajas()).toEqual([cajaCerrada]);
    });

    it('debe mantener el resumen en null', () => {
      component.cargarCajas();

      expect(component.resumenCaja()).toBeNull();
    });

    it('debe detectar que no hay una caja abierta', () => {
      component.cargarCajas();

      expect(component.hayCajaAbierta()).toBe(false);
    });

    it('debe mantener los indicadores en cero', () => {
      component.cargarCajas();

      expect(component.montoInicial()).toBe(0);
      expect(component.efectivoDisponible()).toBe(0);
      expect(component.totalCobros()).toBe(0);
      expect(component.totalIngresos()).toBe(0);
      expect(component.totalEgresos()).toBe(0);
      expect(component.cobrosEfectivo()).toBe(0);
      expect(component.cobrosElectronicos()).toBe(0);
    });

    it('debe mostrar que no hay una caja abierta', () => {
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('No hay una caja abierta');
    });

    it('no debe mostrar los indicadores de caja abierta', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.stats-grid'),
      ).toBeNull();
    });

    it('debe limpiar los datos de una caja anteriormente abierta', () => {
      component.cajaAbierta.set(cajaAbierta);
      component.resumenCaja.set(resumenMock);

      component.cargarCajas();

      expect(component.cajaAbierta()).toBeNull();
      expect(component.resumenCaja()).toBeNull();
    });
  });

  describe('Indicadores', () => {
    beforeEach(() => {
      component.cargarCajas();
    });

    it('debe calcular el total de cajas', () => {
      expect(component.totalCajas()).toBe(4);
    });

    it('debe calcular las cajas abiertas', () => {
      expect(component.cajasAbiertas()).toBe(1);
    });

    it('debe calcular las cajas cerradas', () => {
      expect(component.cajasCerradas()).toBe(3);
    });

    it('debe obtener el monto inicial', () => {
      expect(component.montoInicial()).toBe(50000);
    });

    it('debe obtener el efectivo disponible', () => {
      expect(component.efectivoDisponible()).toBe(63000);
    });

    it('debe obtener el total cobrado', () => {
      expect(component.totalCobros()).toBe(28400);
    });

    it('debe obtener los cobros en efectivo', () => {
      expect(component.cobrosEfectivo()).toBe(10000);
    });

    it('debe obtener los cobros electrónicos', () => {
      expect(component.cobrosElectronicos()).toBe(18400);
    });

    it('debe obtener el total de ingresos', () => {
      expect(component.totalIngresos()).toBe(5000);
    });

    it('debe obtener el total de egresos', () => {
      expect(component.totalEgresos()).toBe(2000);
    });

    it('debe obtener los cobros por método', () => {
      expect(component.cobrosPorMetodo())
        .toEqual(resumenMock.cobrosPorMetodo);
    });

    it('debe devolver una lista vacía de métodos sin resumen', () => {
      component.resumenCaja.set(null);

      expect(component.cobrosPorMetodo()).toEqual([]);
    });

    it('debe devolver cero cuando el efectivo disponible es null', () => {
      component.resumenCaja.set({
        ...resumenMock,
        efectivoDisponible: null,
      });

      expect(component.efectivoDisponible()).toBe(0);
    });
  });

  describe('Filtros', () => {
    beforeEach(() => {
      component.cargarCajas();
    });

    it('debe mostrar todas las cajas inicialmente', () => {
      expect(component.cajasFiltradas()).toEqual(cajasMock);
    });

    it('debe filtrar por cajas abiertas', () => {
      component.cambiarFiltroEstado('Abierta');

      expect(component.cajasFiltradas())
        .toEqual([cajaAbierta]);
    });

    it('debe filtrar por cajas cerradas', () => {
      component.cambiarFiltroEstado('Cerrada');

      expect(component.cajasFiltradas()).toEqual([
        cajaCerrada,
        cajaConSobrante,
        cajaConFaltante,
      ]);
    });

    it('debe buscar por ID', () => {
      component.actualizarBusqueda('3');

      expect(component.cajasFiltradas())
        .toEqual([cajaAbierta]);
    });

    it('debe buscar por observaciones', () => {
      component.actualizarBusqueda('pruebas');

      expect(component.cajasFiltradas())
        .toEqual([cajaAbierta]);
    });

    it('debe ignorar mayúsculas y minúsculas', () => {
      component.actualizarBusqueda('PRUEBAS');

      expect(component.cajasFiltradas())
        .toEqual([cajaAbierta]);
    });

    it('debe ignorar espacios al comienzo y al final', () => {
      component.actualizarBusqueda('  pruebas  ');

      expect(component.cajasFiltradas())
        .toEqual([cajaAbierta]);
    });

    it('debe ignorar observaciones nulas', () => {
      component.actualizarBusqueda('1');

      expect(component.cajasFiltradas())
        .toEqual([cajaConSobrante]);
    });

    it('debe combinar búsqueda y estado', () => {
      component.actualizarBusqueda('cierre');
      component.cambiarFiltroEstado('Cerrada');

      expect(component.cajasFiltradas())
        .toEqual([cajaCerrada]);
    });

    it('debe devolver una lista vacía cuando no hay coincidencias', () => {
      component.actualizarBusqueda('inexistente');

      expect(component.cajasFiltradas()).toEqual([]);
    });

    it('debe devolver una lista vacía con filtros incompatibles', () => {
      component.actualizarBusqueda('pruebas');
      component.cambiarFiltroEstado('Cerrada');

      expect(component.cajasFiltradas()).toEqual([]);
    });

    it('no debe detectar filtros activos inicialmente', () => {
      expect(component.hayFiltrosActivos()).toBe(false);
    });

    it('debe detectar una búsqueda activa', () => {
      component.actualizarBusqueda('caja');

      expect(component.hayFiltrosActivos()).toBe(true);
    });

    it('debe detectar un filtro de estado activo', () => {
      component.cambiarFiltroEstado('Abierta');

      expect(component.hayFiltrosActivos()).toBe(true);
    });

    it('no debe considerar los espacios como filtro activo', () => {
      component.actualizarBusqueda('   ');

      expect(component.hayFiltrosActivos()).toBe(false);
    });

    it('debe limpiar todos los filtros', () => {
      component.actualizarBusqueda('caja');
      component.cambiarFiltroEstado('Abierta');

      component.limpiarFiltros();

      expect(component.busqueda()).toBe('');
      expect(component.filtroEstado()).toBe('todos');
      expect(component.cajasFiltradas()).toEqual(cajasMock);
      expect(component.hayFiltrosActivos()).toBe(false);
    });

    it('no debe consultar nuevamente el servidor al filtrar', () => {
      cajaServiceMock.getCajas.mockClear();

      component.actualizarBusqueda('caja');
      component.cambiarFiltroEstado('Abierta');

      expect(cajaServiceMock.getCajas)
        .not.toHaveBeenCalled();
    });
  });

  describe('Formato de moneda', () => {
    const normalizar = (valor: string): string =>
      valor.replace(/\s/g, '');

    it('debe formatear importes en pesos argentinos', () => {
      expect(
        normalizar(component.formatearMoneda(28400)),
      ).toBe('$28.400,00');
    });

    it('debe formatear importes con decimales', () => {
      expect(
        normalizar(component.formatearMoneda(1500.75)),
      ).toBe('$1.500,75');
    });

    it('debe formatear un monto de cero', () => {
      expect(
        normalizar(component.formatearMoneda(0)),
      ).toBe('$0,00');
    });

    it('debe formatear importes negativos', () => {
      expect(
        normalizar(component.formatearMoneda(-500)),
      ).toBe('-$500,00');
    });

    it('debe representar un importe nulo con un guion', () => {
      expect(component.formatearMoneda(null)).toBe('—');
    });

    it('debe manejar un importe NaN', () => {
      expect(component.formatearMoneda(NaN)).toBe('—');
    });

    it('debe manejar un importe infinito', () => {
      expect(
        component.formatearMoneda(Infinity),
      ).toBe('—');
    });
  });

  describe('Formato de fecha', () => {
    it('debe mostrar el horario de Argentina', () => {
      const resultado = component.formatearFecha(
        '2026-12-10T16:07:47Z',
      );

      expect(resultado).toContain('13:07');
    });

    it('debe normalizar fechas sin indicador UTC', () => {
      expect(
        component.formatearFecha('2026-12-10T16:07:47'),
      ).toBe(
        component.formatearFecha('2026-12-10T16:07:47Z'),
      );
    });

    it('debe respetar las fechas con zona horaria explícita', () => {
      expect(
        component.formatearFecha('2026-12-10T13:07:47-03:00'),
      ).toBe(
        component.formatearFecha('2026-12-10T16:07:47Z'),
      );
    });

    it('debe mostrar horas en formato de 24 horas', () => {
      expect(
        component.formatearFecha('2026-12-10T23:00:00Z'),
      ).toContain('20:00');
    });

    it('debe manejar una fecha nula', () => {
      expect(component.formatearFecha(null))
        .toBe('Sin información');
    });

    it('debe manejar una fecha vacía', () => {
      expect(component.formatearFecha(''))
        .toBe('Sin información');
    });

    it('debe manejar una fecha inválida', () => {
      expect(component.formatearFecha('fecha-invalida'))
        .toBe('Sin información');
    });
  });

  describe('Resultado del arqueo', () => {
    it('debe mostrar pendiente para una caja abierta', () => {
      expect(component.obtenerResultadoArqueo(cajaAbierta))
        .toBe('Pendiente');
    });

    it('debe mostrar caja cuadrada cuando la diferencia es cero', () => {
      expect(component.obtenerResultadoArqueo(cajaCerrada))
        .toBe('Caja cuadrada');
    });

    it('debe mostrar sobrante para una diferencia positiva', () => {
      expect(
        component.obtenerResultadoArqueo(cajaConSobrante),
      ).toBe('Sobrante');
    });

    it('debe mostrar faltante para una diferencia negativa', () => {
      expect(
        component.obtenerResultadoArqueo(cajaConFaltante),
      ).toBe('Faltante');
    });

    it('debe mostrar pendiente cuando no existe diferencia', () => {
      expect(
        component.obtenerResultadoArqueo({
          ...cajaCerrada,
          diferencia: null,
        }),
      ).toBe('Pendiente');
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
        'No tenés permisos para gestionar caja.',
      ],
      [
        404,
        'No se encontró la información de caja solicitada.',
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
        'No se pudo cargar la información de caja.',
      ],
    ])(
      'debe manejar el error HTTP %s',
      (status, mensaje) => {
        cajaServiceMock.getCajas.mockReturnValue(
          throwError(() => crearError(status)),
        );

        component.cargarCajas();

        expect(component.errorCarga()).toBe(true);
        expect(component.errorMessage()).toBe(mensaje);
        expect(component.isLoading()).toBe(false);
      },
    );

    it('debe mostrar el mensaje de error enviado por el backend', () => {
      cajaServiceMock.getCajas.mockReturnValue(
        throwError(() => crearError(
          400,
          'El estado no es válido.',
        )),
      );

      component.cargarCajas();

      expect(component.errorMessage())
        .toBe('El estado no es válido.');
    });

    it('debe manejar mensajes de conflicto estructurados', () => {
      cajaServiceMock.getCajas.mockReturnValue(
        throwError(() => crearError(
          409,
          {
            mensaje: 'Conflicto de caja.',
          },
        )),
      );

      component.cargarCajas();

      expect(component.errorMessage())
        .toBe('Conflicto de caja.');
    });

    it('debe ignorar mensajes de error vacíos', () => {
      cajaServiceMock.getCajas.mockReturnValue(
        throwError(() => crearError(400, '   ')),
      );

      component.cargarCajas();

      expect(component.errorMessage())
        .toBe('Los datos enviados no son válidos.');
    });

    it('debe manejar errores al consultar la caja abierta', () => {
      cajaServiceMock.getCajaAbierta.mockReturnValue(
        throwError(() => crearError(500)),
      );

      component.cargarCajas();

      expect(component.errorCarga()).toBe(true);
      expect(component.isLoading()).toBe(false);
    });

    it('no debe interpretar un error 403 como caja cerrada', () => {
      cajaServiceMock.getCajaAbierta.mockReturnValue(
        throwError(() => crearError(403)),
      );

      component.cargarCajas();

      expect(component.errorCarga()).toBe(true);
      expect(component.errorMessage())
        .toBe('No tenés permisos para gestionar caja.');
    });

    it('debe manejar errores al consultar el resumen', () => {
      cajaServiceMock.getResumenCaja.mockReturnValue(
        throwError(() => crearError(500)),
      );

      component.cargarCajas();

      expect(component.errorCarga()).toBe(true);
      expect(component.resumenCaja()).toBeNull();
    });

    it('debe limpiar los datos anteriores al fallar la carga', () => {
      component.cargarCajas();

      cajaServiceMock.getCajas.mockReturnValue(
        throwError(() => crearError(500)),
      );

      component.cargarCajas();

      expect(component.cajas()).toEqual([]);
      expect(component.cajaAbierta()).toBeNull();
      expect(component.resumenCaja()).toBeNull();
    });

    it('debe permitir cerrar el mensaje de error', () => {
      component.errorMessage.set('Error de prueba');

      component.cerrarMensajeError();

      expect(component.errorMessage()).toBe('');
    });

    it('debe conservar el estado de error al cerrar el mensaje', () => {
      component.errorCarga.set(true);
      component.errorMessage.set('Error de prueba');

      component.cerrarMensajeError();

      expect(component.errorCarga()).toBe(true);
    });

    it('debe permitir cerrar el mensaje de éxito', () => {
      component.successMessage.set('Operación exitosa');

      component.cerrarMensajeExito();

      expect(component.successMessage()).toBe('');
    });

    it('debe permitir recuperar la información después de un error', () => {
      cajaServiceMock.getCajas.mockReturnValue(
        throwError(() => crearError(500)),
      );

      component.cargarCajas();

      cajaServiceMock.getCajas.mockReturnValue(
        of(cajasMock),
      );

      component.cargarCajas();

      expect(component.errorCarga()).toBe(false);
      expect(component.errorMessage()).toBe('');
      expect(component.cajas()).toEqual(cajasMock);
    });
  });

  describe('Interfaz', () => {
    it('debe mostrar el título Caja', () => {
      fixture.detectChanges();

      const titulo: HTMLElement =
        fixture.nativeElement.querySelector('.page-heading h2');

      expect(titulo.textContent?.trim()).toBe('Caja');
    });

    it('debe mostrar el estado de la caja abierta', () => {
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Caja #3');
    });

    it('debe mostrar las cuatro tarjetas de indicadores', () => {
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

    it('debe mostrar los cobros por método de pago', () => {
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Transferencia bancaria');
    });

    it('debe mostrar el historial de cajas', () => {
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Historial de cajas');
    });

    it('debe mostrar todas las filas del historial', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelectorAll('tbody tr')
          .length,
      ).toBe(4);
    });

    it('debe actualizar las filas al filtrar por estado', () => {
      fixture.detectChanges();

      component.cambiarFiltroEstado('Abierta');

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
        .toContain('No se encontraron resultados');
    });

    it('debe mostrar un mensaje cuando no existen cajas', () => {
      cajaServiceMock.getCajas.mockReturnValue(of([]));

      cajaServiceMock.getCajaAbierta.mockReturnValue(
        throwError(() => crearError(404)),
      );

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('No hay cajas registradas');
    });

    it('debe mostrar los resultados de arqueo', () => {
      fixture.detectChanges();

      const contenido = fixture.nativeElement.textContent;

      expect(contenido).toContain('Caja cuadrada');
      expect(contenido).toContain('Sobrante');
      expect(contenido).toContain('Faltante');
    });

    it('debe mostrar el estado de carga', () => {
      const respuesta = new Subject<Caja[]>();

      cajaServiceMock.getCajas.mockReturnValue(respuesta);

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Cargando información de caja');

      respuesta.next(cajasMock);
      respuesta.complete();
    });

    it('debe deshabilitar el botón actualizar durante la carga', () => {
      const respuesta = new Subject<Caja[]>();

      cajaServiceMock.getCajas.mockReturnValue(respuesta);

      fixture.detectChanges();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '.page-actions button',
        );

      expect(boton.disabled).toBe(true);

      respuesta.next(cajasMock);
      respuesta.complete();
    });

    it('debe actualizar la información mediante el botón', () => {
      fixture.detectChanges();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '.page-actions button',
        );

      boton.click();

      expect(cajaServiceMock.getCajas)
        .toHaveBeenCalledTimes(2);
    });

    it('debe ocultar los datos cuando existe un error de carga', () => {
      cajaServiceMock.getCajas.mockReturnValue(
        throwError(() => crearError(500)),
      );

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.cash-status'),
      ).toBeNull();

      expect(
        fixture.nativeElement.querySelector('.history-panel'),
      ).toBeNull();
    });

    it('debe mostrar el mensaje de error en la interfaz', () => {
      cajaServiceMock.getCajas.mockReturnValue(
        throwError(() => crearError(500)),
      );

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Ocurrió un error interno en el servidor.');
    });

    it('debe mostrar el mensaje de éxito en la interfaz', () => {
      fixture.detectChanges();

      component.successMessage.set('Operación exitosa');

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Operación exitosa');
    });

    it('debe mostrar un mensaje cuando no existen cobros', () => {
      cajaServiceMock.getResumenCaja.mockReturnValue(
        of({
          ...resumenMock,
          cobrosPorMetodo: [],
          totalCobros: 0,
          cobrosEfectivo: 0,
          cobrosElectronicos: 0,
          efectivoDisponible: 53000,
          montoEsperado: 53000,
        }),
      );

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Todavía no se registraron cobros.');
    });
  });

  describe('Destrucción del componente', () => {
    it('debe cancelar la carga pendiente al destruirse', () => {
      const respuesta = new Subject<Caja[]>();

      cajaServiceMock.getCajas.mockReturnValue(respuesta);

      fixture.detectChanges();

      expect(component.isLoading()).toBe(true);

      fixture.destroy();

      expect(component.isLoading()).toBe(false);
    });

    it('no debe actualizar los datos después de destruirse', () => {
      const respuesta = new Subject<Caja[]>();

      cajaServiceMock.getCajas.mockReturnValue(respuesta);

      fixture.detectChanges();
      fixture.destroy();

      respuesta.next(cajasMock);
      respuesta.complete();

      expect(component.cajas()).toEqual([]);
    });
  });
  describe('Modal de apertura de caja', () => {
  const respuestaApertura: AbrirCajaResponse = {
    mensaje: 'Caja abierta correctamente.',
    id: 3,
    fechaApertura: '2026-12-11T15:00:00Z',
    montoInicial: 50000,
    estado: 'Abierta',
    observaciones: null,
  };

  beforeEach(() => {
    cajaServiceMock.getCajaAbierta.mockReturnValue(
      throwError(() => crearError(404)),
    );

    cajaServiceMock.getCajas.mockReturnValue(
      of([cajaCerrada]),
    );

    component.cargarCajas();
  });

  it('debe inicializar el modal cerrado', () => {
    expect(component.mostrarApertura()).toBe(false);
    expect(component.modalAbierto()).toBe(false);
  });

  it('debe permitir abrir caja cuando no existe una abierta', () => {
    expect(component.puedeAbrirCaja()).toBe(true);
  });

  it('debe abrir el formulario', () => {
    component.abrirFormularioApertura();

    expect(component.mostrarApertura()).toBe(true);
    expect(component.modalAbierto()).toBe(true);
  });

  it('debe bloquear el desplazamiento al abrir el formulario', () => {
    component.abrirFormularioApertura();

    expect(scrollStrategyMock.enable)
      .toHaveBeenCalledTimes(1);
  });

  it('debe cerrar el formulario', () => {
    component.abrirFormularioApertura();
    component.cerrarFormularioApertura();

    expect(component.mostrarApertura()).toBe(false);
    expect(component.modalAbierto()).toBe(false);
  });

  it('debe desbloquear el desplazamiento al cerrar', () => {
    component.abrirFormularioApertura();
    component.cerrarFormularioApertura();

    expect(scrollStrategyMock.disable)
      .toHaveBeenCalledTimes(1);
  });

  it('no debe abrir el formulario dos veces', () => {
    component.abrirFormularioApertura();
    component.abrirFormularioApertura();

    expect(scrollStrategyMock.enable)
      .toHaveBeenCalledTimes(1);
  });

  it('no debe abrir el formulario si existe una caja abierta', () => {
    component.cajaAbierta.set(cajaAbierta);

    component.abrirFormularioApertura();

    expect(component.mostrarApertura()).toBe(false);
  });

  it('no debe abrir el formulario durante la carga', () => {
    component.isLoading.set(true);

    component.abrirFormularioApertura();

    expect(component.mostrarApertura()).toBe(false);
  });

  it('no debe abrir el formulario si existe un error de carga', () => {
    component.errorCarga.set(true);

    component.abrirFormularioApertura();

    expect(component.mostrarApertura()).toBe(false);
  });

  it('debe limpiar los mensajes al abrir el formulario', () => {
    component.errorMessage.set('Error anterior');
    component.successMessage.set('Mensaje anterior');

    component.abrirFormularioApertura();

    expect(component.errorMessage()).toBe('');
    expect(component.successMessage()).toBe('');
  });

  it('no debe actualizar el listado mientras el modal está abierto', () => {
    component.abrirFormularioApertura();

    cajaServiceMock.getCajas.mockClear();

    component.actualizarListado();

    expect(cajaServiceMock.getCajas)
      .not.toHaveBeenCalled();
  });

  it('no debe desbloquear el desplazamiento si el modal está cerrado', () => {
    component.cerrarFormularioApertura();

    expect(scrollStrategyMock.disable)
      .not.toHaveBeenCalled();
  });

  it('debe cerrar el formulario después de una apertura exitosa', () => {
    component.abrirFormularioApertura();

    component.onCajaAbierta(respuestaApertura);

    expect(component.mostrarApertura()).toBe(false);
  });

  it('debe mostrar el mensaje de apertura exitosa', () => {
    component.onCajaAbierta(respuestaApertura);

    expect(component.successMessage())
      .toBe('Caja abierta correctamente.');
  });

  it('debe limpiar los filtros después de la apertura', () => {
    component.actualizarBusqueda('caja');
    component.cambiarFiltroEstado('Cerrada');

    component.onCajaAbierta(respuestaApertura);

    expect(component.busqueda()).toBe('');
    expect(component.filtroEstado()).toBe('todos');
  });

  it('debe recargar las cajas después de la apertura', () => {
    cajaServiceMock.getCajas.mockClear();

    component.onCajaAbierta(respuestaApertura);

    expect(cajaServiceMock.getCajas)
      .toHaveBeenCalledTimes(1);
  });

  it('debe actualizar la caja abierta y su resumen', () => {
    cajaServiceMock.getCajaAbierta.mockReturnValue(
      of(cajaAbierta),
    );

    cajaServiceMock.getCajas.mockReturnValue(
      of(cajasMock),
    );

    component.onCajaAbierta(respuestaApertura);

    expect(component.cajaAbierta()).toEqual(cajaAbierta);
    expect(component.resumenCaja()).toEqual(resumenMock);
  });

  it('debe mostrar el botón Abrir caja', () => {
    fixture.detectChanges();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '.page-actions .button-primary',
      );

    expect(boton).toBeTruthy();
    expect(boton.disabled).toBe(false);
  });

  it('debe ocultar el botón cuando existe una caja abierta', () => {
    cajaServiceMock.getCajaAbierta.mockReturnValue(
      of(cajaAbierta),
    );

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        '.page-actions .button-primary',
      ),
    ).toBeNull();
  });

  it('debe mostrar el modal al presionar Abrir caja', () => {
    fixture.detectChanges();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '.page-actions .button-primary',
      );

    boton.click();

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        'app-caja-apertura',
      ),
    ).toBeTruthy();
  });

  it('debe desbloquear el desplazamiento al destruirse', () => {
    component.abrirFormularioApertura();

    fixture.destroy();

    expect(scrollStrategyMock.disable)
      .toHaveBeenCalledTimes(1);
  });
});
describe('Modal de detalle de caja', () => {
  beforeEach(() => {
    component.cargarCajas();
  });

  it('debe inicializar el modal de detalle cerrado', () => {
    expect(component.mostrarDetalle()).toBe(false);
  });

  it('debe inicializar la caja seleccionada como null', () => {
    expect(component.cajaSeleccionada()).toBeNull();
  });

  it('debe abrir el detalle de una caja abierta', () => {
    component.abrirDetalle(cajaAbierta);

    expect(component.mostrarDetalle()).toBe(true);
    expect(component.cajaSeleccionada()).toEqual(cajaAbierta);
  });

  it('debe abrir el detalle de una caja cerrada', () => {
    component.abrirDetalle(cajaCerrada);

    expect(component.mostrarDetalle()).toBe(true);
    expect(component.cajaSeleccionada()).toEqual(cajaCerrada);
  });

  it('debe detectar que existe un modal abierto', () => {
    component.abrirDetalle(cajaAbierta);

    expect(component.modalAbierto()).toBe(true);
  });

  it('debe bloquear el desplazamiento al abrir el detalle', () => {
    component.abrirDetalle(cajaAbierta);

    expect(scrollStrategyMock.enable)
      .toHaveBeenCalledTimes(1);
  });

  it('debe cerrar el detalle', () => {
    component.abrirDetalle(cajaAbierta);
    component.cerrarDetalle();

    expect(component.mostrarDetalle()).toBe(false);
    expect(component.modalAbierto()).toBe(false);
  });

  it('debe limpiar la caja seleccionada al cerrar', () => {
    component.abrirDetalle(cajaAbierta);
    component.cerrarDetalle();

    expect(component.cajaSeleccionada()).toBeNull();
  });

  it('debe desbloquear el desplazamiento al cerrar', () => {
    component.abrirDetalle(cajaAbierta);
    component.cerrarDetalle();

    expect(scrollStrategyMock.disable)
      .toHaveBeenCalledTimes(1);
  });

  it('no debe desbloquear el desplazamiento si el detalle está cerrado', () => {
    component.cerrarDetalle();

    expect(scrollStrategyMock.disable)
      .not.toHaveBeenCalled();
  });

  it('no debe abrir el detalle dos veces', () => {
    component.abrirDetalle(cajaAbierta);
    component.abrirDetalle(cajaCerrada);

    expect(component.cajaSeleccionada()).toEqual(cajaAbierta);

    expect(scrollStrategyMock.enable)
      .toHaveBeenCalledTimes(1);
  });

  it('no debe abrir el detalle durante la carga', () => {
    component.isLoading.set(true);

    component.abrirDetalle(cajaAbierta);

    expect(component.mostrarDetalle()).toBe(false);
  });

  it('no debe abrir el detalle cuando existe un error de carga', () => {
    component.errorCarga.set(true);

    component.abrirDetalle(cajaAbierta);

    expect(component.mostrarDetalle()).toBe(false);
  });

  it('no debe abrir el detalle si el modal de apertura está abierto', () => {
    component.mostrarApertura.set(true);

    component.abrirDetalle(cajaAbierta);

    expect(component.mostrarDetalle()).toBe(false);
  });

  it('no debe abrir el formulario de apertura si el detalle está abierto', () => {
    component.abrirDetalle(cajaCerrada);
    component.cajaAbierta.set(null);

    component.abrirFormularioApertura();

    expect(component.mostrarApertura()).toBe(false);
  });

  it.each([
    0,
    -1,
    1.5,
    NaN,
    Infinity,
  ])('no debe abrir el detalle con ID inválido %s', id => {
    component.abrirDetalle({
      ...cajaAbierta,
      id,
    });

    expect(component.mostrarDetalle()).toBe(false);
    expect(component.cajaSeleccionada()).toBeNull();

    expect(scrollStrategyMock.enable)
      .not.toHaveBeenCalled();
  });

  it('no debe actualizar el listado mientras el detalle está abierto', () => {
    component.abrirDetalle(cajaAbierta);

    cajaServiceMock.getCajas.mockClear();

    component.actualizarListado();

    expect(cajaServiceMock.getCajas)
      .not.toHaveBeenCalled();
  });

  it('debe mostrar un botón de detalle por cada caja', () => {
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll(
        '.button-detail',
      ).length,
    ).toBe(cajasMock.length);
  });

  it('debe abrir el modal al presionar Ver detalle', async () => {
    fixture.detectChanges();
    await fixture.whenStable();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '.button-detail',
      );

    expect(boton).toBeTruthy();
    expect(boton.disabled).toBe(false);

    boton.click();

    expect(component.mostrarDetalle()).toBe(true);

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        'app-caja-detalle',
      ),
    ).toBeTruthy();
  });

  it('debe consultar el ID de la caja seleccionada', () => {
    cajaServiceMock.getCajaPorId.mockReturnValue(
      of(cajaCerrada),
    );

    cajaServiceMock.getResumenCaja.mockReturnValue(
      of({
        ...resumenMock,
        cajaId: cajaCerrada.id,
        estado: 'Cerrada',
        fechaCierre: cajaCerrada.fechaCierre,
        efectivoDisponible: null,
        montoReal: cajaCerrada.montoReal,
        diferencia: cajaCerrada.diferencia,
      }),
    );

    fixture.detectChanges();

    cajaServiceMock.getResumenCaja.mockClear();

    component.abrirDetalle(cajaCerrada);

    fixture.detectChanges();

    expect(cajaServiceMock.getCajaPorId)
      .toHaveBeenCalledWith(cajaCerrada.id);

    expect(cajaServiceMock.getResumenCaja)
      .toHaveBeenCalledWith(cajaCerrada.id);

    expect(movimientoServiceMock.getMovimientosCaja)
      .toHaveBeenCalledWith(cajaCerrada.id);
  });

  it('debe eliminar el modal del DOM al cerrar', () => {
    fixture.detectChanges();

    component.abrirDetalle(cajaAbierta);

    fixture.detectChanges();

    component.cerrarDetalle();

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        'app-caja-detalle',
      ),
    ).toBeNull();
  });

  it('debe desbloquear el desplazamiento al destruirse', () => {
    component.abrirDetalle(cajaAbierta);

    fixture.destroy();

    expect(scrollStrategyMock.disable)
      .toHaveBeenCalledTimes(1);
  });
});
describe('Modal de movimientos de caja', () => {
  const respuestaMovimiento: RegistrarMovimientoCajaResponse = {
    mensaje: 'Movimiento registrado correctamente.',
    id: 1,
    cajaId: 3,
    tipo: TipoMovimientoCaja.Ingreso,
    tipoMovimiento: 'Ingreso',
    monto: 5000,
    concepto: 'Refuerzo de caja',
    observacion: null,
    fechaMovimiento: '2026-12-12T15:00:00Z',
    efectivoAnterior: 63000,
    efectivoDisponible: 68000,
  };

  beforeEach(() => {
    component.cargarCajas();

    movimientoServiceMock.registrarMovimiento
      .mockReturnValue(of(respuestaMovimiento));
  });

  it('debe inicializar el modal de movimiento cerrado', () => {
    expect(component.mostrarMovimiento()).toBe(false);
  });

  it('debe inicializar el tipo de movimiento como null', () => {
    expect(component.tipoMovimientoSeleccionado()).toBeNull();
  });

  it('debe permitir registrar movimientos con una caja abierta', () => {
    expect(component.puedeRegistrarMovimiento()).toBe(true);
  });

  it('debe permitir registrar egresos con efectivo disponible', () => {
    expect(component.puedeRegistrarEgreso()).toBe(true);
  });

  it('debe abrir el formulario de ingreso', () => {
    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Ingreso,
    );

    expect(component.mostrarMovimiento()).toBe(true);

    expect(component.tipoMovimientoSeleccionado())
      .toBe(TipoMovimientoCaja.Ingreso);
  });

  it('debe abrir el formulario de egreso', () => {
    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Egreso,
    );

    expect(component.mostrarMovimiento()).toBe(true);

    expect(component.tipoMovimientoSeleccionado())
      .toBe(TipoMovimientoCaja.Egreso);
  });

  it('debe detectar que existe un modal abierto', () => {
    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Ingreso,
    );

    expect(component.modalAbierto()).toBe(true);
  });

  it('debe bloquear el desplazamiento al abrir el formulario', () => {
    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Ingreso,
    );

    expect(scrollStrategyMock.enable)
      .toHaveBeenCalledTimes(1);
  });

  it('debe cerrar el formulario de movimiento', () => {
    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Ingreso,
    );

    component.cerrarFormularioMovimiento();

    expect(component.mostrarMovimiento()).toBe(false);
    expect(component.modalAbierto()).toBe(false);
  });

  it('debe limpiar el tipo seleccionado al cerrar', () => {
    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Ingreso,
    );

    component.cerrarFormularioMovimiento();

    expect(component.tipoMovimientoSeleccionado()).toBeNull();
  });

  it('debe desbloquear el desplazamiento al cerrar', () => {
    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Ingreso,
    );

    component.cerrarFormularioMovimiento();

    expect(scrollStrategyMock.disable)
      .toHaveBeenCalledTimes(1);
  });

  it('no debe desbloquear el desplazamiento si el modal está cerrado', () => {
    component.cerrarFormularioMovimiento();

    expect(scrollStrategyMock.disable)
      .not.toHaveBeenCalled();
  });

  it('no debe abrir dos formularios simultáneamente', () => {
    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Ingreso,
    );

    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Egreso,
    );

    expect(component.tipoMovimientoSeleccionado())
      .toBe(TipoMovimientoCaja.Ingreso);

    expect(scrollStrategyMock.enable)
      .toHaveBeenCalledTimes(1);
  });

  it('no debe abrir el formulario sin caja abierta', () => {
    component.cajaAbierta.set(null);

    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Ingreso,
    );

    expect(component.mostrarMovimiento()).toBe(false);
  });

  it('no debe abrir el formulario sin resumen de caja', () => {
    component.resumenCaja.set(null);

    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Ingreso,
    );

    expect(component.mostrarMovimiento()).toBe(false);
  });

  it('no debe permitir movimientos con una caja cerrada', () => {
    component.cajaAbierta.set(cajaCerrada);

    expect(component.puedeRegistrarMovimiento()).toBe(false);
  });

  it('no debe permitir movimientos con un resumen cerrado', () => {
    component.resumenCaja.set({
      ...resumenMock,
      estado: 'Cerrada',
    });

    expect(component.puedeRegistrarMovimiento()).toBe(false);
  });

  it('no debe permitir movimientos con un resumen de otra caja', () => {
    component.resumenCaja.set({
      ...resumenMock,
      cajaId: 999,
    });

    expect(component.puedeRegistrarMovimiento()).toBe(false);
  });

  it.each([
    null,
    NaN,
    Infinity,
    -100,
  ])('no debe permitir movimientos con efectivo inválido %s', efectivo => {
    component.resumenCaja.set({
      ...resumenMock,
      efectivoDisponible: efectivo,
    });

    expect(component.puedeRegistrarMovimiento()).toBe(false);
  });

  it('debe permitir ingresos con efectivo en cero', () => {
    component.resumenCaja.set({
      ...resumenMock,
      efectivoDisponible: 0,
    });

    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Ingreso,
    );

    expect(component.mostrarMovimiento()).toBe(true);
  });

  it('no debe permitir egresos con efectivo en cero', () => {
    component.resumenCaja.set({
      ...resumenMock,
      efectivoDisponible: 0,
    });

    expect(component.puedeRegistrarEgreso()).toBe(false);

    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Egreso,
    );

    expect(component.mostrarMovimiento()).toBe(false);
  });

  it('no debe permitir un tipo de movimiento inválido', () => {
    component.abrirFormularioMovimiento(
      99 as TipoMovimientoCaja,
    );

    expect(component.mostrarMovimiento()).toBe(false);
  });

  it('no debe abrir el formulario durante la carga', () => {
    component.isLoading.set(true);

    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Ingreso,
    );

    expect(component.mostrarMovimiento()).toBe(false);
  });

  it('no debe abrir el formulario cuando existe un error de carga', () => {
    component.errorCarga.set(true);

    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Ingreso,
    );

    expect(component.mostrarMovimiento()).toBe(false);
  });

  it('no debe abrir el formulario si el detalle está abierto', () => {
    component.abrirDetalle(cajaAbierta);

    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Ingreso,
    );

    expect(component.mostrarMovimiento()).toBe(false);
  });

  it('no debe abrir el formulario si la apertura está abierta', () => {
    component.mostrarApertura.set(true);

    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Ingreso,
    );

    expect(component.mostrarMovimiento()).toBe(false);
  });

  it('no debe abrir el detalle mientras registra un movimiento', () => {
    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Ingreso,
    );

    component.abrirDetalle(cajaAbierta);

    expect(component.mostrarDetalle()).toBe(false);
  });

  it('no debe actualizar el listado con el modal abierto', () => {
    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Ingreso,
    );

    cajaServiceMock.getCajas.mockClear();

    component.actualizarListado();

    expect(cajaServiceMock.getCajas)
      .not.toHaveBeenCalled();
  });

  it('debe limpiar los mensajes al abrir el formulario', () => {
    component.errorMessage.set('Error anterior');
    component.successMessage.set('Mensaje anterior');

    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Ingreso,
    );

    expect(component.errorMessage()).toBe('');
    expect(component.successMessage()).toBe('');
  });

  it('debe cerrar el formulario después de registrar el movimiento', () => {
    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Ingreso,
    );

    component.onMovimientoRegistrado(respuestaMovimiento);

    expect(component.mostrarMovimiento()).toBe(false);
    expect(component.tipoMovimientoSeleccionado()).toBeNull();
  });

  it('debe mostrar el mensaje de éxito', () => {
    component.onMovimientoRegistrado(respuestaMovimiento);

    expect(component.successMessage())
      .toBe('Movimiento registrado correctamente.');
  });

  it('debe recargar las cajas después del movimiento', () => {
    cajaServiceMock.getCajas.mockClear();

    component.onMovimientoRegistrado(respuestaMovimiento);

    expect(cajaServiceMock.getCajas)
      .toHaveBeenCalledTimes(1);
  });

  it('debe actualizar el efectivo disponible después del movimiento', () => {
    cajaServiceMock.getResumenCaja.mockReturnValue(
      of({
        ...resumenMock,
        totalIngresos: 10000,
        efectivoDisponible: 68000,
        montoEsperado: 68000,
      }),
    );

    component.onMovimientoRegistrado(respuestaMovimiento);

    expect(component.efectivoDisponible()).toBe(68000);
    expect(component.totalIngresos()).toBe(10000);
  });

  it('debe conservar los filtros del historial', () => {
    component.actualizarBusqueda('caja');
    component.cambiarFiltroEstado('Abierta');

    component.onMovimientoRegistrado(respuestaMovimiento);

    expect(component.busqueda()).toBe('caja');
    expect(component.filtroEstado()).toBe('Abierta');
  });

  it('debe mostrar el botón Registrar ingreso', () => {
    fixture.detectChanges();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '.page-actions .button-income',
      );

    expect(boton).toBeTruthy();
    expect(boton.disabled).toBe(false);
  });

  it('debe mostrar el botón Registrar egreso', () => {
    fixture.detectChanges();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '.page-actions .button-expense',
      );

    expect(boton).toBeTruthy();
    expect(boton.disabled).toBe(false);
  });

  it('debe deshabilitar el botón de egreso cuando no hay efectivo', () => {
    cajaServiceMock.getResumenCaja.mockReturnValue(
      of({
        ...resumenMock,
        efectivoDisponible: 0,
      }),
    );

    fixture.detectChanges();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '.page-actions .button-expense',
      );

    expect(boton.disabled).toBe(true);
  });

  it('debe ocultar los botones de movimiento sin caja abierta', () => {
    cajaServiceMock.getCajaAbierta.mockReturnValue(
      throwError(() => crearError(404)),
    );

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        '.page-actions .button-income',
      ),
    ).toBeNull();

    expect(
      fixture.nativeElement.querySelector(
        '.page-actions .button-expense',
      ),
    ).toBeNull();
  });

  it('debe abrir el modal al presionar Registrar ingreso', async () => {
    fixture.detectChanges();
    await fixture.whenStable();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '.page-actions .button-income',
      );

    boton.click();

    expect(component.mostrarMovimiento()).toBe(true);

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        'app-caja-movimiento',
      ),
    ).toBeTruthy();

    expect(component.tipoMovimientoSeleccionado())
      .toBe(TipoMovimientoCaja.Ingreso);
  });

  it('debe abrir el modal al presionar Registrar egreso', async () => {
    fixture.detectChanges();
    await fixture.whenStable();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '.page-actions .button-expense',
      );

    boton.click();

    expect(component.mostrarMovimiento()).toBe(true);

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        'app-caja-movimiento',
      ),
    ).toBeTruthy();

    expect(component.tipoMovimientoSeleccionado())
      .toBe(TipoMovimientoCaja.Egreso);
  });

  it('debe eliminar el modal del DOM al cancelar', () => {
    fixture.detectChanges();

    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Ingreso,
    );

    fixture.detectChanges();

    component.cerrarFormularioMovimiento();

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        'app-caja-movimiento',
      ),
    ).toBeNull();
  });

  it('debe desbloquear el desplazamiento al destruirse', () => {
    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Ingreso,
    );

    fixture.destroy();

    expect(scrollStrategyMock.disable)
      .toHaveBeenCalledTimes(1);
  });
});
describe('Modal de cierre de caja', () => {
  const respuestaCierre: CerrarCajaResponse = {
    mensaje: 'Caja cerrada correctamente.',
    id: 3,
    fechaApertura: cajaAbierta.fechaApertura,
    fechaCierre: '2026-12-12T22:00:00Z',
    montoInicial: 50000,
    cobrosEfectivo: 10000,
    totalIngresos: 5000,
    totalEgresos: 2000,
    montoEsperado: 63000,
    montoReal: 63000,
    diferencia: 0,
    estado: 'Cerrada',
    observaciones: 'Cierre diario',
    resultadoArqueo: 'Caja cuadrada',
  };

  beforeEach(() => {
    component.cargarCajas();

    cajaServiceMock.cerrarCaja.mockReturnValue(
      of(respuestaCierre),
    );
  });

  it('debe inicializar el modal de cierre oculto', () => {
    expect(component.mostrarCierre()).toBe(false);
  });

  it('debe obtener el monto esperado del resumen', () => {
    expect(component.montoEsperadoCierre()).toBe(63000);
  });

  it('debe permitir cerrar una caja abierta', () => {
    expect(component.puedeCerrarCaja()).toBe(true);
  });

  it('debe abrir el formulario de cierre', () => {
    component.abrirFormularioCierre();

    expect(component.mostrarCierre()).toBe(true);
    expect(component.modalAbierto()).toBe(true);
  });

  it('debe bloquear el desplazamiento al abrir', () => {
    component.abrirFormularioCierre();

    expect(scrollStrategyMock.enable)
      .toHaveBeenCalledTimes(1);
  });

  it('debe cerrar el formulario', () => {
    component.abrirFormularioCierre();
    component.cerrarFormularioCierre();

    expect(component.mostrarCierre()).toBe(false);
    expect(component.modalAbierto()).toBe(false);
  });

  it('debe desbloquear el desplazamiento al cerrar', () => {
    component.abrirFormularioCierre();
    component.cerrarFormularioCierre();

    expect(scrollStrategyMock.disable)
      .toHaveBeenCalledTimes(1);
  });

  it('no debe desbloquear el desplazamiento si el modal está cerrado', () => {
    component.cerrarFormularioCierre();

    expect(scrollStrategyMock.disable)
      .not.toHaveBeenCalled();
  });

  it('no debe abrir dos formularios de cierre simultáneamente', () => {
    component.abrirFormularioCierre();
    component.abrirFormularioCierre();

    expect(scrollStrategyMock.enable)
      .toHaveBeenCalledTimes(1);
  });

  it('no debe permitir el cierre sin caja abierta', () => {
    component.cajaAbierta.set(null);

    expect(component.puedeCerrarCaja()).toBe(false);
  });

  it('no debe permitir el cierre sin resumen', () => {
    component.resumenCaja.set(null);

    expect(component.puedeCerrarCaja()).toBe(false);
    expect(component.montoEsperadoCierre()).toBeNull();
  });

  it('no debe permitir cerrar una caja cerrada', () => {
    component.cajaAbierta.set(cajaCerrada);

    expect(component.puedeCerrarCaja()).toBe(false);
  });

  it('no debe permitir el cierre con un resumen cerrado', () => {
    component.resumenCaja.set({
      ...resumenMock,
      estado: 'Cerrada',
    });

    expect(component.puedeCerrarCaja()).toBe(false);
  });

  it('no debe permitir el cierre con un resumen de otra caja', () => {
    component.resumenCaja.set({
      ...resumenMock,
      cajaId: 999,
    });

    expect(component.puedeCerrarCaja()).toBe(false);
  });

  it.each([
    NaN,
    Infinity,
    -100,
    10000000000000000,
  ])('no debe permitir el cierre con monto esperado inválido %s', monto => {
    component.resumenCaja.set({
      ...resumenMock,
      montoEsperado: monto,
    });

    expect(component.puedeCerrarCaja()).toBe(false);
  });

  it('debe permitir cerrar con monto esperado de cero', () => {
    component.resumenCaja.set({
      ...resumenMock,
      montoEsperado: 0,
      efectivoDisponible: 0,
    });

    expect(component.puedeCerrarCaja()).toBe(true);
  });

  it('no debe abrir el formulario durante la carga', () => {
    component.isLoading.set(true);

    component.abrirFormularioCierre();

    expect(component.mostrarCierre()).toBe(false);
  });

  it('no debe abrir el formulario cuando existe un error de carga', () => {
    component.errorCarga.set(true);

    component.abrirFormularioCierre();

    expect(component.mostrarCierre()).toBe(false);
  });

  it('no debe abrir el formulario si el detalle está abierto', () => {
    component.abrirDetalle(cajaAbierta);

    component.abrirFormularioCierre();

    expect(component.mostrarCierre()).toBe(false);
  });

  it('no debe abrir el formulario si existe una apertura en curso', () => {
    component.mostrarApertura.set(true);

    component.abrirFormularioCierre();

    expect(component.mostrarCierre()).toBe(false);
  });

  it('no debe abrir el formulario si hay un movimiento abierto', () => {
    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Ingreso,
    );

    component.abrirFormularioCierre();

    expect(component.mostrarCierre()).toBe(false);
  });

  it('no debe abrir movimientos mientras el cierre está abierto', () => {
    component.abrirFormularioCierre();

    component.abrirFormularioMovimiento(
      TipoMovimientoCaja.Ingreso,
    );

    expect(component.mostrarMovimiento()).toBe(false);
  });

  it('no debe abrir el detalle mientras el cierre está abierto', () => {
    component.abrirFormularioCierre();
    component.abrirDetalle(cajaAbierta);

    expect(component.mostrarDetalle()).toBe(false);
  });

  it('no debe actualizar el listado con el cierre abierto', () => {
    component.abrirFormularioCierre();

    cajaServiceMock.getCajas.mockClear();

    component.actualizarListado();

    expect(cajaServiceMock.getCajas)
      .not.toHaveBeenCalled();
  });

  it('debe limpiar los mensajes al abrir el formulario', () => {
    component.errorMessage.set('Error anterior');
    component.successMessage.set('Mensaje anterior');

    component.abrirFormularioCierre();

    expect(component.errorMessage()).toBe('');
    expect(component.successMessage()).toBe('');
  });

  it('debe cerrar el formulario después de un cierre exitoso', () => {
    component.abrirFormularioCierre();
    component.onCajaCerrada(respuestaCierre);

    expect(component.mostrarCierre()).toBe(false);
  });

  it('debe mostrar el mensaje de cierre exitoso', () => {
    component.onCajaCerrada(respuestaCierre);

    expect(component.successMessage())
      .toContain('Caja cerrada correctamente.');
  });

  it.each([
    ['Caja cuadrada', 0],
    ['Sobrante', 500],
    ['Faltante', -500],
  ] as const)(
    'debe mostrar el resultado de arqueo %s',
    (resultado, diferencia) => {
      component.onCajaCerrada({
        ...respuestaCierre,
        resultadoArqueo: resultado,
        diferencia,
        montoReal: 63000 + diferencia,
      });

      expect(component.successMessage())
        .toContain(resultado);

      expect(component.successMessage())
        .toContain(
          component.formatearMoneda(diferencia),
        );
    },
  );

  it('debe limpiar los filtros después del cierre', () => {
    component.actualizarBusqueda('caja');
    component.cambiarFiltroEstado('Abierta');

    component.onCajaCerrada(respuestaCierre);

    expect(component.busqueda()).toBe('');
    expect(component.filtroEstado()).toBe('todos');
  });

  it('debe recargar el listado después del cierre', () => {
    cajaServiceMock.getCajas.mockClear();

    component.onCajaCerrada(respuestaCierre);

    expect(cajaServiceMock.getCajas)
      .toHaveBeenCalledTimes(1);
  });

  it('debe actualizar el estado después de cerrar la caja', () => {
    const cajaFinalizada: Caja = {
      ...cajaAbierta,
      estado: 'Cerrada',
      fechaCierre: respuestaCierre.fechaCierre,
      montoEsperado: 63000,
      montoReal: 63000,
      diferencia: 0,
      observaciones: 'Cierre diario',
    };

    cajaServiceMock.getCajaAbierta.mockReturnValue(
      throwError(() => crearError(404)),
    );

    cajaServiceMock.getCajas.mockReturnValue(
      of([cajaFinalizada, cajaCerrada]),
    );

    component.onCajaCerrada(respuestaCierre);

    expect(component.hayCajaAbierta()).toBe(false);
    expect(component.resumenCaja()).toBeNull();
    expect(component.puedeAbrirCaja()).toBe(true);
    expect(component.cajas()).toContainEqual(cajaFinalizada);
  });

  it('debe mostrar el botón Cerrar caja', () => {
    fixture.detectChanges();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '.page-actions .button-close-cash',
      );

    expect(boton).toBeTruthy();
    expect(boton.disabled).toBe(false);
  });

  it('debe ocultar el botón de cierre sin caja abierta', () => {
    cajaServiceMock.getCajaAbierta.mockReturnValue(
      throwError(() => crearError(404)),
    );

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        '.page-actions .button-close-cash',
      ),
    ).toBeNull();
  });

  it('debe abrir el modal al presionar Cerrar caja', async () => {
    fixture.detectChanges();
    await fixture.whenStable();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '.page-actions .button-close-cash',
      );

    expect(boton).toBeTruthy();
    expect(boton.disabled).toBe(false);

    boton.click();

    expect(component.mostrarCierre()).toBe(true);

    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        'app-caja-cierre',
      ),
    ).toBeTruthy();
  });

  it('debe eliminar el modal al cancelar', () => {
    fixture.detectChanges();

    component.abrirFormularioCierre();

    fixture.detectChanges();

    component.cerrarFormularioCierre();

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        'app-caja-cierre',
      ),
    ).toBeNull();
  });

  it('debe desbloquear el desplazamiento al destruirse', () => {
    component.abrirFormularioCierre();

    fixture.destroy();

    expect(scrollStrategyMock.disable)
      .toHaveBeenCalledTimes(1);
  });
});
});
