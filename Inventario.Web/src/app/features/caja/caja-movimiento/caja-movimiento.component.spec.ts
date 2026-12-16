import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';

import { HttpErrorResponse } from '@angular/common/http';
import { Subject, of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { CajaMovimientoComponent } from './caja-movimiento.component';

import {
  MovimientoCajaService,
} from '../../../core/services/movimiento-caja.service';

import { AuthService } from '../../../core/services/auth.service';
import { Permisos } from '../../../core/constants/permisos.constants';

import {
  TipoMovimientoCaja,
  RegistrarMovimientoCajaResponse,
} from '../../../models/movimiento-caja.model';

describe('CajaMovimientoComponent', () => {
  let component: CajaMovimientoComponent;
  let fixture: ComponentFixture<CajaMovimientoComponent>;

  const movimientoServiceMock = {
    registrarMovimiento: vi.fn(),
  };

  const authServiceMock = {
    hasPermission: vi.fn(),
  };

  const respuestaIngreso: RegistrarMovimientoCajaResponse = {
    mensaje: 'Movimiento registrado correctamente.',
    id: 1,
    cajaId: 3,
    tipo: TipoMovimientoCaja.Ingreso,
    tipoMovimiento: 'Ingreso',
    monto: 5000,
    concepto: 'Refuerzo de caja',
    observacion: null,
    fechaMovimiento: '2026-12-12T15:00:00Z',
    efectivoAnterior: 60000,
    efectivoDisponible: 65000,
  };

  const respuestaEgreso: RegistrarMovimientoCajaResponse = {
    ...respuestaIngreso,
    tipo: TipoMovimientoCaja.Egreso,
    tipoMovimiento: 'Egreso',
    concepto: 'Gastos operativos',
    efectivoDisponible: 55000,
  };

  const completarFormulario = (): void => {
    component.actualizarMonto(5000);
    component.actualizarConcepto('Refuerzo de caja');
  };

  const seleccionarEgreso = (): void => {
    fixture.componentRef.setInput(
      'tipo',
      TipoMovimientoCaja.Egreso,
    );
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

    authServiceMock.hasPermission.mockReturnValue(true);

    movimientoServiceMock.registrarMovimiento
      .mockReturnValue(of(respuestaIngreso));

    await TestBed.configureTestingModule({
      imports: [CajaMovimientoComponent],
      providers: [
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
      CajaMovimientoComponent,
    );

    component = fixture.componentInstance;

    fixture.componentRef.setInput('cajaId', 3);

    fixture.componentRef.setInput(
      'tipo',
      TipoMovimientoCaja.Ingreso,
    );

    fixture.componentRef.setInput(
      'efectivoDisponible',
      60000,
    );
  });

  describe('Inicialización', () => {
    it('debe crear el componente', () => {
      expect(component).toBeTruthy();
    });

    it('debe recibir el ID de caja', () => {
      expect(component.cajaId()).toBe(3);
    });

    it('debe recibir el efectivo disponible', () => {
      expect(component.efectivoDisponible()).toBe(60000);
    });

    it('debe inicializar el monto en null', () => {
      expect(component.monto()).toBeNull();
    });

    it('debe inicializar el concepto vacío', () => {
      expect(component.concepto()).toBe('');
    });

    it('debe inicializar la observación vacía', () => {
      expect(component.observacion()).toBe('');
    });

    it('debe inicializar los estados en false', () => {
      expect(component.isSaving()).toBe(false);
      expect(component.intentoEnvio()).toBe(false);
    });

    it('debe inicializar el mensaje de error vacío', () => {
      expect(component.errorMessage()).toBe('');
    });

    it('debe inicializar el formulario como inválido', () => {
      expect(component.formularioValido()).toBe(false);
    });

    it('no debe realizar solicitudes al inicializar', () => {
      fixture.detectChanges();

      expect(movimientoServiceMock.registrarMovimiento)
        .not.toHaveBeenCalled();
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

    it('no debe guardar sin permiso', () => {
      authServiceMock.hasPermission.mockReturnValue(false);

      completarFormulario();
      component.guardar();

      expect(movimientoServiceMock.registrarMovimiento)
        .not.toHaveBeenCalled();
    });

    it('no debe habilitar el guardado sin permiso', () => {
      authServiceMock.hasPermission.mockReturnValue(false);

      completarFormulario();

      expect(component.puedeGuardar()).toBe(false);
    });
  });

  describe('Tipo de movimiento', () => {
    it('debe identificar un ingreso', () => {
      expect(component.esIngreso()).toBe(true);
      expect(component.esEgreso()).toBe(false);
    });

    it('debe identificar un egreso', () => {
      seleccionarEgreso();

      expect(component.esIngreso()).toBe(false);
      expect(component.esEgreso()).toBe(true);
    });

    it('debe mostrar el título de ingreso', () => {
      expect(component.titulo()).toBe('Registrar ingreso');
    });

    it('debe mostrar el título de egreso', () => {
      seleccionarEgreso();

      expect(component.titulo()).toBe('Registrar egreso');
    });

    it('debe rechazar un tipo inválido', () => {
      fixture.componentRef.setInput('tipo', 99);

      expect(component.errorTipo())
        .toBe('El tipo de movimiento no es válido.');
    });

    it('no debe registrar un tipo inválido', () => {
      fixture.componentRef.setInput('tipo', 99);

      completarFormulario();
      component.guardar();

      expect(movimientoServiceMock.registrarMovimiento)
        .not.toHaveBeenCalled();
    });
  });

  describe('Validación de caja', () => {
    it.each([
      0,
      -1,
      1.5,
      NaN,
      Infinity,
      Number.MAX_SAFE_INTEGER + 1,
    ])('debe rechazar el ID inválido %s', id => {
      fixture.componentRef.setInput('cajaId', id);

      expect(component.errorCaja())
        .toBe('El ID de la caja no es válido.');
    });

    it('no debe guardar con un ID inválido', () => {
      fixture.componentRef.setInput('cajaId', 0);

      completarFormulario();
      component.guardar();

      expect(movimientoServiceMock.registrarMovimiento)
        .not.toHaveBeenCalled();
    });

    it.each([
      -1,
      NaN,
      Infinity,
      10000000000000000,
    ])('debe rechazar el efectivo inválido %s', efectivo => {
      fixture.componentRef.setInput(
        'efectivoDisponible',
        efectivo,
      );

      expect(component.errorEfectivo())
        .toBe('El efectivo disponible no es válido.');
    });

    it('debe aceptar una caja sin efectivo', () => {
      fixture.componentRef.setInput('efectivoDisponible', 0);

      expect(component.errorEfectivo()).toBe('');
    });
  });

  describe('Validación del monto', () => {
    it('debe rechazar un monto nulo', () => {
      expect(component.errorMonto())
        .toBe('Ingresá el importe del movimiento.');
    });

    it.each([
      0,
      -1,
      -5000,
    ])('debe rechazar el importe %s', monto => {
      component.actualizarMonto(monto);

      expect(component.errorMonto())
        .toBe('El importe debe ser mayor que cero.');
    });

    it.each([
      NaN,
      Infinity,
      -Infinity,
    ])('debe rechazar el valor no finito %s', monto => {
      component.actualizarMonto(monto);

      expect(component.errorMonto())
        .toBe('El importe no es válido.');
    });

    it.each([
      0.01,
      1,
      1500.5,
      1500.75,
      50000,
    ])('debe aceptar el importe %s', monto => {
      component.actualizarMonto(monto);

      expect(component.errorMonto()).toBe('');
    });

    it.each([
      0.001,
      100.123,
      1500.999,
    ])('debe rechazar más de dos decimales en %s', monto => {
      component.actualizarMonto(monto);

      expect(component.errorMonto())
        .toBe('El importe admite hasta dos decimales.');
    });

    it('debe rechazar importes fuera del límite seguro', () => {
      component.actualizarMonto(10000000000000000);

      expect(component.errorMonto())
        .toBe('El importe supera el límite permitido.');
    });

    it('debe aceptar ingresos superiores al saldo disponible', () => {
      component.actualizarMonto(100000);

      expect(component.errorMonto()).toBe('');
    });

    it('debe aceptar un egreso inferior al saldo', () => {
      seleccionarEgreso();
      component.actualizarMonto(5000);

      expect(component.errorMonto()).toBe('');
    });

    it('debe aceptar un egreso igual al saldo', () => {
      seleccionarEgreso();
      component.actualizarMonto(60000);

      expect(component.errorMonto()).toBe('');
    });

    it('debe rechazar un egreso superior al saldo', () => {
      seleccionarEgreso();
      component.actualizarMonto(60000.01);

      expect(component.errorMonto())
        .toBe('El importe supera el efectivo disponible.');
    });

    it('debe rechazar egresos cuando no hay efectivo', () => {
      seleccionarEgreso();

      fixture.componentRef.setInput('efectivoDisponible', 0);

      component.actualizarMonto(0.01);

      expect(component.errorMonto())
        .toBe('El importe supera el efectivo disponible.');
    });
  });

  describe('Validación del concepto', () => {
    it('debe rechazar un concepto vacío', () => {
      expect(component.errorConcepto())
        .toBe('Ingresá el concepto del movimiento.');
    });

    it('debe rechazar un concepto con espacios', () => {
      component.actualizarConcepto('   ');

      expect(component.errorConcepto())
        .toBe('Ingresá el concepto del movimiento.');
    });

    it('debe aceptar un concepto válido', () => {
      component.actualizarConcepto('Refuerzo de caja');

      expect(component.errorConcepto()).toBe('');
    });

    it('debe aceptar hasta 200 caracteres', () => {
      component.actualizarConcepto('a'.repeat(200));

      expect(component.errorConcepto()).toBe('');
    });

    it('debe rechazar más de 200 caracteres', () => {
      component.actualizarConcepto('a'.repeat(201));

      expect(component.errorConcepto())
        .toBe('El concepto no puede superar los 200 caracteres.');
    });
  });

  describe('Validación de observaciones', () => {
    it('debe aceptar una observación vacía', () => {
      expect(component.errorObservacion()).toBe('');
    });

    it('debe aceptar una observación válida', () => {
      component.actualizarObservacion('Turno mañana');

      expect(component.errorObservacion()).toBe('');
    });

    it('debe aceptar hasta 500 caracteres', () => {
      component.actualizarObservacion('a'.repeat(500));

      expect(component.errorObservacion()).toBe('');
    });

    it('debe rechazar más de 500 caracteres', () => {
      component.actualizarObservacion('a'.repeat(501));

      expect(component.errorObservacion())
        .toBe(
          'La observación no puede superar los 500 caracteres.',
        );
    });
  });

  describe('Cálculo del efectivo resultante', () => {
    it('debe conservar el saldo sin un importe ingresado', () => {
      expect(component.efectivoResultante()).toBe(60000);
    });

    it('debe sumar los ingresos al efectivo disponible', () => {
      component.actualizarMonto(5000);

      expect(component.efectivoResultante()).toBe(65000);
    });

    it('debe restar los egresos al efectivo disponible', () => {
      seleccionarEgreso();
      component.actualizarMonto(5000);

      expect(component.efectivoResultante()).toBe(55000);
    });

    it('debe permitir un saldo resultante de cero', () => {
      seleccionarEgreso();
      component.actualizarMonto(60000);

      expect(component.efectivoResultante()).toBe(0);
    });

    it('debe calcular correctamente los decimales', () => {
      fixture.componentRef.setInput(
        'efectivoDisponible',
        0.1,
      );

      component.actualizarMonto(0.2);

      expect(component.efectivoResultante()).toBe(0.3);
    });

    it('debe conservar el saldo ante un importe inválido', () => {
      component.actualizarMonto(-5000);

      expect(component.efectivoResultante()).toBe(60000);
    });

    it('debe conservar el saldo ante un egreso excesivo', () => {
      seleccionarEgreso();
      component.actualizarMonto(100000);

      expect(component.efectivoResultante()).toBe(60000);
    });

    it('debe devolver null ante un saldo inválido', () => {
      fixture.componentRef.setInput(
        'efectivoDisponible',
        NaN,
      );

      expect(component.efectivoResultante()).toBeNull();
    });
  });

  describe('Registro de movimientos', () => {
    it('debe considerar válido un formulario completo', () => {
      completarFormulario();

      expect(component.formularioValido()).toBe(true);
      expect(component.puedeGuardar()).toBe(true);
    });

    it('no debe registrar un formulario inválido', () => {
      component.guardar();

      expect(component.intentoEnvio()).toBe(true);

      expect(movimientoServiceMock.registrarMovimiento)
        .not.toHaveBeenCalled();
    });

    it('no debe registrar un formulario sin concepto', () => {
      component.actualizarMonto(5000);
      component.guardar();

      expect(movimientoServiceMock.registrarMovimiento)
        .not.toHaveBeenCalled();
    });

    it('no debe registrar un formulario con observaciones extensas', () => {
      completarFormulario();

      component.actualizarObservacion('a'.repeat(501));

      component.guardar();

      expect(movimientoServiceMock.registrarMovimiento)
        .not.toHaveBeenCalled();
    });

    it('debe registrar correctamente un ingreso', () => {
      completarFormulario();
      component.guardar();

      expect(movimientoServiceMock.registrarMovimiento)
        .toHaveBeenCalledWith(3, {
          tipo: TipoMovimientoCaja.Ingreso,
          monto: 5000,
          concepto: 'Refuerzo de caja',
          observacion: null,
        });
    });

    it('debe registrar correctamente un egreso', () => {
      seleccionarEgreso();

      movimientoServiceMock.registrarMovimiento
        .mockReturnValue(of(respuestaEgreso));

      component.actualizarMonto(5000);
      component.actualizarConcepto('Gastos operativos');

      component.guardar();

      expect(movimientoServiceMock.registrarMovimiento)
        .toHaveBeenCalledWith(3, {
          tipo: TipoMovimientoCaja.Egreso,
          monto: 5000,
          concepto: 'Gastos operativos',
          observacion: null,
        });
    });

    it('debe conservar los decimales del importe', () => {
      completarFormulario();
      component.actualizarMonto(1500.75);
      component.guardar();

      expect(movimientoServiceMock.registrarMovimiento)
        .toHaveBeenCalledWith(
          3,
          expect.objectContaining({
            monto: 1500.75,
          }),
        );
    });

    it('debe eliminar espacios del concepto', () => {
      completarFormulario();
      component.actualizarConcepto('  Refuerzo de caja  ');
      component.guardar();

      expect(movimientoServiceMock.registrarMovimiento)
        .toHaveBeenCalledWith(
          3,
          expect.objectContaining({
            concepto: 'Refuerzo de caja',
          }),
        );
    });

    it('debe eliminar espacios de la observación', () => {
      completarFormulario();
      component.actualizarObservacion('  Turno mañana  ');
      component.guardar();

      expect(movimientoServiceMock.registrarMovimiento)
        .toHaveBeenCalledWith(
          3,
          expect.objectContaining({
            observacion: 'Turno mañana',
          }),
        );
    });

    it('debe enviar observaciones vacías como null', () => {
      completarFormulario();
      component.actualizarObservacion('   ');
      component.guardar();

      expect(movimientoServiceMock.registrarMovimiento)
        .toHaveBeenCalledWith(
          3,
          expect.objectContaining({
            observacion: null,
          }),
        );
    });

    it('no debe permitir registrar un egreso excesivo', () => {
      seleccionarEgreso();
      completarFormulario();
      component.actualizarMonto(100000);
      component.guardar();

      expect(movimientoServiceMock.registrarMovimiento)
        .not.toHaveBeenCalled();
    });

    it('debe emitir la respuesta del ingreso registrado', () => {
      const emitir = vi.spyOn(
        component.movimientoRegistrado,
        'emit',
      );

      completarFormulario();
      component.guardar();

      expect(emitir)
        .toHaveBeenCalledWith(respuestaIngreso);
    });

    it('debe emitir la respuesta del egreso registrado', () => {
      seleccionarEgreso();

      movimientoServiceMock.registrarMovimiento
        .mockReturnValue(of(respuestaEgreso));

      const emitir = vi.spyOn(
        component.movimientoRegistrado,
        'emit',
      );

      completarFormulario();
      component.guardar();

      expect(emitir)
        .toHaveBeenCalledWith(respuestaEgreso);
    });

    it('debe finalizar el guardado exitoso', () => {
      completarFormulario();
      component.guardar();

      expect(component.isSaving()).toBe(false);
    });

    it('debe limpiar errores anteriores al guardar', () => {
      completarFormulario();

      component.errorMessage.set('Error anterior');

      component.guardar();

      expect(component.errorMessage()).toBe('');
    });
  });

  describe('Guardado en curso', () => {
    let respuesta: Subject<RegistrarMovimientoCajaResponse>;

    beforeEach(() => {
      respuesta =
        new Subject<RegistrarMovimientoCajaResponse>();

      movimientoServiceMock.registrarMovimiento
        .mockReturnValue(respuesta);

      completarFormulario();
      component.guardar();
    });

    afterEach(() => {
      respuesta.complete();
    });

    it('debe activar el estado de guardado', () => {
      expect(component.isSaving()).toBe(true);
    });

    it('debe impedir registros simultáneos', () => {
      component.guardar();

      expect(movimientoServiceMock.registrarMovimiento)
        .toHaveBeenCalledTimes(1);
    });

    it('debe impedir modificar el importe', () => {
      component.actualizarMonto(25000);

      expect(component.monto()).toBe(5000);
    });

    it('debe impedir modificar el concepto', () => {
      component.actualizarConcepto('Otro concepto');

      expect(component.concepto()).toBe('Refuerzo de caja');
    });

    it('debe impedir modificar la observación', () => {
      component.actualizarObservacion('Otra observación');

      expect(component.observacion()).toBe('');
    });

    it('debe impedir cancelar durante el guardado', () => {
      const emitir = vi.spyOn(component.cerrar, 'emit');

      component.cancelar();

      expect(emitir).not.toHaveBeenCalled();
    });

    it('debe deshabilitar el guardado', () => {
      expect(component.puedeGuardar()).toBe(false);
    });

    it('debe finalizar al completar la solicitud', () => {
      respuesta.next(respuestaIngreso);
      respuesta.complete();

      expect(component.isSaving()).toBe(false);
    });

    it('debe impedir cerrar mediante Escape durante el guardado', () => {
      const emitir = vi.spyOn(component.cerrar, 'emit');

      fixture.detectChanges();

      document.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
        }),
      );

      expect(emitir).not.toHaveBeenCalled();
    });
  });

  describe('Cancelación', () => {
    it('debe emitir el evento cerrar', () => {
      const emitir = vi.spyOn(component.cerrar, 'emit');

      component.cancelar();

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

    it('no debe registrar movimientos al cancelar', () => {
      completarFormulario();
      component.cancelar();

      expect(movimientoServiceMock.registrarMovimiento)
        .not.toHaveBeenCalled();
    });
  });

  describe('Manejo de errores', () => {
    beforeEach(() => {
      completarFormulario();
    });

    it.each([
      [
        0,
        'No se pudo establecer conexión con el servidor.',
      ],
      [
        400,
        'Los datos ingresados no son válidos.',
      ],
      [
        401,
        'Tu sesión ha expirado.',
      ],
      [
        403,
        'No tenés permisos para registrar movimientos de caja.',
      ],
      [
        404,
        'Caja no encontrada.',
      ],
      [
        409,
        'No se pudo registrar el movimiento debido a un conflicto.',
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
        'No se pudo registrar el movimiento de caja.',
      ],
    ])('debe manejar el error HTTP %s', (status, mensaje) => {
      movimientoServiceMock.registrarMovimiento
        .mockReturnValue(
          throwError(() => crearError(status)),
        );

      component.guardar();

      expect(component.errorMessage()).toBe(mensaje);
      expect(component.isSaving()).toBe(false);
    });

    it('debe mostrar errores enviados por el backend', () => {
      movimientoServiceMock.registrarMovimiento
        .mockReturnValue(
          throwError(() => crearError(
            400,
            'Concepto inválido.',
          )),
        );

      component.guardar();

      expect(component.errorMessage())
        .toBe('Concepto inválido.');
    });

    it('debe manejar un conflicto por caja cerrada', () => {
      movimientoServiceMock.registrarMovimiento
        .mockReturnValue(
          throwError(() => crearError(
            409,
            'La caja está cerrada.',
          )),
        );

      component.guardar();

      expect(component.errorMessage())
        .toBe('La caja está cerrada.');
    });

    it('debe mostrar el efectivo disponible informado por el servidor', () => {
      seleccionarEgreso();

      movimientoServiceMock.registrarMovimiento
        .mockReturnValue(
          throwError(() => crearError(
            409,
            {
              mensaje: 'Efectivo insuficiente en caja.',
              efectivoDisponible: 1000,
              montoSolicitado: 5000,
            },
          )),
        );

      component.guardar();

      expect(component.errorMessage())
        .toContain('Efectivo insuficiente en caja.');

      expect(component.errorMessage())
        .toContain(component.formatearMoneda(1000));
    });

    it('no debe emitir un movimiento cuando falla la solicitud', () => {
      const emitir = vi.spyOn(
        component.movimientoRegistrado,
        'emit',
      );

      movimientoServiceMock.registrarMovimiento
        .mockReturnValue(
          throwError(() => crearError(500)),
        );

      component.guardar();

      expect(emitir).not.toHaveBeenCalled();
    });

    it('debe conservar los datos después de un error', () => {
      component.actualizarObservacion('Turno mañana');

      movimientoServiceMock.registrarMovimiento
        .mockReturnValue(
          throwError(() => crearError(500)),
        );

      component.guardar();

      expect(component.monto()).toBe(5000);
      expect(component.concepto()).toBe('Refuerzo de caja');
      expect(component.observacion()).toBe('Turno mañana');
    });

    it('debe limpiar errores al modificar el importe', () => {
      component.errorMessage.set('Error anterior');
      component.actualizarMonto(10000);

      expect(component.errorMessage()).toBe('');
    });

    it('debe limpiar errores al modificar el concepto', () => {
      component.errorMessage.set('Error anterior');
      component.actualizarConcepto('Otro concepto');

      expect(component.errorMessage()).toBe('');
    });

    it('debe limpiar errores al modificar la observación', () => {
      component.errorMessage.set('Error anterior');
      component.actualizarObservacion('Otra observación');

      expect(component.errorMessage()).toBe('');
    });

    it('debe permitir cerrar el mensaje de error', () => {
      component.errorMessage.set('Error anterior');
      component.cerrarMensajeError();

      expect(component.errorMessage()).toBe('');
    });

    it('debe permitir reintentar después de un error', () => {
      movimientoServiceMock.registrarMovimiento
        .mockReturnValue(
          throwError(() => crearError(500)),
        );

      component.guardar();

      movimientoServiceMock.registrarMovimiento
        .mockReturnValue(of(respuestaIngreso));

      component.guardar();

      expect(component.errorMessage()).toBe('');

      expect(movimientoServiceMock.registrarMovimiento)
        .toHaveBeenCalledTimes(2);
    });
  });

  describe('Formato de moneda', () => {
    const normalizar = (valor: string): string =>
      valor.replace(/\s/g, '');

    it('debe formatear pesos argentinos', () => {
      expect(
        normalizar(component.formatearMoneda(60000)),
      ).toBe('$60.000,00');
    });

    it('debe formatear importes decimales', () => {
      expect(
        normalizar(component.formatearMoneda(1500.75)),
      ).toBe('$1.500,75');
    });

    it('debe formatear cero', () => {
      expect(
        normalizar(component.formatearMoneda(0)),
      ).toBe('$0,00');
    });

    it.each([
      null,
      NaN,
      Infinity,
    ])('debe mostrar un guion para %s', valor => {
      expect(component.formatearMoneda(valor)).toBe('—');
    });
  });

  describe('Interfaz', () => {
    it('debe mostrar un diálogo accesible', () => {
      fixture.detectChanges();

      const modal: HTMLElement =
        fixture.nativeElement.querySelector('[role="dialog"]');

      expect(modal.getAttribute('aria-modal')).toBe('true');
    });

    it('debe mostrar el título de ingreso', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('h2')
          .textContent.trim(),
      ).toBe('Registrar ingreso');
    });

    it('debe mostrar el título de egreso', () => {
      seleccionarEgreso();

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('h2')
          .textContent.trim(),
      ).toBe('Registrar egreso');
    });

    it('debe mostrar el botón verde para ingresos', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.button-income'),
      ).toBeTruthy();
    });

    it('debe mostrar el botón rojo para egresos', () => {
      seleccionarEgreso();

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.button-expense'),
      ).toBeTruthy();
    });

    it('debe mostrar el efectivo disponible', () => {
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain(component.formatearMoneda(60000));
    });

    it('debe actualizar el saldo resultante en pantalla', () => {
      component.actualizarMonto(5000);

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.balance-result')
          .textContent,
      ).toContain(component.formatearMoneda(65000));
    });

    it('debe mostrar los campos del formulario', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('#movimiento-monto'),
      ).toBeTruthy();

      expect(
        fixture.nativeElement.querySelector('#movimiento-concepto'),
      ).toBeTruthy();

      expect(
        fixture.nativeElement.querySelector('#movimiento-observacion'),
      ).toBeTruthy();
    });

    it('debe limitar el concepto a 200 caracteres', () => {
      fixture.detectChanges();

      const input: HTMLInputElement =
        fixture.nativeElement.querySelector(
          '#movimiento-concepto',
        );

      expect(input.maxLength).toBe(200);
    });

    it('debe limitar la observación a 500 caracteres', () => {
      fixture.detectChanges();

      const textarea: HTMLTextAreaElement =
        fixture.nativeElement.querySelector(
          '#movimiento-observacion',
        );

      expect(textarea.maxLength).toBe(500);
    });

    it('debe mostrar los errores de validación al enviar', () => {
      component.guardar();

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Ingresá el importe del movimiento.');

      expect(fixture.nativeElement.textContent)
        .toContain('Ingresá el concepto del movimiento.');
    });

    it('debe mostrar un error de efectivo insuficiente', () => {
      seleccionarEgreso();
      completarFormulario();

      component.actualizarMonto(100000);
      component.guardar();

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('El importe supera el efectivo disponible.');
    });

    it('debe mostrar errores del servidor', () => {
      component.errorMessage.set('La caja está cerrada.');

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('La caja está cerrada.');
    });

    it('debe mostrar el estado de guardado', () => {
      component.isSaving.set(true);

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Registrando...');
    });

    it.each([
      '#movimiento-monto',
      '#movimiento-concepto',
      '#movimiento-observacion',
    ])('debe deshabilitar el campo %s durante el guardado', async selector => {
      component.isSaving.set(true);

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const campo: HTMLInputElement | HTMLTextAreaElement =
        fixture.nativeElement.querySelector(selector);

      expect(campo.disabled).toBe(true);
    });

    it('debe deshabilitar el botón de registro durante el guardado', () => {
      component.isSaving.set(true);

      fixture.detectChanges();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector('.button-register');

      expect(boton.disabled).toBe(true);
    });

    it('debe deshabilitar Cancelar durante el guardado', () => {
      component.isSaving.set(true);

      fixture.detectChanges();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector('.button-secondary');

      expect(boton.disabled).toBe(true);
    });

    it('debe cerrar mediante el botón Cancelar', () => {
      const emitir = vi.spyOn(component.cerrar, 'emit');

      fixture.detectChanges();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector('.button-secondary');

      boton.click();

      expect(emitir).toHaveBeenCalledTimes(1);
    });

    it('debe registrar mediante el formulario', async () => {
      completarFormulario();

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const formulario: HTMLFormElement =
        fixture.nativeElement.querySelector('form');

      formulario.dispatchEvent(
        new Event('submit', {
          bubbles: true,
          cancelable: true,
        }),
      );

      expect(movimientoServiceMock.registrarMovimiento)
        .toHaveBeenCalledTimes(1);
    });

    it('debe deshabilitar el registro sin permiso', () => {
      authServiceMock.hasPermission.mockReturnValue(false);

      fixture.detectChanges();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector('.button-register');

      expect(boton.disabled).toBe(true);
    });
  });

  describe('Destrucción', () => {
    it('debe cancelar la suscripción pendiente', () => {
      const respuesta =
        new Subject<RegistrarMovimientoCajaResponse>();

      movimientoServiceMock.registrarMovimiento
        .mockReturnValue(respuesta);

      completarFormulario();
      component.guardar();

      fixture.destroy();

      expect(component.isSaving()).toBe(false);
    });

    it('no debe emitir respuestas después de destruirse', () => {
      const respuesta =
        new Subject<RegistrarMovimientoCajaResponse>();

      movimientoServiceMock.registrarMovimiento
        .mockReturnValue(respuesta);

      const emitir = vi.spyOn(
        component.movimientoRegistrado,
        'emit',
      );

      completarFormulario();
      component.guardar();

      fixture.destroy();

      respuesta.next(respuestaIngreso);
      respuesta.complete();

      expect(emitir).not.toHaveBeenCalled();
    });
  });
});