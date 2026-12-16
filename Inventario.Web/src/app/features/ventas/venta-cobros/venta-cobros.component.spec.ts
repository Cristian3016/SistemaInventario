import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';

import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import {
  VentaCobrosComponent,
} from './venta-cobros.component';

import {
  AuthService,
} from '../../../core/services/auth.service';

import {
  PagoVentaService,
} from '../../../core/services/pago-venta.service';

import {
  MetodoPagoService,
} from '../../../core/services/metodo-pago.service';

import {
  PagosVentaResponse,
  RegistrarPagoVentaResponse,
} from '../../../models/pago-venta.model';

import {
  MetodoPago,
} from '../../../models/metodo-pago.model';

describe('VentaCobrosComponent', () => {
  let fixture: ComponentFixture<VentaCobrosComponent>;
  let component: VentaCobrosComponent;

  const permisos = signal<string[]>([]);

  const resumenMock: PagosVentaResponse = {
    ventaId: 1,
    estadoVenta: 'Confirmada',
    totalVenta: 50000,
    totalPagado: 20000,
    saldoPendiente: 30000,
    estadoPago: 'Pago parcial',
    cantidadPagos: 1,
    pagos: [
      {
        id: 1,
        cajaId: 1,
        metodoPagoId: 1,
        metodoPago: 'Efectivo',
        esEfectivo: true,
        monto: 20000,
        referenciaOperacion: null,
        fechaPago: '2026-12-10T14:00:00Z',
      },
    ],
  };

  const metodosMock: MetodoPago[] = [
    {
      id: 1,
      nombre: 'Efectivo',
      descripcion: null,
      esEfectivo: true,
      activo: true,
      fechaCreacion: '2026-12-01T12:00:00Z',
    },
    {
      id: 2,
      nombre: 'Transferencia',
      descripcion: null,
      esEfectivo: false,
      activo: true,
      fechaCreacion: '2026-12-01T12:00:00Z',
    },
    {
      id: 3,
      nombre: 'Método inactivo',
      descripcion: null,
      esEfectivo: false,
      activo: false,
      fechaCreacion: '2026-12-01T12:00:00Z',
    },
  ];

  const respuestaCobro: RegistrarPagoVentaResponse = {
    id: 2,
    mensaje: 'Pago registrado correctamente.',
    ventaId: 1,
    cajaId: 1,
    metodoPagoId: 2,
    metodoPago: 'Transferencia',
    esEfectivo: false,
    monto: 10000,
    referenciaOperacion: null,
    fechaPago: '2026-12-10T15:00:00Z',
    totalVenta: 50000,
    totalPagado: 30000,
    saldoPendiente: 20000,
    estadoPago: 'Pago parcial',
  };

  const authServiceMock = {
    hasPermission: vi.fn(
      (codigo: string) => permisos().includes(codigo),
    ),
  };

  const pagoVentaServiceMock = {
    getPagosVenta: vi.fn(),
    registrarPago: vi.fn(),
  };

  const metodoPagoServiceMock = {
    getMetodosPago: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    permisos.set([
      'VENTAS_VER',
      'COBROS_REGISTRAR',
    ]);

    pagoVentaServiceMock.getPagosVenta.mockReturnValue(
      of(resumenMock),
    );

    pagoVentaServiceMock.registrarPago.mockReturnValue(
      of(respuestaCobro),
    );

    metodoPagoServiceMock.getMetodosPago.mockReturnValue(
      of(metodosMock),
    );

    await TestBed.configureTestingModule({
      imports: [VentaCobrosComponent],
      providers: [
        {
          provide: AuthService,
          useValue: authServiceMock,
        },
        {
          provide: PagoVentaService,
          useValue: pagoVentaServiceMock,
        },
        {
          provide: MetodoPagoService,
          useValue: metodoPagoServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(
      VentaCobrosComponent,
    );

    component = fixture.componentInstance;

    fixture.componentRef.setInput('ventaId', 1);
  });

  function prepararCobro(): void {
    fixture.detectChanges();

    component.abrirFormulario();
    component.seleccionarMetodoPago(2);
    component.actualizarMonto(10000);
  }

  describe('Inicialización y consulta', () => {
    it('debe crear el componente', () => {
      expect(component).toBeTruthy();
    });

    it('debe recibir el ID de la venta', () => {
      expect(component.ventaId()).toBe(1);
    });

    it('debe consultar los cobros al inicializar', () => {
      fixture.detectChanges();

      expect(
        pagoVentaServiceMock.getPagosVenta,
      ).toHaveBeenCalledWith(1);
    });

    it('debe almacenar el resumen de cobros', () => {
      fixture.detectChanges();

      expect(component.resumen()).toEqual(resumenMock);
    });

    it('debe obtener el historial de pagos', () => {
      fixture.detectChanges();

      expect(component.pagos()).toEqual(
        resumenMock.pagos,
      );
    });

    it('debe obtener el total de la venta', () => {
      fixture.detectChanges();

      expect(component.totalVenta()).toBe(50000);
    });

    it('debe obtener el total pagado', () => {
      fixture.detectChanges();

      expect(component.totalPagado()).toBe(20000);
    });

    it('debe obtener el saldo pendiente', () => {
      fixture.detectChanges();

      expect(component.saldoPendiente()).toBe(30000);
    });

    it('debe obtener el estado de pago', () => {
      fixture.detectChanges();

      expect(component.estadoPago()).toBe('Pago parcial');
    });

    it('debe obtener la cantidad de pagos', () => {
      fixture.detectChanges();

      expect(component.cantidadPagos()).toBe(1);
    });

    it('debe calcular el porcentaje cobrado', () => {
      fixture.detectChanges();

      expect(component.porcentajeCobrado()).toBe(40);
    });

    it('debe devolver cero si no hay total', () => {
      component.resumen.set({
        ...resumenMock,
        totalVenta: 0,
      });

      expect(component.porcentajeCobrado()).toBe(0);
    });

    it('debe limitar el porcentaje a 100', () => {
      component.resumen.set({
        ...resumenMock,
        totalPagado: 60000,
      });

      expect(component.porcentajeCobrado()).toBe(100);
    });

    it('debe finalizar el estado de carga', () => {
      fixture.detectChanges();

      expect(component.isLoading()).toBe(false);
      expect(component.errorCarga()).toBe(false);
    });

    it('no debe consultar sin permiso de ventas', () => {
      permisos.set([]);

      fixture.detectChanges();

      expect(
        pagoVentaServiceMock.getPagosVenta,
      ).not.toHaveBeenCalled();
    });

    it('debe consultar sin permiso de registro de cobros', () => {
      permisos.set(['VENTAS_VER']);

      fixture.detectChanges();

      expect(
        pagoVentaServiceMock.getPagosVenta,
      ).toHaveBeenCalledWith(1);
    });

    it.each([0, -1, 1.5, NaN, Infinity])(
      'debe rechazar un ID inválido: %s',
      id => {
        fixture.componentRef.setInput('ventaId', id);

        fixture.detectChanges();

        expect(component.errorCarga()).toBe(true);
        expect(component.errorMessage()).toBe(
          'El ID de la venta no es válido.',
        );

        expect(
          pagoVentaServiceMock.getPagosVenta,
        ).not.toHaveBeenCalled();
      },
    );

    it('debe bloquear consultas simultáneas', () => {
      const solicitud =
        new Subject<PagosVentaResponse>();

      pagoVentaServiceMock.getPagosVenta.mockReturnValue(
        solicitud.asObservable(),
      );

      fixture.detectChanges();
      component.cargarCobros();

      expect(component.isLoading()).toBe(true);

      expect(
        pagoVentaServiceMock.getPagosVenta,
      ).toHaveBeenCalledTimes(1);

      solicitud.next(resumenMock);
      solicitud.complete();

      expect(component.isLoading()).toBe(false);
    });

    it('debe actualizar los cobros manualmente', () => {
      fixture.detectChanges();

      component.cargarCobros();

      expect(
        pagoVentaServiceMock.getPagosVenta,
      ).toHaveBeenCalledTimes(2);
    });

    it('no debe actualizar con el formulario abierto', () => {
      fixture.detectChanges();

      component.abrirFormulario();
      component.cargarCobros();

      expect(
        pagoVentaServiceMock.getPagosVenta,
      ).toHaveBeenCalledTimes(1);
    });
  });

  describe('Formulario y métodos de pago', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('debe iniciar con el formulario cerrado', () => {
      expect(component.mostrarFormulario()).toBe(false);
    });

    it('debe permitir abrir el formulario', () => {
      expect(component.puedeAbrirFormulario()).toBe(true);
    });

    it('debe abrir el formulario de cobro', () => {
      component.abrirFormulario();

      expect(component.mostrarFormulario()).toBe(true);
    });

    it('debe notificar la apertura del formulario', () => {
      const emitSpy = vi.spyOn(
        component.formularioAbierto,
        'emit',
      );

      component.abrirFormulario();

      expect(emitSpy).toHaveBeenCalledWith(true);
    });

    it('debe establecer el saldo pendiente como monto inicial', () => {
      component.abrirFormulario();

      expect(component.monto()).toBe(30000);
    });

    it('debe consultar solamente los métodos activos', () => {
      component.abrirFormulario();

      expect(
        metodoPagoServiceMock.getMetodosPago,
      ).toHaveBeenCalledWith(true);
    });

    it('debe excluir los métodos inactivos', () => {
      component.abrirFormulario();

      expect(component.metodosPago()).toEqual([
        metodosMock[0],
        metodosMock[1],
      ]);
    });

    it('no debe permitir abrir sin permiso de cobros', () => {
      permisos.set(['VENTAS_VER']);

      component.abrirFormulario();

      expect(component.mostrarFormulario()).toBe(false);
    });

    it.each(['Borrador', 'Anulada'] as const)(
      'no debe permitir cobrar una venta %s',
      estadoVenta => {
        component.resumen.set({
          ...resumenMock,
          estadoVenta,
        });

        component.abrirFormulario();

        expect(component.mostrarFormulario()).toBe(false);
      },
    );

    it('no debe permitir cobrar una venta pagada', () => {
      component.resumen.set({
        ...resumenMock,
        totalPagado: 50000,
        saldoPendiente: 0,
        estadoPago: 'Pagada',
      });

      component.abrirFormulario();

      expect(component.mostrarFormulario()).toBe(false);
    });

    it('no debe permitir abrir durante la carga', () => {
      component.isLoading.set(true);

      component.abrirFormulario();

      expect(component.mostrarFormulario()).toBe(false);
    });

    it('no debe permitir abrir durante el guardado', () => {
      component.isSaving.set(true);

      component.abrirFormulario();

      expect(component.mostrarFormulario()).toBe(false);
    });

    it('debe seleccionar un método válido', () => {
      component.abrirFormulario();
      component.seleccionarMetodoPago(2);

      expect(component.metodoSeleccionado()).toEqual(
        metodosMock[1],
      );
    });

    it('debe rechazar un método inexistente', () => {
      component.abrirFormulario();
      component.seleccionarMetodoPago(999);

      expect(component.metodoPagoId()).toBeNull();
    });

    it('debe rechazar un método inactivo', () => {
      component.abrirFormulario();
      component.seleccionarMetodoPago(3);

      expect(component.metodoPagoId()).toBeNull();
    });

    it('debe actualizar el importe del cobro', () => {
      component.abrirFormulario();
      component.actualizarMonto(12500);

      expect(component.monto()).toBe(12500);
    });

    it('debe actualizar la referencia', () => {
      component.abrirFormulario();
      component.actualizarReferencia('TRANSFERENCIA-001');

      expect(component.referenciaOperacion()).toBe(
        'TRANSFERENCIA-001',
      );
    });

    it('debe utilizar el saldo pendiente completo', () => {
      component.abrirFormulario();
      component.actualizarMonto(1000);
      component.utilizarSaldoPendiente();

      expect(component.monto()).toBe(30000);
    });

    it('debe calcular el saldo posterior', () => {
      component.abrirFormulario();
      component.actualizarMonto(10000);

      expect(component.saldoPosterior()).toBe(20000);
    });

    it('debe calcular saldo cero para un cobro total', () => {
      component.abrirFormulario();

      expect(component.saldoPosterior()).toBe(0);
    });

    it('debe cerrar el formulario', () => {
      component.abrirFormulario();
      component.cerrarFormulario();

      expect(component.mostrarFormulario()).toBe(false);
    });

    it('debe limpiar los campos al cerrar', () => {
      component.abrirFormulario();
      component.seleccionarMetodoPago(1);
      component.actualizarReferencia('REF-001');
      component.cerrarFormulario();

      expect(component.metodoPagoId()).toBeNull();
      expect(component.monto()).toBeNull();
      expect(component.referenciaOperacion()).toBe('');
    });

    it('debe notificar el cierre del formulario', () => {
      const emitSpy = vi.spyOn(
        component.formularioAbierto,
        'emit',
      );

      component.abrirFormulario();
      component.cerrarFormulario();

      expect(emitSpy).toHaveBeenLastCalledWith(false);
    });

    it('no debe cerrar mientras se registra el cobro', () => {
      component.abrirFormulario();
      component.isSaving.set(true);
      component.cerrarFormulario();

      expect(component.mostrarFormulario()).toBe(true);
    });

    it('debe manejar errores al cargar métodos', () => {
      metodoPagoServiceMock.getMetodosPago.mockReturnValue(
        throwError(() =>
          new HttpErrorResponse({ status: 500 }),
        ),
      );

      component.abrirFormulario();

      expect(component.errorMetodos()).toBe(
        'Ocurrió un error interno en el servidor.',
      );

      expect(component.isLoadingMetodos()).toBe(false);
    });

    it('debe permitir reintentar la carga de métodos', () => {
      metodoPagoServiceMock.getMetodosPago.mockReturnValueOnce(
        throwError(() =>
          new HttpErrorResponse({ status: 500 }),
        ),
      );

      component.abrirFormulario();
      component.cargarMetodosPago();

      expect(component.errorMetodos()).toBe('');
      expect(component.metodosPago().length).toBe(2);
    });
  });

  describe('Validación de cobros', () => {
    beforeEach(() => {
      prepararCobro();
    });

    it('debe reconocer un formulario válido', () => {
      expect(component.formularioValido()).toBe(true);
      expect(component.puedeGuardarCobro()).toBe(true);
    });

    it('debe rechazar un formulario sin método de pago', () => {
      component.seleccionarMetodoPago(null);

      expect(component.formularioValido()).toBe(false);
    });

    it.each([
      null,
      0,
      -100,
      NaN,
      Infinity,
      100.123,
      30000.01,
      1e16,
    ])(
      'debe rechazar un monto inválido: %s',
      monto => {
        component.actualizarMonto(monto);

        expect(component.formularioValido()).toBe(false);

        component.registrarCobro();

        expect(
          pagoVentaServiceMock.registrarPago,
        ).not.toHaveBeenCalled();
      },
    );

    it.each([0.01, 100.25, 15000, 30000])(
      'debe aceptar un monto válido: %s',
      monto => {
        component.actualizarMonto(monto);

        expect(component.formularioValido()).toBe(true);
      },
    );

    it('debe aceptar una referencia vacía', () => {
      component.actualizarReferencia('');

      expect(component.formularioValido()).toBe(true);
    });

    it('debe aceptar 150 caracteres de referencia', () => {
      component.actualizarReferencia('A'.repeat(150));

      expect(component.formularioValido()).toBe(true);
    });

    it('debe rechazar más de 150 caracteres de referencia', () => {
      component.actualizarReferencia('A'.repeat(151));

      expect(component.formularioValido()).toBe(false);
    });

    it('debe rechazar un cobro sin permiso', () => {
      permisos.set(['VENTAS_VER']);

      component.registrarCobro();

      expect(
        pagoVentaServiceMock.registrarPago,
      ).not.toHaveBeenCalled();
    });

    it('debe deshabilitar el guardado mientras se carga', () => {
      component.isLoadingMetodos.set(true);

      expect(component.puedeGuardarCobro()).toBe(false);
    });

    it('debe deshabilitar el guardado ante un error de métodos', () => {
      component.errorMetodos.set('Error de carga');

      expect(component.puedeGuardarCobro()).toBe(false);
    });
  });

  describe('Registro de cobros', () => {
    beforeEach(() => {
      prepararCobro();
    });

    it('debe enviar los datos correctos al servicio', () => {
      component.registrarCobro();

      expect(
        pagoVentaServiceMock.registrarPago,
      ).toHaveBeenCalledWith(1, {
        metodoPagoId: 2,
        monto: 10000,
        referenciaOperacion: null,
      });
    });

    it('debe eliminar espacios de la referencia', () => {
      component.actualizarReferencia('  REF-001  ');
      component.registrarCobro();

      expect(
        pagoVentaServiceMock.registrarPago,
      ).toHaveBeenCalledWith(1, {
        metodoPagoId: 2,
        monto: 10000,
        referenciaOperacion: 'REF-001',
      });
    });

    it('debe agregar el cobro al historial', () => {
      component.registrarCobro();

      expect(component.pagos().length).toBe(2);
      expect(component.pagos()[0].id).toBe(2);
    });

    it('debe actualizar el importe pagado', () => {
      component.registrarCobro();

      expect(component.totalPagado()).toBe(30000);
    });

    it('debe actualizar el saldo pendiente', () => {
      component.registrarCobro();

      expect(component.saldoPendiente()).toBe(20000);
    });

    it('debe actualizar la cantidad de pagos', () => {
      component.registrarCobro();

      expect(component.cantidadPagos()).toBe(2);
    });

    it('debe actualizar el porcentaje cobrado', () => {
      component.registrarCobro();

      expect(component.porcentajeCobrado()).toBe(60);
    });

    it('debe conservar el estado Pago parcial', () => {
      component.registrarCobro();

      expect(component.estadoPago()).toBe('Pago parcial');
    });

    it('debe cerrar el formulario después de registrar', () => {
      component.registrarCobro();

      expect(component.mostrarFormulario()).toBe(false);
    });

    it('debe mostrar el mensaje de éxito', () => {
      component.registrarCobro();

      expect(component.successMessage()).toBe(
        respuestaCobro.mensaje,
      );
    });

    it('debe emitir el evento cobroRegistrado', () => {
      const emitSpy = vi.spyOn(
        component.cobroRegistrado,
        'emit',
      );

      component.registrarCobro();

      expect(emitSpy).toHaveBeenCalledWith(
        respuestaCobro.mensaje,
      );
    });

    it('debe notificar el inicio y fin del guardado', () => {
      const emitSpy = vi.spyOn(
        component.guardadoEnCurso,
        'emit',
      );

      component.registrarCobro();

      expect(emitSpy).toHaveBeenCalledWith(true);
      expect(emitSpy).toHaveBeenLastCalledWith(false);
    });

    it('debe finalizar el guardado', () => {
      component.registrarCobro();

      expect(component.isSaving()).toBe(false);
    });

    it('debe permitir un cobro total', () => {
      pagoVentaServiceMock.registrarPago.mockReturnValue(
        of({
          ...respuestaCobro,
          monto: 30000,
          totalPagado: 50000,
          saldoPendiente: 0,
          estadoPago: 'Pagada',
        }),
      );

      component.utilizarSaldoPendiente();
      component.registrarCobro();

      expect(component.estadoPago()).toBe('Pagada');
      expect(component.saldoPendiente()).toBe(0);
      expect(component.porcentajeCobrado()).toBe(100);
    });

    it('no debe permitir nuevos cobros después del pago total', () => {
      pagoVentaServiceMock.registrarPago.mockReturnValue(
        of({
          ...respuestaCobro,
          monto: 30000,
          totalPagado: 50000,
          saldoPendiente: 0,
          estadoPago: 'Pagada',
        }),
      );

      component.utilizarSaldoPendiente();
      component.registrarCobro();
      component.abrirFormulario();

      expect(component.mostrarFormulario()).toBe(false);
    });

    it('debe bloquear registros duplicados', () => {
      const solicitud =
        new Subject<RegistrarPagoVentaResponse>();

      pagoVentaServiceMock.registrarPago.mockReturnValue(
        solicitud.asObservable(),
      );

      component.registrarCobro();
      component.registrarCobro();

      expect(component.isSaving()).toBe(true);

      expect(
        pagoVentaServiceMock.registrarPago,
      ).toHaveBeenCalledTimes(1);

      solicitud.next(respuestaCobro);
      solicitud.complete();

      expect(component.isSaving()).toBe(false);
    });

    it('debe bloquear cambios durante el guardado', () => {
      const solicitud =
        new Subject<RegistrarPagoVentaResponse>();

      pagoVentaServiceMock.registrarPago.mockReturnValue(
        solicitud.asObservable(),
      );

      component.registrarCobro();

      component.actualizarMonto(20000);
      component.seleccionarMetodoPago(1);
      component.actualizarReferencia('CAMBIO');

      expect(component.monto()).toBe(10000);
      expect(component.metodoPagoId()).toBe(2);
      expect(component.referenciaOperacion()).toBe('');

      solicitud.next(respuestaCobro);
      solicitud.complete();
    });

    it('debe conservar los campos si falla el cobro', () => {
      pagoVentaServiceMock.registrarPago.mockReturnValue(
        throwError(() =>
          new HttpErrorResponse({ status: 500 }),
        ),
      );

      component.registrarCobro();

      expect(component.mostrarFormulario()).toBe(true);
      expect(component.monto()).toBe(10000);
      expect(component.metodoPagoId()).toBe(2);
      expect(component.saldoPendiente()).toBe(30000);
    });

    it('debe mostrar el error de caja cerrada', () => {
      const mensaje = 'No existe una caja abierta.';

      pagoVentaServiceMock.registrarPago.mockReturnValue(
        throwError(() =>
          new HttpErrorResponse({
            status: 409,
            error: mensaje,
          }),
        ),
      );

      component.registrarCobro();

      expect(component.errorFormulario()).toBe(mensaje);
      expect(component.isSaving()).toBe(false);
    });

    it('no debe emitir el evento si falla el cobro', () => {
      const emitSpy = vi.spyOn(
        component.cobroRegistrado,
        'emit',
      );

      pagoVentaServiceMock.registrarPago.mockReturnValue(
        throwError(() =>
          new HttpErrorResponse({ status: 500 }),
        ),
      );

      component.registrarCobro();

      expect(emitSpy).not.toHaveBeenCalled();
    });

    it.each([
      [0, 'No se pudo establecer conexión con el servidor.'],
      [401, 'Tu sesión ha expirado.'],
      [403, 'No tenés permisos para realizar esta operación.'],
      [404, 'No se encontró la información solicitada.'],
      [429, 'Demasiadas solicitudes. Intentá nuevamente más tarde.'],
      [500, 'Ocurrió un error interno en el servidor.'],
      [503, 'No se pudo registrar el cobro.'],
    ] as const)(
      'debe manejar el error HTTP %s',
      (status, mensaje) => {
        pagoVentaServiceMock.registrarPago.mockReturnValue(
          throwError(() =>
            new HttpErrorResponse({ status }),
          ),
        );

        component.registrarCobro();

        expect(component.errorFormulario()).toBe(mensaje);
        expect(component.isSaving()).toBe(false);
      },
    );

    it.each([400, 409])(
      'debe mostrar el mensaje del servidor ante un error %s',
      status => {
        pagoVentaServiceMock.registrarPago.mockReturnValue(
          throwError(() =>
            new HttpErrorResponse({
              status,
              error: {
                mensaje: 'El cobro no puede realizarse.',
              },
            }),
          ),
        );

        component.registrarCobro();

        expect(component.errorFormulario()).toBe(
          'El cobro no puede realizarse.',
        );
      },
    );
  });

  describe('Errores de consulta', () => {
    it.each([
      [0, 'No se pudo establecer conexión con el servidor.'],
      [401, 'Tu sesión ha expirado.'],
      [403, 'No tenés permisos para realizar esta operación.'],
      [404, 'No se encontró la información solicitada.'],
      [429, 'Demasiadas solicitudes. Intentá nuevamente más tarde.'],
      [500, 'Ocurrió un error interno en el servidor.'],
      [503, 'No se pudo cargar la información de cobros.'],
    ] as const)(
      'debe manejar el error HTTP %s al consultar',
      (status, mensaje) => {
        pagoVentaServiceMock.getPagosVenta.mockReturnValue(
          throwError(() =>
            new HttpErrorResponse({ status }),
          ),
        );

        fixture.detectChanges();

        expect(component.errorCarga()).toBe(true);
        expect(component.errorMessage()).toBe(mensaje);
        expect(component.resumen()).toBeNull();
        expect(component.isLoading()).toBe(false);
      },
    );

    it('debe permitir reintentar la consulta', () => {
      pagoVentaServiceMock.getPagosVenta.mockReturnValueOnce(
        throwError(() =>
          new HttpErrorResponse({ status: 500 }),
        ),
      );

      fixture.detectChanges();

      component.cargarCobros();

      expect(component.errorCarga()).toBe(false);
      expect(component.resumen()).toEqual(resumenMock);
    });
  });

  describe('Interfaz gráfica', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('debe mostrar el resumen de pagos', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.payment-summary',
        ),
      ).toBeTruthy();
    });

    it('debe mostrar el historial de cobros', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.payments-table',
        ),
      ).toBeTruthy();
    });

    it('debe mostrar el botón Registrar cobro', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.btn-registrar-cobro',
        ),
      ).toBeTruthy();
    });

    it('debe ocultar Registrar cobro sin permiso', () => {
      permisos.set(['VENTAS_VER']);

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector(
          '.btn-registrar-cobro',
        ),
      ).toBeNull();
    });

    it('debe abrir el formulario desde la interfaz', () => {
      const boton = fixture.nativeElement.querySelector(
        '.btn-registrar-cobro',
      ) as HTMLButtonElement;

      boton.click();

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector(
          '.payment-form-panel',
        ),
      ).toBeTruthy();

      expect(boton.disabled).toBe(true);
    });

    it('debe mostrar los campos del formulario', () => {
      component.abrirFormulario();

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector(
          '#metodoPagoVenta',
        ),
      ).toBeTruthy();

      expect(
        fixture.nativeElement.querySelector(
          '#montoCobroVenta',
        ),
      ).toBeTruthy();

      expect(
        fixture.nativeElement.querySelector(
          '#referenciaCobroVenta',
        ),
      ).toBeTruthy();
    });

    it('debe deshabilitar Confirmar cobro sin método', () => {
      component.abrirFormulario();

      fixture.detectChanges();

      const boton = fixture.nativeElement.querySelector(
        '.btn-guardar-cobro',
      ) as HTMLButtonElement;

      expect(boton.disabled).toBe(true);
    });

    it('debe habilitar Confirmar cobro con datos válidos', () => {
      component.abrirFormulario();
      component.seleccionarMetodoPago(2);
      component.actualizarMonto(10000);

      fixture.detectChanges();

      const boton = fixture.nativeElement.querySelector(
        '.btn-guardar-cobro',
      ) as HTMLButtonElement;

      expect(boton.disabled).toBe(false);
    });

    it('debe registrar el cobro desde el formulario', () => {
      component.abrirFormulario();
      component.seleccionarMetodoPago(2);
      component.actualizarMonto(10000);

      fixture.detectChanges();

      const formulario = fixture.nativeElement.querySelector(
        '.payment-form',
      ) as HTMLFormElement;

      formulario.dispatchEvent(
        new Event('submit', {
          bubbles: true,
          cancelable: true,
        }),
      );

      fixture.detectChanges();

      expect(component.totalPagado()).toBe(30000);
      expect(component.mostrarFormulario()).toBe(false);
    });

    it('debe cerrar el formulario mediante Cancelar', () => {
      component.abrirFormulario();

      fixture.detectChanges();

      const boton = fixture.nativeElement.querySelector(
        '.btn-cancelar-cobro',
      ) as HTMLButtonElement;

      boton.click();

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector(
          '.payment-form-panel',
        ),
      ).toBeNull();
    });

    it('debe mostrar el estado vacío sin pagos', () => {
      component.resumen.set({
        ...resumenMock,
        totalPagado: 0,
        saldoPendiente: 50000,
        estadoPago: 'Pendiente',
        cantidadPagos: 0,
        pagos: [],
      });

      fixture.detectChanges();

      expect(
        fixture.nativeElement.textContent,
      ).toContain('No hay cobros registrados');
    });

    it('debe mostrar el mensaje de venta pagada', () => {
      component.resumen.set({
        ...resumenMock,
        totalPagado: 50000,
        saldoPendiente: 0,
        estadoPago: 'Pagada',
      });

      fixture.detectChanges();

      expect(
        fixture.nativeElement.textContent,
      ).toContain('Venta completamente pagada');

      expect(
        fixture.nativeElement.querySelector(
          '.btn-registrar-cobro',
        ),
      ).toBeNull();
    });
  });

  describe('Formato de datos', () => {
    it('debe formatear importes en pesos argentinos', () => {
      expect(
        component.formatearMoneda(1234.5),
      ).toContain('1.234,50');
    });

    it('debe formatear la fecha en horario argentino', () => {
      expect(
        component.formatearFecha(
          '2026-12-10T15:30:00Z',
        ),
      ).toContain('12:30');
    });

    it('debe interpretar fechas UTC sin indicador de zona', () => {
      expect(
        component.formatearFecha(
          '2026-12-10T15:30:00',
        ),
      ).toContain('12:30');
    });

    it.each(['', 'fecha inválida'])(
      'debe manejar una fecha inválida: %s',
      fecha => {
        expect(
          component.formatearFecha(fecha),
        ).toBe('Sin información');
      },
    );
  });
});
