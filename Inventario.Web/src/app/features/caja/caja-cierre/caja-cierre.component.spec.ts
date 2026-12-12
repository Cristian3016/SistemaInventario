import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Subject, of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { CajaCierreComponent } from './caja-cierre.component';
import { CajaService } from '../../../core/services/caja.service';
import { AuthService } from '../../../core/services/auth.service';
import { Permisos } from '../../../core/constants/permisos.constants';

import {
  CerrarCajaResponse,
} from '../../../models/caja.model';

describe('CajaCierreComponent', () => {
  let component: CajaCierreComponent;
  let fixture: ComponentFixture<CajaCierreComponent>;

  const cajaServiceMock = {
    cerrarCaja: vi.fn(),
  };

  const authServiceMock = {
    hasPermission: vi.fn(),
  };

  const respuestaMock: CerrarCajaResponse = {
    mensaje: 'Caja cerrada correctamente.',
    id: 3,
    fechaApertura: '2026-12-10T16:07:47Z',
    fechaCierre: '2026-12-12T22:00:00Z',
    montoInicial: 50000,
    cobrosEfectivo: 10000,
    totalIngresos: 5000,
    totalEgresos: 2000,
    montoEsperado: 63000,
    montoReal: 63000,
    diferencia: 0,
    estado: 'Cerrada',
    observaciones: null,
    resultadoArqueo: 'Caja cuadrada',
  };

  const completarFormulario = (
    monto = 63000,
  ): void => {
    component.actualizarMontoReal(monto);
    component.actualizarConfirmacion(true);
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

    cajaServiceMock.cerrarCaja.mockReturnValue(
      of(respuestaMock),
    );

    await TestBed.configureTestingModule({
      imports: [CajaCierreComponent],
      providers: [
        {
          provide: CajaService,
          useValue: cajaServiceMock,
        },
        {
          provide: AuthService,
          useValue: authServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(
      CajaCierreComponent,
    );

    component = fixture.componentInstance;

    fixture.componentRef.setInput('cajaId', 3);

    fixture.componentRef.setInput(
      'montoEsperado',
      63000,
    );
  });

  describe('Inicialización', () => {
    it('debe crear el componente', () => {
      expect(component).toBeTruthy();
    });

    it('debe recibir el ID de caja', () => {
      expect(component.cajaId()).toBe(3);
    });

    it('debe recibir el monto esperado', () => {
      expect(component.montoEsperado()).toBe(63000);
    });

    it('debe inicializar el monto real en null', () => {
      expect(component.montoReal()).toBeNull();
    });

    it('debe inicializar las observaciones vacías', () => {
      expect(component.observaciones()).toBe('');
    });

    it('debe inicializar el cierre sin confirmar', () => {
      expect(component.cierreConfirmado()).toBe(false);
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

      expect(cajaServiceMock.cerrarCaja)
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

    it('no debe cerrar caja sin permiso', () => {
      authServiceMock.hasPermission.mockReturnValue(false);

      completarFormulario();
      component.guardar();

      expect(cajaServiceMock.cerrarCaja)
        .not.toHaveBeenCalled();
    });

    it('no debe habilitar el guardado sin permiso', () => {
      authServiceMock.hasPermission.mockReturnValue(false);

      completarFormulario();

      expect(component.puedeGuardar()).toBe(false);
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

    it('no debe guardar con ID inválido', () => {
      fixture.componentRef.setInput('cajaId', 0);

      completarFormulario();
      component.guardar();

      expect(cajaServiceMock.cerrarCaja)
        .not.toHaveBeenCalled();
    });

    it.each([
      -1,
      NaN,
      Infinity,
      10000000000000000,
    ])('debe rechazar el monto esperado inválido %s', monto => {
      fixture.componentRef.setInput(
        'montoEsperado',
        monto,
      );

      expect(component.errorMontoEsperado())
        .toBe('El monto esperado no es válido.');
    });

    it('debe aceptar un monto esperado de cero', () => {
      fixture.componentRef.setInput('montoEsperado', 0);

      expect(component.errorMontoEsperado()).toBe('');
    });

    it('no debe guardar con monto esperado inválido', () => {
      fixture.componentRef.setInput('montoEsperado', NaN);

      completarFormulario();
      component.guardar();

      expect(cajaServiceMock.cerrarCaja)
        .not.toHaveBeenCalled();
    });
  });

  describe('Validación del monto real', () => {
    it('debe rechazar un monto nulo', () => {
      expect(component.errorMontoReal())
        .toBe('Ingresá el efectivo contabilizado.');
    });

    it.each([
      0,
      0.01,
      1500.5,
      1500.75,
      63000,
      100000,
    ])('debe aceptar el monto %s', monto => {
      component.actualizarMontoReal(monto);

      expect(component.errorMontoReal()).toBe('');
    });

    it.each([
      -1,
      -100,
      -5000,
    ])('debe rechazar el monto negativo %s', monto => {
      component.actualizarMontoReal(monto);

      expect(component.errorMontoReal())
        .toBe('El monto real no puede ser negativo.');
    });

    it.each([
      NaN,
      Infinity,
      -Infinity,
    ])('debe rechazar el monto no finito %s', monto => {
      component.actualizarMontoReal(monto);

      expect(component.errorMontoReal())
        .toBe('El monto real no es válido.');
    });

    it.each([
      0.001,
      1500.123,
      63000.999,
    ])('debe rechazar más de dos decimales en %s', monto => {
      component.actualizarMontoReal(monto);

      expect(component.errorMontoReal())
        .toBe('El monto real admite hasta dos decimales.');
    });

    it('debe rechazar importes fuera del límite seguro', () => {
      component.actualizarMontoReal(10000000000000000);

      expect(component.errorMontoReal())
        .toBe('El monto real supera el límite permitido.');
    });
  });

  describe('Observaciones', () => {
    it('debe aceptar observaciones vacías', () => {
      expect(component.errorObservaciones()).toBe('');
    });

    it('debe aceptar observaciones válidas', () => {
      component.actualizarObservaciones('Cierre diario');

      expect(component.errorObservaciones()).toBe('');
    });

    it('debe aceptar hasta 500 caracteres', () => {
      component.actualizarObservaciones('a'.repeat(500));

      expect(component.errorObservaciones()).toBe('');
    });

    it('debe rechazar más de 500 caracteres', () => {
      component.actualizarObservaciones('a'.repeat(501));

      expect(component.errorObservaciones())
        .toBe(
          'Las observaciones no pueden superar los 500 caracteres.',
        );
    });
  });

  describe('Cálculo del arqueo', () => {
    it('debe inicializar la diferencia en null', () => {
      expect(component.diferencia()).toBeNull();
    });

    it('debe inicializar el resultado en null', () => {
      expect(component.resultadoArqueo()).toBeNull();
    });

    it('debe calcular una caja cuadrada', () => {
      component.actualizarMontoReal(63000);

      expect(component.diferencia()).toBe(0);

      expect(component.resultadoArqueo())
        .toBe('Caja cuadrada');
    });

    it('debe calcular un sobrante', () => {
      component.actualizarMontoReal(63500);

      expect(component.diferencia()).toBe(500);

      expect(component.resultadoArqueo())
        .toBe('Sobrante');
    });

    it('debe calcular un faltante', () => {
      component.actualizarMontoReal(62500);

      expect(component.diferencia()).toBe(-500);

      expect(component.resultadoArqueo())
        .toBe('Faltante');
    });

    it('debe calcular un faltante del total esperado', () => {
      component.actualizarMontoReal(0);

      expect(component.diferencia()).toBe(-63000);

      expect(component.resultadoArqueo())
        .toBe('Faltante');
    });

    it('debe calcular una caja cuadrada con ambos montos en cero', () => {
      fixture.componentRef.setInput('montoEsperado', 0);

      component.actualizarMontoReal(0);

      expect(component.diferencia()).toBe(0);

      expect(component.resultadoArqueo())
        .toBe('Caja cuadrada');
    });

    it('debe calcular correctamente un sobrante decimal', () => {
      fixture.componentRef.setInput(
        'montoEsperado',
        0.1,
      );

      component.actualizarMontoReal(0.3);

      expect(component.diferencia()).toBe(0.2);
    });

    it('debe calcular correctamente un faltante decimal', () => {
      fixture.componentRef.setInput(
        'montoEsperado',
        0.3,
      );

      component.actualizarMontoReal(0.1);

      expect(component.diferencia()).toBe(-0.2);
    });

    it('debe recalcular al modificar el monto real', () => {
      component.actualizarMontoReal(63500);

      expect(component.diferencia()).toBe(500);

      component.actualizarMontoReal(62500);

      expect(component.diferencia()).toBe(-500);
    });

    it('debe devolver null con monto real inválido', () => {
      component.actualizarMontoReal(-100);

      expect(component.diferencia()).toBeNull();
      expect(component.resultadoArqueo()).toBeNull();
    });

    it('debe devolver null con monto esperado inválido', () => {
      fixture.componentRef.setInput('montoEsperado', NaN);

      component.actualizarMontoReal(63000);

      expect(component.diferencia()).toBeNull();
    });
  });

  describe('Confirmación del cierre', () => {
    it('no debe permitir cerrar sin confirmación', () => {
      component.actualizarMontoReal(63000);
      component.guardar();

      expect(component.formularioValido()).toBe(false);

      expect(cajaServiceMock.cerrarCaja)
        .not.toHaveBeenCalled();
    });

    it('debe permitir confirmar el cierre', () => {
      component.actualizarConfirmacion(true);

      expect(component.cierreConfirmado()).toBe(true);
    });

    it('debe permitir retirar la confirmación', () => {
      component.actualizarConfirmacion(true);
      component.actualizarConfirmacion(false);

      expect(component.cierreConfirmado()).toBe(false);
    });

    it('debe reiniciar la confirmación al modificar el monto', () => {
      completarFormulario();

      component.actualizarMontoReal(62500);

      expect(component.cierreConfirmado()).toBe(false);
    });

    it('debe reiniciar la confirmación al modificar observaciones', () => {
      completarFormulario();

      component.actualizarObservaciones('Nueva observación');

      expect(component.cierreConfirmado()).toBe(false);
    });

    it('debe habilitar el guardado con datos válidos y confirmación', () => {
      completarFormulario();

      expect(component.formularioValido()).toBe(true);
      expect(component.puedeGuardar()).toBe(true);
    });
  });

  describe('Cierre de caja', () => {
    it('no debe enviar un formulario inválido', () => {
      component.guardar();

      expect(component.intentoEnvio()).toBe(true);

      expect(cajaServiceMock.cerrarCaja)
        .not.toHaveBeenCalled();
    });

    it('debe enviar los datos del cierre correctamente', () => {
      completarFormulario();

      component.guardar();

      expect(cajaServiceMock.cerrarCaja)
        .toHaveBeenCalledWith(3, {
          montoReal: 63000,
          observaciones: null,
        });
    });

    it('debe permitir cerrar con un sobrante', () => {
      completarFormulario(63500);
      component.guardar();

      expect(cajaServiceMock.cerrarCaja)
        .toHaveBeenCalledWith(3, {
          montoReal: 63500,
          observaciones: null,
        });
    });

    it('debe permitir cerrar con un faltante', () => {
      completarFormulario(62500);
      component.guardar();

      expect(cajaServiceMock.cerrarCaja)
        .toHaveBeenCalledWith(3, {
          montoReal: 62500,
          observaciones: null,
        });
    });

    it('debe permitir cerrar con monto real de cero', () => {
      completarFormulario(0);
      component.guardar();

      expect(cajaServiceMock.cerrarCaja)
        .toHaveBeenCalledWith(3, {
          montoReal: 0,
          observaciones: null,
        });
    });

    it('debe conservar los decimales', () => {
      completarFormulario(63000.75);
      component.guardar();

      expect(cajaServiceMock.cerrarCaja)
        .toHaveBeenCalledWith(3, {
          montoReal: 63000.75,
          observaciones: null,
        });
    });

    it('debe enviar las observaciones sin espacios adicionales', () => {
      component.actualizarObservaciones('  Cierre diario  ');

      completarFormulario();
      component.guardar();

      expect(cajaServiceMock.cerrarCaja)
        .toHaveBeenCalledWith(3, {
          montoReal: 63000,
          observaciones: 'Cierre diario',
        });
    });

    it('debe enviar observaciones con espacios como null', () => {
      component.actualizarObservaciones('   ');

      completarFormulario();
      component.guardar();

      expect(cajaServiceMock.cerrarCaja)
        .toHaveBeenCalledWith(3, {
          montoReal: 63000,
          observaciones: null,
        });
    });

    it('no debe guardar con observaciones extensas', () => {
      component.actualizarObservaciones('a'.repeat(501));

      completarFormulario();
      component.guardar();

      expect(cajaServiceMock.cerrarCaja)
        .not.toHaveBeenCalled();
    });

    it('debe emitir la respuesta del servidor', () => {
      const emitir = vi.spyOn(
        component.cajaCerrada,
        'emit',
      );

      completarFormulario();
      component.guardar();

      expect(emitir).toHaveBeenCalledWith(respuestaMock);
    });

    it('debe emitir el arqueo definitivo calculado por el servidor', () => {
      const respuesta: CerrarCajaResponse = {
        ...respuestaMock,
        montoEsperado: 64000,
        diferencia: -1000,
        resultadoArqueo: 'Faltante',
      };

      cajaServiceMock.cerrarCaja.mockReturnValue(
        of(respuesta),
      );

      const emitir = vi.spyOn(
        component.cajaCerrada,
        'emit',
      );

      completarFormulario();
      component.guardar();

      expect(emitir).toHaveBeenCalledWith(respuesta);
    });

    it('debe finalizar el estado de guardado', () => {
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
    let respuesta: Subject<CerrarCajaResponse>;

    beforeEach(() => {
      respuesta = new Subject<CerrarCajaResponse>();

      cajaServiceMock.cerrarCaja.mockReturnValue(
        respuesta,
      );

      completarFormulario();
      component.guardar();
    });

    afterEach(() => {
      respuesta.complete();
    });

    it('debe activar el estado de guardado', () => {
      expect(component.isSaving()).toBe(true);
    });

    it('debe impedir cierres simultáneos', () => {
      component.guardar();

      expect(cajaServiceMock.cerrarCaja)
        .toHaveBeenCalledTimes(1);
    });

    it('debe impedir modificar el monto real', () => {
      component.actualizarMontoReal(50000);

      expect(component.montoReal()).toBe(63000);
    });

    it('debe impedir modificar las observaciones', () => {
      component.actualizarObservaciones('Nueva observación');

      expect(component.observaciones()).toBe('');
    });

    it('debe impedir modificar la confirmación', () => {
      component.actualizarConfirmacion(false);

      expect(component.cierreConfirmado()).toBe(true);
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
      respuesta.next(respuestaMock);
      respuesta.complete();

      expect(component.isSaving()).toBe(false);
    });

    it('no debe cerrar con Escape durante el guardado', () => {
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

    it('no debe realizar solicitudes al cancelar', () => {
      completarFormulario();
      component.cancelar();

      expect(cajaServiceMock.cerrarCaja)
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
        'No tenés permisos para cerrar caja.',
      ],
      [
        404,
        'Caja no encontrada.',
      ],
      [
        409,
        'La caja ya está cerrada o existe un conflicto.',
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
        'No se pudo realizar el cierre de caja.',
      ],
    ])('debe manejar el error HTTP %s', (status, mensaje) => {
      cajaServiceMock.cerrarCaja.mockReturnValue(
        throwError(() => crearError(status)),
      );

      component.guardar();

      expect(component.errorMessage()).toBe(mensaje);
      expect(component.isSaving()).toBe(false);
      expect(component.cierreConfirmado()).toBe(false);
    });

    it('debe mostrar errores enviados por el backend', () => {
      cajaServiceMock.cerrarCaja.mockReturnValue(
        throwError(() => crearError(
          400,
          'Monto real inválido.',
        )),
      );

      component.guardar();

      expect(component.errorMessage())
        .toBe('Monto real inválido.');
    });

    it('debe manejar errores estructurados', () => {
      cajaServiceMock.cerrarCaja.mockReturnValue(
        throwError(() => crearError(
          409,
          {
            mensaje: 'La caja ya está cerrada.',
          },
        )),
      );

      component.guardar();

      expect(component.errorMessage())
        .toBe('La caja ya está cerrada.');
    });

    it('no debe emitir el cierre cuando falla la solicitud', () => {
      const emitir = vi.spyOn(
        component.cajaCerrada,
        'emit',
      );

      cajaServiceMock.cerrarCaja.mockReturnValue(
        throwError(() => crearError(500)),
      );

      component.guardar();

      expect(emitir).not.toHaveBeenCalled();
    });

    it('debe conservar los datos después de un error', () => {
      component.actualizarObservaciones('Cierre diario');
      component.actualizarConfirmacion(true);

      cajaServiceMock.cerrarCaja.mockReturnValue(
        throwError(() => crearError(500)),
      );

      component.guardar();

      expect(component.montoReal()).toBe(63000);
      expect(component.observaciones()).toBe('Cierre diario');
    });

    it('debe exigir una nueva confirmación después de un error', () => {
      cajaServiceMock.cerrarCaja.mockReturnValue(
        throwError(() => crearError(500)),
      );

      component.guardar();
      component.guardar();

      expect(cajaServiceMock.cerrarCaja)
        .toHaveBeenCalledTimes(1);
    });

    it('debe permitir reintentar después de confirmar nuevamente', () => {
      cajaServiceMock.cerrarCaja.mockReturnValue(
        throwError(() => crearError(500)),
      );

      component.guardar();

      cajaServiceMock.cerrarCaja.mockReturnValue(
        of(respuestaMock),
      );

      component.actualizarConfirmacion(true);
      component.guardar();

      expect(component.errorMessage()).toBe('');

      expect(cajaServiceMock.cerrarCaja)
        .toHaveBeenCalledTimes(2);
    });

    it('debe limpiar el error al modificar el monto', () => {
      component.errorMessage.set('Error anterior');

      component.actualizarMontoReal(50000);

      expect(component.errorMessage()).toBe('');
    });

    it('debe limpiar el error al modificar observaciones', () => {
      component.errorMessage.set('Error anterior');

      component.actualizarObservaciones('Otra observación');

      expect(component.errorMessage()).toBe('');
    });

    it('debe permitir cerrar el mensaje de error', () => {
      component.errorMessage.set('Error anterior');

      component.cerrarMensajeError();

      expect(component.errorMessage()).toBe('');
    });
  });

  describe('Formato de moneda', () => {
    const normalizar = (valor: string): string =>
      valor.replace(/\s/g, '');

    it.each([
      [63000, '$63.000,00'],
      [1500.75, '$1.500,75'],
      [-500, '-$500,00'],
      [0, '$0,00'],
    ])('debe formatear el importe %s', (valor, esperado) => {
      expect(
        normalizar(
          component.formatearMoneda(valor as number),
        ),
      ).toBe(esperado);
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
    it('debe mostrar el título del cierre', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('h2')
          .textContent.trim(),
      ).toBe('Cerrar caja #3');
    });

    it('debe mostrar un diálogo accesible', () => {
      fixture.detectChanges();

      const modal: HTMLElement =
        fixture.nativeElement.querySelector('[role="dialog"]');

      expect(modal.getAttribute('aria-modal')).toBe('true');
    });

    it('debe mostrar una advertencia de cierre definitivo', () => {
      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Cierre definitivo de caja');
    });

    it('debe mostrar el efectivo esperado', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.expected-card')
          .textContent,
      ).toContain(component.formatearMoneda(63000));
    });

    it('debe mostrar los campos del formulario', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('#cierre-monto-real'),
      ).toBeTruthy();

      expect(
        fixture.nativeElement.querySelector('#cierre-observaciones'),
      ).toBeTruthy();

      expect(
        fixture.nativeElement.querySelector('#confirmar-cierre'),
      ).toBeTruthy();
    });

    it('debe limitar las observaciones a 500 caracteres', () => {
      fixture.detectChanges();

      const textarea: HTMLTextAreaElement =
        fixture.nativeElement.querySelector(
          '#cierre-observaciones',
        );

      expect(textarea.maxLength).toBe(500);
    });

    it('debe mostrar el resultado pendiente inicialmente', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.audit-badge')
          .textContent.trim(),
      ).toBe('Pendiente');
    });

    it('debe mostrar una caja cuadrada', () => {
      component.actualizarMontoReal(63000);

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.audit-balanced'),
      ).toBeTruthy();

      expect(fixture.nativeElement.textContent)
        .toContain('Caja cuadrada');
    });

    it('debe mostrar un sobrante', () => {
      component.actualizarMontoReal(63500);

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.audit-surplus'),
      ).toBeTruthy();

      expect(fixture.nativeElement.textContent)
        .toContain('Sobrante');
    });

    it('debe mostrar un faltante', () => {
      component.actualizarMontoReal(62500);

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.audit-deficit'),
      ).toBeTruthy();

      expect(fixture.nativeElement.textContent)
        .toContain('Faltante');
    });

    it('debe mostrar la diferencia calculada', () => {
      component.actualizarMontoReal(62500);

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.audit-total')
          .textContent,
      ).toContain(component.formatearMoneda(-500));
    });

    it('debe mostrar los errores de validación', () => {
      component.guardar();

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Ingresá el efectivo contabilizado.');

      expect(fixture.nativeElement.textContent)
        .toContain('Debés confirmar el cierre de caja.');
    });

    it('debe mostrar el mensaje de error del servidor', () => {
      component.errorMessage.set('La caja ya está cerrada.');

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('La caja ya está cerrada.');
    });

    it('debe mostrar el estado de guardado', () => {
      component.isSaving.set(true);

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Cerrando caja...');
    });

    it.each([
      '#cierre-monto-real',
      '#cierre-observaciones',
      '#confirmar-cierre',
    ])('debe deshabilitar el campo %s durante el guardado', async selector => {
      component.isSaving.set(true);

      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const campo: HTMLInputElement | HTMLTextAreaElement =
        fixture.nativeElement.querySelector(selector);

      expect(campo.disabled).toBe(true);
    });

    it('debe deshabilitar el botón confirmar durante el guardado', () => {
      component.isSaving.set(true);

      fixture.detectChanges();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector('.button-danger');

      expect(boton.disabled).toBe(true);
    });

    it('debe deshabilitar Cancelar durante el guardado', () => {
      component.isSaving.set(true);

      fixture.detectChanges();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector('.button-secondary');

      expect(boton.disabled).toBe(true);
    });

    it('debe deshabilitar el cierre sin permiso', () => {
      authServiceMock.hasPermission.mockReturnValue(false);

      fixture.detectChanges();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector('.button-danger');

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

    it('debe actualizar la confirmación mediante el checkbox', async () => {
      fixture.detectChanges();
      await fixture.whenStable();

      const checkbox: HTMLInputElement =
        fixture.nativeElement.querySelector('#confirmar-cierre');

      checkbox.click();

      fixture.detectChanges();
      await fixture.whenStable();

      expect(component.cierreConfirmado()).toBe(true);
    });

    it('debe realizar el cierre mediante el formulario', async () => {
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

      expect(cajaServiceMock.cerrarCaja)
        .toHaveBeenCalledTimes(1);
    });
  });

  describe('Destrucción', () => {
    it('debe cancelar la suscripción pendiente', () => {
      const respuesta = new Subject<CerrarCajaResponse>();

      cajaServiceMock.cerrarCaja.mockReturnValue(
        respuesta,
      );

      completarFormulario();
      component.guardar();

      fixture.destroy();

      expect(component.isSaving()).toBe(false);
    });

    it('no debe emitir el cierre después de destruirse', () => {
      const respuesta = new Subject<CerrarCajaResponse>();

      cajaServiceMock.cerrarCaja.mockReturnValue(
        respuesta,
      );

      const emitir = vi.spyOn(
        component.cajaCerrada,
        'emit',
      );

      completarFormulario();
      component.guardar();

      fixture.destroy();

      respuesta.next(respuestaMock);
      respuesta.complete();

      expect(emitir).not.toHaveBeenCalled();
    });
  });
});