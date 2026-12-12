import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Subject, of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { CajaAperturaComponent } from './caja-apertura.component';
import { CajaService } from '../../../core/services/caja.service';
import { AuthService } from '../../../core/services/auth.service';
import { Permisos } from '../../../core/constants/permisos.constants';

import {
  AbrirCajaResponse,
} from '../../../models/caja.model';

describe('CajaAperturaComponent', () => {
  let component: CajaAperturaComponent;
  let fixture: ComponentFixture<CajaAperturaComponent>;

  const cajaServiceMock = {
    abrirCaja: vi.fn(),
  };

  const authServiceMock = {
    hasPermission: vi.fn(),
  };

  const respuestaMock: AbrirCajaResponse = {
    mensaje: 'Caja abierta correctamente.',
    id: 3,
    fechaApertura: '2026-12-11T15:00:00Z',
    montoInicial: 50000,
    estado: 'Abierta',
    observaciones: null,
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    authServiceMock.hasPermission.mockReturnValue(true);

    cajaServiceMock.abrirCaja.mockReturnValue(
      of(respuestaMock),
    );

    await TestBed.configureTestingModule({
      imports: [CajaAperturaComponent],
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
      CajaAperturaComponent,
    );

    component = fixture.componentInstance;
  });

  describe('Inicialización', () => {
    it('debe crear el componente', () => {
      expect(component).toBeTruthy();
    });

    it('debe inicializar el monto en null', () => {
      expect(component.montoInicial()).toBeNull();
    });

    it('debe inicializar las observaciones vacías', () => {
      expect(component.observaciones()).toBe('');
    });

    it('debe inicializar isSaving en false', () => {
      expect(component.isSaving()).toBe(false);
    });

    it('debe inicializar intentoEnvio en false', () => {
      expect(component.intentoEnvio()).toBe(false);
    });

    it('debe inicializar el mensaje de error vacío', () => {
      expect(component.errorMessage()).toBe('');
    });

    it('no debe considerar válido el formulario inicial', () => {
      expect(component.formularioValido()).toBe(false);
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

      component.actualizarMontoInicial(50000);
      component.guardar();

      expect(cajaServiceMock.abrirCaja)
        .not.toHaveBeenCalled();
    });

    it('no debe habilitar el guardado sin permiso', () => {
      authServiceMock.hasPermission.mockReturnValue(false);

      component.actualizarMontoInicial(50000);

      expect(component.puedeGuardar()).toBe(false);
    });
  });

  describe('Validación del monto inicial', () => {
    it('debe rechazar un monto nulo', () => {
      component.actualizarMontoInicial(null);

      expect(component.errorMontoInicial())
        .toBe('Ingresá el monto inicial.');
    });

    it('debe aceptar un monto de cero', () => {
      component.actualizarMontoInicial(0);

      expect(component.errorMontoInicial()).toBe('');
      expect(component.formularioValido()).toBe(true);
    });

    it('debe aceptar un monto positivo', () => {
      component.actualizarMontoInicial(50000);

      expect(component.errorMontoInicial()).toBe('');
    });

    it('debe aceptar dos decimales', () => {
      component.actualizarMontoInicial(1500.75);

      expect(component.errorMontoInicial()).toBe('');
    });

    it('debe aceptar un decimal', () => {
      component.actualizarMontoInicial(1500.5);

      expect(component.errorMontoInicial()).toBe('');
    });

    it('debe aceptar el importe mínimo positivo', () => {
      component.actualizarMontoInicial(0.01);

      expect(component.errorMontoInicial()).toBe('');
    });

    it('debe rechazar un monto negativo', () => {
      component.actualizarMontoInicial(-100);

      expect(component.errorMontoInicial())
        .toBe('El monto inicial no puede ser negativo.');
    });

    it('debe rechazar más de dos decimales', () => {
      component.actualizarMontoInicial(1500.123);

      expect(component.errorMontoInicial())
        .toBe('El monto inicial admite hasta dos decimales.');
    });

    it('debe rechazar NaN', () => {
      component.actualizarMontoInicial(NaN);

      expect(component.errorMontoInicial())
        .toBe('El monto inicial no es válido.');
    });

    it('debe rechazar Infinity', () => {
      component.actualizarMontoInicial(Infinity);

      expect(component.errorMontoInicial())
        .toBe('El monto inicial no es válido.');
    });

    it('debe rechazar importes fuera del límite seguro', () => {
      component.actualizarMontoInicial(10000000000000000);

      expect(component.errorMontoInicial())
        .toBe('El monto inicial supera el límite permitido.');
    });

    it('debe actualizar el monto ingresado', () => {
      component.actualizarMontoInicial(25000);

      expect(component.montoInicial()).toBe(25000);
    });
  });

  describe('Validación de observaciones', () => {
    it('debe aceptar observaciones vacías', () => {
      component.actualizarObservaciones('');

      expect(component.errorObservaciones()).toBe('');
    });

    it('debe aceptar observaciones válidas', () => {
      component.actualizarObservaciones('Apertura diaria');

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

    it('debe actualizar las observaciones', () => {
      component.actualizarObservaciones('Turno mañana');

      expect(component.observaciones()).toBe('Turno mañana');
    });

    it('no debe considerar válido un formulario con observaciones extensas', () => {
      component.actualizarMontoInicial(50000);
      component.actualizarObservaciones('a'.repeat(501));

      expect(component.formularioValido()).toBe(false);
    });
  });

  describe('Apertura de caja', () => {
    it('no debe enviar un formulario inválido', () => {
      component.guardar();

      expect(cajaServiceMock.abrirCaja)
        .not.toHaveBeenCalled();

      expect(component.intentoEnvio()).toBe(true);
    });

    it('debe habilitar el guardado con datos válidos', () => {
      component.actualizarMontoInicial(50000);

      expect(component.puedeGuardar()).toBe(true);
    });

    it('debe enviar los datos correctamente', () => {
      component.actualizarMontoInicial(50000);
      component.actualizarObservaciones('Apertura diaria');

      component.guardar();

      expect(cajaServiceMock.abrirCaja)
        .toHaveBeenCalledWith({
          montoInicial: 50000,
          observaciones: 'Apertura diaria',
        });
    });

    it('debe enviar observaciones vacías como null', () => {
      component.actualizarMontoInicial(50000);

      component.guardar();

      expect(cajaServiceMock.abrirCaja)
        .toHaveBeenCalledWith({
          montoInicial: 50000,
          observaciones: null,
        });
    });

    it('debe enviar observaciones con espacios como null', () => {
      component.actualizarMontoInicial(50000);
      component.actualizarObservaciones('   ');

      component.guardar();

      expect(cajaServiceMock.abrirCaja)
        .toHaveBeenCalledWith({
          montoInicial: 50000,
          observaciones: null,
        });
    });

    it('debe eliminar espacios de las observaciones', () => {
      component.actualizarMontoInicial(50000);
      component.actualizarObservaciones('  Apertura diaria  ');

      component.guardar();

      expect(cajaServiceMock.abrirCaja)
        .toHaveBeenCalledWith({
          montoInicial: 50000,
          observaciones: 'Apertura diaria',
        });
    });

    it('debe permitir una apertura con monto cero', () => {
      component.actualizarMontoInicial(0);

      component.guardar();

      expect(cajaServiceMock.abrirCaja)
        .toHaveBeenCalledWith({
          montoInicial: 0,
          observaciones: null,
        });
    });

    it('debe conservar los decimales', () => {
      component.actualizarMontoInicial(50000.75);

      component.guardar();

      expect(cajaServiceMock.abrirCaja)
        .toHaveBeenCalledWith({
          montoInicial: 50000.75,
          observaciones: null,
        });
    });

    it('debe emitir la respuesta de apertura', () => {
      const emitir = vi.spyOn(
        component.cajaAbierta,
        'emit',
      );

      component.actualizarMontoInicial(50000);
      component.guardar();

      expect(emitir)
        .toHaveBeenCalledWith(respuestaMock);
    });

    it('debe finalizar el guardado correctamente', () => {
      component.actualizarMontoInicial(50000);
      component.guardar();

      expect(component.isSaving()).toBe(false);
    });

    it('debe limpiar un error anterior al guardar', () => {
      component.actualizarMontoInicial(50000);
      component.errorMessage.set('Error anterior');

      component.guardar();

      expect(component.errorMessage()).toBe('');
    });
  });

  describe('Guardado en curso', () => {
    let respuesta: Subject<AbrirCajaResponse>;

    beforeEach(() => {
      respuesta = new Subject<AbrirCajaResponse>();

      cajaServiceMock.abrirCaja.mockReturnValue(respuesta);

      component.actualizarMontoInicial(50000);
      component.guardar();
    });

    afterEach(() => {
      respuesta.complete();
    });

    it('debe activar isSaving', () => {
      expect(component.isSaving()).toBe(true);
    });

    it('debe impedir envíos simultáneos', () => {
      component.guardar();

      expect(cajaServiceMock.abrirCaja)
        .toHaveBeenCalledTimes(1);
    });

    it('debe impedir modificar el monto', () => {
      component.actualizarMontoInicial(25000);

      expect(component.montoInicial()).toBe(50000);
    });

    it('debe impedir modificar las observaciones', () => {
      component.actualizarObservaciones('Nueva observación');

      expect(component.observaciones()).toBe('');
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
  });

  describe('Cancelación', () => {
    it('debe emitir el evento cerrar', () => {
      const emitir = vi.spyOn(component.cerrar, 'emit');

      component.cancelar();

      expect(emitir).toHaveBeenCalledTimes(1);
    });

    it('debe permitir cancelar con Escape', () => {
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

    it('no debe cerrar con Escape durante el guardado', () => {
      const emitir = vi.spyOn(component.cerrar, 'emit');
      const respuesta = new Subject<AbrirCajaResponse>();

      cajaServiceMock.abrirCaja.mockReturnValue(respuesta);

      component.actualizarMontoInicial(50000);
      component.guardar();

      fixture.detectChanges();

      document.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
        }),
      );

      expect(emitir).not.toHaveBeenCalled();

      respuesta.complete();
    });

    it('no debe realizar solicitudes al cancelar', () => {
      component.cancelar();

      expect(cajaServiceMock.abrirCaja)
        .not.toHaveBeenCalled();
    });
  });

  describe('Manejo de errores', () => {
    beforeEach(() => {
      component.actualizarMontoInicial(50000);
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
        'No tenés permisos para abrir caja.',
      ],
      [
        409,
        'Ya existe una caja abierta.',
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
        'No se pudo realizar la apertura de caja.',
      ],
    ])(
      'debe manejar el error HTTP %s',
      (status, mensaje) => {
        cajaServiceMock.abrirCaja.mockReturnValue(
          throwError(() => new HttpErrorResponse({
            status,
          })),
        );

        component.guardar();

        expect(component.errorMessage()).toBe(mensaje);
        expect(component.isSaving()).toBe(false);
      },
    );

    it('debe mostrar un error de validación del backend', () => {
      cajaServiceMock.abrirCaja.mockReturnValue(
        throwError(() => new HttpErrorResponse({
          status: 400,
          error: 'Monto inicial inválido.',
        })),
      );

      component.guardar();

      expect(component.errorMessage())
        .toBe('Monto inicial inválido.');
    });

    it('debe mostrar un mensaje de conflicto estructurado', () => {
      cajaServiceMock.abrirCaja.mockReturnValue(
        throwError(() => new HttpErrorResponse({
          status: 409,
          error: {
            mensaje: 'Existe otra caja abierta.',
          },
        })),
      );

      component.guardar();

      expect(component.errorMessage())
        .toBe('Existe otra caja abierta.');
    });

    it('no debe emitir apertura cuando falla la solicitud', () => {
      const emitir = vi.spyOn(
        component.cajaAbierta,
        'emit',
      );

      cajaServiceMock.abrirCaja.mockReturnValue(
        throwError(() => new HttpErrorResponse({
          status: 500,
        })),
      );

      component.guardar();

      expect(emitir).not.toHaveBeenCalled();
    });

    it('debe conservar los datos después de un error', () => {
      component.actualizarObservaciones('Apertura diaria');

      cajaServiceMock.abrirCaja.mockReturnValue(
        throwError(() => new HttpErrorResponse({
          status: 500,
        })),
      );

      component.guardar();

      expect(component.montoInicial()).toBe(50000);
      expect(component.observaciones()).toBe('Apertura diaria');
    });

    it('debe limpiar el error al modificar el monto', () => {
      component.errorMessage.set('Error anterior');

      component.actualizarMontoInicial(25000);

      expect(component.errorMessage()).toBe('');
    });

    it('debe limpiar el error al modificar las observaciones', () => {
      component.errorMessage.set('Error anterior');

      component.actualizarObservaciones('Nueva observación');

      expect(component.errorMessage()).toBe('');
    });

    it('debe permitir cerrar el mensaje de error', () => {
      component.errorMessage.set('Error anterior');

      component.cerrarMensajeError();

      expect(component.errorMessage()).toBe('');
    });

    it('debe permitir reintentar después de un error', () => {
      cajaServiceMock.abrirCaja.mockReturnValue(
        throwError(() => new HttpErrorResponse({
          status: 500,
        })),
      );

      component.guardar();

      cajaServiceMock.abrirCaja.mockReturnValue(
        of(respuestaMock),
      );

      component.guardar();

      expect(component.errorMessage()).toBe('');

      expect(cajaServiceMock.abrirCaja)
        .toHaveBeenCalledTimes(2);
    });
  });

  describe('Interfaz', () => {
    it('debe mostrar el título Abrir caja', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('h2')
          .textContent.trim(),
      ).toBe('Abrir caja');
    });

    it('debe mostrar un diálogo modal accesible', () => {
      fixture.detectChanges();

      const modal: HTMLElement =
        fixture.nativeElement.querySelector('[role="dialog"]');

      expect(modal.getAttribute('aria-modal')).toBe('true');
    });

    it('debe mostrar el campo monto inicial', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('#monto-inicial'),
      ).toBeTruthy();
    });

    it('debe mostrar el campo observaciones', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('#observaciones'),
      ).toBeTruthy();
    });

    it('debe limitar las observaciones a 500 caracteres', () => {
      fixture.detectChanges();

      const textarea: HTMLTextAreaElement =
        fixture.nativeElement.querySelector('#observaciones');

      expect(textarea.maxLength).toBe(500);
    });

    it('debe mostrar el contador de caracteres', () => {
      component.actualizarObservaciones('Caja');

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.character-count')
          .textContent.trim(),
      ).toBe('4/500');
    });

    it('debe mostrar los errores de validación al enviar', () => {
      component.guardar();

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Ingresá el monto inicial.');
    });

    it('debe mostrar el error de servidor', () => {
      component.errorMessage.set('Ya existe una caja abierta.');

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Ya existe una caja abierta.');
    });

    it('debe mostrar el estado de guardado', () => {
      component.isSaving.set(true);

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain('Abriendo caja...');
    });

    it('debe deshabilitar el botón de apertura durante el guardado', () => {
      component.isSaving.set(true);

      fixture.detectChanges();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '.button-primary',
        );

      expect(boton.disabled).toBe(true);
    });

    it('debe deshabilitar Cancelar durante el guardado', () => {
      component.isSaving.set(true);

      fixture.detectChanges();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '.button-secondary',
        );

      expect(boton.disabled).toBe(true);
    });

    it('debe deshabilitar el monto durante el guardado', async () => {
  component.isSaving.set(true);

  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();

  const input: HTMLInputElement =
    fixture.nativeElement.querySelector('#monto-inicial');

  expect(input.disabled).toBe(true);
});

