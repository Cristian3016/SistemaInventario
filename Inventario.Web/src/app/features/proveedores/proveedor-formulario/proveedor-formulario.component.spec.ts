import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError, Subject } from 'rxjs';
import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi
} from 'vitest';

import { ProveedorFormularioComponent } from './proveedor-formulario.component';
import { ProveedorService } from '../../../core/services/proveedor.service';
import { Proveedor } from '../../../models/proveedor.model';

describe('ProveedorFormularioComponent', () => {
  let component: ProveedorFormularioComponent;
  let fixture: ComponentFixture<ProveedorFormularioComponent>;

  const proveedor: Proveedor = {
    id: 1,
    razonSocial: 'Distribuidora Industrial SRL',
    nombreFantasia: 'Industrial',
    cuit: '30712345671',
    email: 'ventas@example.com',
    telefono: '3511234567',
    direccion: 'Córdoba',
    contacto: 'Juan Pérez',
    activo: true,
    fechaCreacion: '2026-12-03T00:00:00Z'
  };

  const proveedorServiceMock = {
    crearProveedor: vi.fn(),
    actualizarProveedor: vi.fn()
  };

  function completarFormulario(): void {
    component.formulario.setValue({
      razonSocial: proveedor.razonSocial,
      nombreFantasia: proveedor.nombreFantasia,
      cuit: proveedor.cuit ?? '',
      email: proveedor.email ?? '',
      telefono: proveedor.telefono ?? '',
      direccion: proveedor.direccion ?? '',
      contacto: proveedor.contacto ?? ''
    });
  }

  beforeEach(async () => {
    vi.resetAllMocks();

    proveedorServiceMock.crearProveedor.mockReturnValue(
      of(proveedor)
    );

    proveedorServiceMock.actualizarProveedor.mockReturnValue(
      of(undefined)
    );

    await TestBed.configureTestingModule({
      imports: [ProveedorFormularioComponent],
      providers: [
        {
          provide: ProveedorService,
          useValue: proveedorServiceMock
        }
      ]
    })
      .overrideComponent(ProveedorFormularioComponent, {
        set: {
          template: ''
        }
      })
      .compileComponents();

    fixture = TestBed.createComponent(
      ProveedorFormularioComponent
    );

    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('debería crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debería iniciar en modo creación', () => {
    expect(component.modoEdicion()).toBe(false);
  });

  it('debería iniciar con el formulario vacío', () => {
    expect(component.formulario.controls.razonSocial.value)
      .toBe('');

    expect(component.formulario.controls.cuit.value)
      .toBe('');
  });

  it('debería exigir la razón social', () => {
    expect(
      component.formulario.controls.razonSocial
        .hasError('required')
    ).toBe(true);
  });

  it('debería rechazar una razón social mayor a 200 caracteres', () => {
    component.formulario.controls.razonSocial.setValue(
      'A'.repeat(201)
    );

    expect(
      component.formulario.controls.razonSocial
        .hasError('maxlength')
    ).toBe(true);
  });

  it('debería rechazar un nombre de fantasía mayor a 200 caracteres', () => {
    component.formulario.controls.nombreFantasia.setValue(
      'A'.repeat(201)
    );

    expect(
      component.formulario.controls.nombreFantasia
        .hasError('maxlength')
    ).toBe(true);
  });

  it('debería permitir un CUIT vacío', () => {
    component.formulario.controls.cuit.setValue('');

    expect(component.formulario.controls.cuit.valid)
      .toBe(true);
  });

  it('debería aceptar un CUIT válido', () => {
    component.formulario.controls.cuit.setValue(
      '30712345671'
    );

    expect(component.formulario.controls.cuit.valid)
      .toBe(true);
  });

  it('debería rechazar un CUIT con menos de once dígitos', () => {
    component.formulario.controls.cuit.setValue(
      '1234567890'
    );

    expect(
      component.formulario.controls.cuit
        .hasError('formatoCuit')
    ).toBe(true);
  });

  it('debería rechazar un CUIT con letras', () => {
    component.formulario.controls.cuit.setValue(
      '3071234567A'
    );

    expect(
      component.formulario.controls.cuit
        .hasError('formatoCuit')
    ).toBe(true);
  });

  it('debería rechazar un CUIT con guiones', () => {
    component.formulario.controls.cuit.setValue(
      '30-71234567-1'
    );

    expect(
      component.formulario.controls.cuit
        .hasError('formatoCuit')
    ).toBe(true);
  });

  it('debería rechazar un dígito verificador incorrecto', () => {
    component.formulario.controls.cuit.setValue(
      '30712345672'
    );

    expect(
      component.formulario.controls.cuit
        .hasError('cuitInvalido')
    ).toBe(true);
  });

  it('debería permitir un correo electrónico vacío', () => {
    component.formulario.controls.email.setValue('');

    expect(component.formulario.controls.email.valid)
      .toBe(true);
  });

  it('debería aceptar un correo electrónico válido', () => {
    component.formulario.controls.email.setValue(
      'ventas@example.com'
    );

    expect(component.formulario.controls.email.valid)
      .toBe(true);
  });

  it('debería rechazar un correo electrónico inválido', () => {
    component.formulario.controls.email.setValue(
      'correo-invalido'
    );

    expect(
      component.formulario.controls.email
        .hasError('email')
    ).toBe(true);
  });

  it('debería exigir un dominio de correo válido', () => {
    component.formulario.controls.email.setValue(
      'ventas@empresa'
    );

    expect(
      component.formulario.controls.email
        .hasError('dominioEmail')
    ).toBe(true);
  });

  it('debería rechazar un correo mayor a 254 caracteres', () => {
    component.formulario.controls.email.setValue(
      `${'a'.repeat(255)}@example.com`
    );

    expect(
      component.formulario.controls.email
        .hasError('maxlength')
    ).toBe(true);
  });

  it('debería limitar el teléfono a 30 caracteres', () => {
    component.formulario.controls.telefono.setValue(
      '1'.repeat(31)
    );

    expect(
      component.formulario.controls.telefono
        .hasError('maxlength')
    ).toBe(true);
  });

  it('debería limitar la dirección a 250 caracteres', () => {
    component.formulario.controls.direccion.setValue(
      'A'.repeat(251)
    );

    expect(
      component.formulario.controls.direccion
        .hasError('maxlength')
    ).toBe(true);
  });

  it('debería limitar el contacto a 150 caracteres', () => {
    component.formulario.controls.contacto.setValue(
      'A'.repeat(151)
    );

    expect(
      component.formulario.controls.contacto
        .hasError('maxlength')
    ).toBe(true);
  });

  it('debería impedir guardar un formulario inválido', () => {
    component.guardar();

    expect(
      proveedorServiceMock.crearProveedor
    ).not.toHaveBeenCalled();
  });

  it('debería marcar los campos como tocados al guardar', () => {
    component.guardar();

    expect(
      component.formulario.controls.razonSocial.touched
    ).toBe(true);
  });

  it('debería rechazar una razón social con espacios solamente', () => {
    component.formulario.controls.razonSocial.setValue(
      '   '
    );

    component.guardar();

    expect(component.error()).toBe(
      'La razón social es obligatoria.'
    );

    expect(
      proveedorServiceMock.crearProveedor
    ).not.toHaveBeenCalled();
  });

  it('debería crear un proveedor correctamente', () => {
    completarFormulario();

    const emitSpy = vi.spyOn(
      component.proveedorCreado,
      'emit'
    );

    component.guardar();

    expect(
      proveedorServiceMock.crearProveedor
    ).toHaveBeenCalledWith({
      razonSocial: proveedor.razonSocial,
      nombreFantasia: proveedor.nombreFantasia,
      cuit: proveedor.cuit,
      email: proveedor.email,
      telefono: proveedor.telefono,
      direccion: proveedor.direccion,
      contacto: proveedor.contacto
    });

    expect(emitSpy).toHaveBeenCalledWith(proveedor);
    expect(component.guardando()).toBe(false);
  });

  it('debería eliminar espacios externos antes de guardar', () => {
    component.formulario.controls.razonSocial.setValue(
      '  Distribuidora Industrial  '
    );

    component.formulario.controls.nombreFantasia.setValue(
      '  Industrial  '
    );

    component.guardar();

    expect(
      proveedorServiceMock.crearProveedor
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        razonSocial: 'Distribuidora Industrial',
        nombreFantasia: 'Industrial'
      })
    );
  });

  it('debería convertir los campos opcionales vacíos en null', () => {
    component.formulario.controls.razonSocial.setValue(
      'Proveedor de prueba'
    );

    component.guardar();

    expect(
      proveedorServiceMock.crearProveedor
    ).toHaveBeenCalledWith({
      razonSocial: 'Proveedor de prueba',
      nombreFantasia: '',
      cuit: null,
      email: null,
      telefono: null,
      direccion: null,
      contacto: null
    });
  });

  it('debería cargar los datos en modo edición', () => {
    fixture.componentRef.setInput(
      'proveedorEditar',
      proveedor
    );

    fixture.detectChanges();

    expect(component.modoEdicion()).toBe(true);

    expect(
      component.formulario.controls.razonSocial.value
    ).toBe(proveedor.razonSocial);

    expect(
      component.formulario.controls.cuit.value
    ).toBe(proveedor.cuit);
  });

  it('debería actualizar un proveedor correctamente', () => {
    fixture.componentRef.setInput(
      'proveedorEditar',
      proveedor
    );

    fixture.detectChanges();

    component.formulario.controls.telefono.setValue(
      '3519876543'
    );

    const emitSpy = vi.spyOn(
      component.proveedorActualizado,
      'emit'
    );

    component.guardar();

    expect(
      proveedorServiceMock.actualizarProveedor
    ).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        telefono: '3519876543'
      })
    );

    expect(emitSpy).toHaveBeenCalledTimes(1);

    expect(
      proveedorServiceMock.crearProveedor
    ).not.toHaveBeenCalled();
  });

  it('debería impedir modificar un proveedor inactivo', () => {
    fixture.componentRef.setInput(
      'proveedorEditar',
      {
        ...proveedor,
        activo: false
      }
    );

    fixture.detectChanges();

    component.guardar();

    expect(
      proveedorServiceMock.actualizarProveedor
    ).not.toHaveBeenCalled();

    expect(component.error()).toBe(
      'No se puede modificar un proveedor inactivo.'
    );
  });

  it('debería manejar un conflicto por CUIT duplicado', () => {
    completarFormulario();

    proveedorServiceMock.crearProveedor.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 409,
        error: 'El CUIT ya está registrado.'
      }))
    );

    component.guardar();

    expect(component.error()).toBe(
      'El CUIT ya está registrado.'
    );

    expect(component.guardando()).toBe(false);
    expect(component.formulario.enabled).toBe(true);
  });

  it('debería manejar errores de validación del servidor', () => {
    completarFormulario();

    proveedorServiceMock.crearProveedor.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 400,
        error: 'Los datos del proveedor no son válidos.'
      }))
    );

    component.guardar();

    expect(component.error()).toBe(
      'Los datos del proveedor no son válidos.'
    );
  });

  it('debería manejar una sesión expirada', () => {
    completarFormulario();

    proveedorServiceMock.crearProveedor.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 401
      }))
    );

    component.guardar();

    expect(component.error()).toBe(
      'Su sesión ha expirado.'
    );
  });

  it('debería manejar errores de permisos', () => {
    completarFormulario();

    proveedorServiceMock.crearProveedor.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 403
      }))
    );

    component.guardar();

    expect(component.error()).toBe(
      'No tiene permisos para realizar esta operación.'
    );
  });

  it('debería manejar errores de conexión', () => {
    completarFormulario();

    proveedorServiceMock.crearProveedor.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 0
      }))
    );

    component.guardar();

    expect(component.error()).toBe(
      'No se pudo establecer conexión con el servidor.'
    );
  });

  it('debería impedir solicitudes simultáneas', () => {
    completarFormulario();

    const solicitud = new Subject<Proveedor>();

    proveedorServiceMock.crearProveedor.mockReturnValue(
      solicitud.asObservable()
    );

    component.guardar();
    component.guardar();

    expect(
      proveedorServiceMock.crearProveedor
    ).toHaveBeenCalledTimes(1);

    expect(component.guardando()).toBe(true);
    expect(component.formulario.disabled).toBe(true);

    solicitud.next(proveedor);
    solicitud.complete();

    expect(component.guardando()).toBe(false);
    expect(component.formulario.enabled).toBe(true);
  });

  it('debería cerrar el formulario sin cambios', () => {
    const emitSpy = vi.spyOn(
      component.cerrarFormulario,
      'emit'
    );

    component.cancelar();

    expect(emitSpy).toHaveBeenCalledTimes(1);
  });

  it('debería confirmar la salida si hay cambios sin guardar', () => {
    const confirmSpy = vi.spyOn(
      window,
      'confirm'
    ).mockReturnValue(true);

    const emitSpy = vi.spyOn(
      component.cerrarFormulario,
      'emit'
    );

    component.formulario.markAsDirty();

    component.cancelar();

    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(emitSpy).toHaveBeenCalledTimes(1);
  });

  it('debería permanecer abierto si se cancela la confirmación', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);

    const emitSpy = vi.spyOn(
      component.cerrarFormulario,
      'emit'
    );

    component.formulario.markAsDirty();

    component.cancelar();

    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('debería impedir cerrar el formulario mientras guarda', () => {
    component.guardando.set(true);

    const emitSpy = vi.spyOn(
      component.cerrarFormulario,
      'emit'
    );

    component.cancelar();

    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('debería ocultar errores de campos no tocados', () => {
    expect(
      component.obtenerErrorCampo('razonSocial')
    ).toBeNull();
  });

  it('debería mostrar el mensaje de campo obligatorio', () => {
    component.formulario.controls.razonSocial.markAsTouched();

    expect(
      component.obtenerErrorCampo('razonSocial')
    ).toBe('Este campo es obligatorio.');
  });

  it('debería mostrar el mensaje de CUIT inválido', () => {
    component.formulario.controls.cuit.setValue(
      '30712345672'
    );

    component.formulario.controls.cuit.markAsTouched();

    expect(
      component.obtenerErrorCampo('cuit')
    ).toBe(
      'El CUIT ingresado tiene un dígito verificador inválido.'
    );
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