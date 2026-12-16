import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError, Subject } from 'rxjs';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { UnidadMedidaFormularioComponent } from './unidad-medida-formulario.component';
import { UnidadMedidaService } from '../../../core/services/unidad-medida.service';
import { UnidadMedida } from '../../../models/unidad-medida.model';

describe('UnidadMedidaFormularioComponent', () => {
  let component: UnidadMedidaFormularioComponent;
  let fixture: ComponentFixture<UnidadMedidaFormularioComponent>;

  const unidad: UnidadMedida = {
    id: 1,
    nombre: 'Kilogramo',
    abreviatura: 'kg',
    permiteFracciones: true
  };

  const servicioMock = {
    crearUnidadMedida: vi.fn(),
    actualizarUnidadMedida: vi.fn()
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    servicioMock.crearUnidadMedida.mockReturnValue(of(unidad));
    servicioMock.actualizarUnidadMedida.mockReturnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [UnidadMedidaFormularioComponent],
      providers: [
        {
          provide: UnidadMedidaService,
          useValue: servicioMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(UnidadMedidaFormularioComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function completarFormulario(): void {
    component.formulario.setValue({
      nombre: 'Kilogramo',
      abreviatura: 'kg',
      permiteFracciones: true
    });
  }

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debe iniciar en modo creación', () => {
    expect(component.modoEdicion()).toBe(false);
  });

  it('debe iniciar con el formulario vacío', () => {
    expect(component.formulario.getRawValue()).toEqual({
      nombre: '',
      abreviatura: '',
      permiteFracciones: false
    });
  });

  it('debe requerir el nombre', () => {
    expect(
      component.formulario.controls.nombre.hasError('required')
    ).toBe(true);
  });

  it('debe requerir la abreviatura', () => {
    expect(
      component.formulario.controls.abreviatura.hasError('required')
    ).toBe(true);
  });

  it('debe impedir guardar un formulario inválido', () => {
    component.guardar();

    expect(servicioMock.crearUnidadMedida).not.toHaveBeenCalled();
    expect(component.formulario.controls.nombre.touched).toBe(true);
    expect(component.formulario.controls.abreviatura.touched).toBe(true);
  });

  it('debe rechazar campos compuestos únicamente por espacios', () => {
    component.formulario.setValue({
      nombre: '   ',
      abreviatura: '   ',
      permiteFracciones: false
    });

    component.guardar();

    expect(component.error()).toBe(
      'El nombre y la abreviatura son obligatorios.'
    );

    expect(servicioMock.crearUnidadMedida).not.toHaveBeenCalled();
  });

  it('debe eliminar espacios antes de enviar los datos', () => {
    component.formulario.setValue({
      nombre: '  Kilogramo  ',
      abreviatura: '  kg  ',
      permiteFracciones: true
    });

    component.guardar();

    expect(servicioMock.crearUnidadMedida).toHaveBeenCalledWith({
      nombre: 'Kilogramo',
      abreviatura: 'kg',
      permiteFracciones: true
    });
  });

  it('debe crear una unidad de medida', () => {
    const emitir = vi.spyOn(component.unidadCreada, 'emit');

    completarFormulario();
    component.guardar();

    expect(servicioMock.crearUnidadMedida).toHaveBeenCalledTimes(1);
    expect(emitir).toHaveBeenCalledWith(unidad);
    expect(component.guardando()).toBe(false);
  });

  it('debe permitir crear una unidad sin fracciones', () => {
    component.formulario.setValue({
      nombre: 'Caja',
      abreviatura: 'caja',
      permiteFracciones: false
    });

    component.guardar();

    expect(servicioMock.crearUnidadMedida).toHaveBeenCalledWith({
      nombre: 'Caja',
      abreviatura: 'caja',
      permiteFracciones: false
    });
  });

  it('debe activar el modo edición', () => {
    fixture.componentRef.setInput('unidadEditar', unidad);
    fixture.detectChanges();

    expect(component.modoEdicion()).toBe(true);
  });

  it('debe cargar los datos de la unidad seleccionada', () => {
    fixture.componentRef.setInput('unidadEditar', unidad);
    fixture.detectChanges();

    expect(component.formulario.getRawValue()).toEqual({
      nombre: 'Kilogramo',
      abreviatura: 'kg',
      permiteFracciones: true
    });
  });

  it('debe actualizar una unidad existente', () => {
    fixture.componentRef.setInput('unidadEditar', unidad);
    fixture.detectChanges();

    const emitir = vi.spyOn(component.unidadActualizada, 'emit');

    component.formulario.controls.nombre.setValue('Kilogramo actualizado');

    component.guardar();

    expect(servicioMock.actualizarUnidadMedida).toHaveBeenCalledWith(
      1,
      {
        nombre: 'Kilogramo actualizado',
        abreviatura: 'kg',
        permiteFracciones: true
      }
    );

    expect(emitir).toHaveBeenCalledTimes(1);
    expect(servicioMock.crearUnidadMedida).not.toHaveBeenCalled();
  });

  it('debe impedir solicitudes simultáneas', () => {
    const respuesta = new Subject<UnidadMedida>();

    servicioMock.crearUnidadMedida.mockReturnValue(respuesta);

    completarFormulario();

    component.guardar();
    component.guardar();

    expect(servicioMock.crearUnidadMedida).toHaveBeenCalledTimes(1);
    expect(component.guardando()).toBe(true);
    expect(component.formulario.disabled).toBe(true);

    respuesta.next(unidad);
    respuesta.complete();

    expect(component.guardando()).toBe(false);
    expect(component.formulario.enabled).toBe(true);
  });

  it('debe cancelar un formulario sin cambios', () => {
    const emitir = vi.spyOn(component.cerrarFormulario, 'emit');

    component.cancelar();

    expect(emitir).toHaveBeenCalledTimes(1);
  });

  it('debe confirmar la salida si existen cambios', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    const emitir = vi.spyOn(component.cerrarFormulario, 'emit');

    component.formulario.markAsDirty();

    component.cancelar();

    expect(window.confirm).toHaveBeenCalledTimes(1);
    expect(emitir).toHaveBeenCalledTimes(1);
  });

  it('debe mantener abierto el formulario si se cancela la salida', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);

    const emitir = vi.spyOn(component.cerrarFormulario, 'emit');

    component.formulario.markAsDirty();

    component.cancelar();

    expect(emitir).not.toHaveBeenCalled();
  });

  it('debe impedir cerrar el formulario mientras guarda', () => {
    const emitir = vi.spyOn(component.cerrarFormulario, 'emit');

    component.guardando.set(true);
    component.cancelar();

    expect(emitir).not.toHaveBeenCalled();
  });

  const errores = [
    {
      status: 0,
      mensaje: 'No se pudo establecer conexión con el servidor.'
    },
    {
      status: 400,
      mensaje: 'Los datos enviados no son válidos.'
    },
    {
      status: 401,
      mensaje: 'Su sesión ha expirado.'
    },
    {
      status: 403,
      mensaje: 'No tiene permisos para realizar esta operación.'
    },
    {
      status: 404,
      mensaje: 'La unidad de medida no fue encontrada.'
    },
    {
      status: 409,
      mensaje: 'Existe un conflicto con los datos ingresados.'
    },
    {
      status: 500,
      mensaje: 'Ocurrió un error inesperado. Intente nuevamente.'
    }
  ];

  it.each(errores)(
    'debe manejar correctamente el error HTTP $status',
    ({ status, mensaje }) => {
      servicioMock.crearUnidadMedida.mockReturnValue(
        throwError(() => new HttpErrorResponse({ status }))
      );

      completarFormulario();

      component.guardar();

      expect(component.error()).toBe(mensaje);
      expect(component.guardando()).toBe(false);
      expect(component.formulario.enabled).toBe(true);
    }
  );

  it('debe mostrar el mensaje de conflicto enviado por el backend', () => {
    servicioMock.crearUnidadMedida.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 409,
        error: 'Ya existe una unidad de medida con ese nombre.'
      }))
    );

    completarFormulario();

    component.guardar();

    expect(component.error()).toBe(
      'Ya existe una unidad de medida con ese nombre.'
    );
  });

  it('debe manejar la restricción al deshabilitar fracciones', () => {
    fixture.componentRef.setInput('unidadEditar', unidad);
    fixture.detectChanges();

    servicioMock.actualizarUnidadMedida.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 409,
        error: 'La unidad de medida tiene productos asociados.'
      }))
    );

    component.formulario.controls.permiteFracciones.setValue(false);

    component.guardar();

    expect(component.error()).toBe(
      'La unidad de medida tiene productos asociados.'
    );

    expect(component.guardando()).toBe(false);
    expect(component.formulario.enabled).toBe(true);
  });
  it('debería ejecutar Cancelar al presionar Escape', () => {
  const cancelar = vi
    .spyOn(component, 'cancelar')
    .mockImplementation(() => {});

  const evento = new KeyboardEvent('keydown', {
    key: 'Escape',
    bubbles: true,
    cancelable: true,
  });

  document.dispatchEvent(evento);

  expect(cancelar).toHaveBeenCalledOnce();
  expect(evento.defaultPrevented).toBe(true);

  cancelar.mockRestore();
});
});