it('debe deshabilitar las observaciones durante el guardado', async () => {
  component.isSaving.set(true);

  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();

  const textarea: HTMLTextAreaElement =
    fixture.nativeElement.querySelector('#observaciones');

  expect(textarea.disabled).toBe(true);
});

    it('debe cerrar mediante el botón Cancelar', () => {
      const emitir = vi.spyOn(component.cerrar, 'emit');

      fixture.detectChanges();

      const boton: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '.button-secondary',
        );

      boton.click();

      expect(emitir).toHaveBeenCalledTimes(1);
    });
  });

  describe('Destrucción', () => {
    it('debe cancelar la suscripción pendiente', () => {
      const respuesta = new Subject<AbrirCajaResponse>();

      cajaServiceMock.abrirCaja.mockReturnValue(respuesta);

      component.actualizarMontoInicial(50000);
      component.guardar();

      fixture.destroy();

      expect(component.isSaving()).toBe(false);
    });

    it('no debe emitir una apertura después de destruirse', () => {
      const respuesta = new Subject<AbrirCajaResponse>();

      cajaServiceMock.abrirCaja.mockReturnValue(respuesta);

      const emitir = vi.spyOn(
        component.cajaAbierta,
        'emit',
      );

      component.actualizarMontoInicial(50000);
      component.guardar();

      fixture.destroy();

      respuesta.next(respuestaMock);
      respuesta.complete();

      expect(emitir).not.toHaveBeenCalled();
    });
  });
});