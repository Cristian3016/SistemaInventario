import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { ClienteFormularioComponent } from './cliente-formulario.component';
import { ClienteService } from '../../../core/services/cliente.service';
import {
  ClienteRespuesta,
  CrearClienteDto,
} from '../../../models/cliente.model';

describe('ClienteFormularioComponent', () => {
  let component: ClienteFormularioComponent;
  let fixture: ComponentFixture<ClienteFormularioComponent>;
  let clienteServiceMock: {
    crearCliente: ReturnType<typeof vi.fn>;
    actualizarCliente: ReturnType<typeof vi.fn>;
  };

  const respuestaCliente: ClienteRespuesta = {
    id: 1,
    nombreRazonSocial: 'Juan Pérez',
    tipoDocumento: 'DNI',
    numeroDocumento: '30123456',
    email: 'juan@example.com',
    telefono: '3511234567',
    direccion: 'Córdoba',
    activo: true,
    fechaCreacion: '2026-12-03T12:00:00Z',
    mensaje: 'Cliente registrado correctamente.',
  };

  const datosCliente: CrearClienteDto = {
    nombreRazonSocial: 'Juan Pérez',
    tipoDocumento: 'DNI',
    numeroDocumento: '30123456',
    email: 'juan@example.com',
    telefono: '3511234567',
    direccion: 'Córdoba',
  };

  const respuestaActualizada: ClienteRespuesta = {
    ...respuestaCliente,
    mensaje: 'Cliente actualizado correctamente.',
  };

  beforeEach(async () => {
    clienteServiceMock = {
      crearCliente: vi.fn().mockReturnValue(of(respuestaCliente)),
      actualizarCliente: vi.fn().mockReturnValue(of(respuestaActualizada)),
    };

    await TestBed.configureTestingModule({
      imports: [ClienteFormularioComponent],
      providers: [
        {
          provide: ClienteService,
          useValue: clienteServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ClienteFormularioComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  function completarFormulario(): void {
    component.formulario.patchValue({
      nombreRazonSocial: 'Juan Pérez',
      tipoDocumento: 'DNI',
      numeroDocumento: '30123456',
      email: 'juan@example.com',
      telefono: '3511234567',
      direccion: 'Córdoba',
    });
  }

  function iniciarEdicion(activo = true): void {
    fixture.destroy();

    fixture = TestBed.createComponent(ClienteFormularioComponent);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('cliente', {
      ...respuestaCliente,
      activo,
    });

    fixture.detectChanges();
  }

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debe iniciar con el formulario vacío', () => {
    expect(component.formulario.getRawValue()).toEqual({
      nombreRazonSocial: '',
      tipoDocumento: '',
      numeroDocumento: '',
      email: '',
      telefono: '',
      direccion: '',
    });
  });

  it('debe requerir el nombre o razón social', () => {
    expect(
      component.campos.nombreRazonSocial.hasError('required'),
    ).toBe(true);
  });

  it('debe rechazar un nombre compuesto por espacios', () => {
    component.campos.nombreRazonSocial.setValue('   ');

    expect(
      component.campos.nombreRazonSocial.hasError('nombreVacio'),
    ).toBe(true);
  });

  it('debe rechazar nombres mayores a 200 caracteres', () => {
    component.campos.nombreRazonSocial.setValue('A'.repeat(201));

    expect(
      component.campos.nombreRazonSocial.hasError('maxlength'),
    ).toBe(true);
  });

  it('debe aceptar un cliente sin documento', () => {
    component.campos.nombreRazonSocial.setValue('Cliente ocasional');

    expect(component.formulario.valid).toBe(true);
  });

  it('debe rechazar un tipo de documento sin número', () => {
    component.formulario.patchValue({
      tipoDocumento: 'DNI',
      numeroDocumento: '',
    });

    expect(
      component.formulario.hasError('documentoIncompleto'),
    ).toBe(true);
  });

  it('debe rechazar un número de documento sin tipo', () => {
    component.formulario.patchValue({
      tipoDocumento: '',
      numeroDocumento: '30123456',
    });

    expect(
      component.formulario.hasError('documentoIncompleto'),
    ).toBe(true);
  });

  it('debe rechazar tipos de documento desconocidos', () => {
    component.formulario.patchValue({
      tipoDocumento: 'PASAPORTE',
      numeroDocumento: '30123456',
    });

    expect(
      component.formulario.hasError('tipoDocumentoInvalido'),
    ).toBe(true);
  });

  it('debe rechazar documentos con letras', () => {
    component.formulario.patchValue({
      tipoDocumento: 'DNI',
      numeroDocumento: '30ABC456',
    });

    expect(
      component.formulario.hasError('documentoNoNumerico'),
    ).toBe(true);
  });

  it('debe rechazar documentos con puntos o guiones', () => {
    component.formulario.patchValue({
      tipoDocumento: 'DNI',
      numeroDocumento: '30.123.456',
    });

    expect(
      component.formulario.hasError('documentoNoNumerico'),
    ).toBe(true);
  });

  it('debe aceptar un DNI de 7 dígitos', () => {
    component.formulario.patchValue({
      nombreRazonSocial: 'Juan Pérez',
      tipoDocumento: 'DNI',
      numeroDocumento: '1234567',
    });

    expect(component.formulario.valid).toBe(true);
  });

  it('debe aceptar un DNI de 8 dígitos', () => {
    completarFormulario();

    expect(component.formulario.valid).toBe(true);
  });

  it('debe rechazar un DNI menor a 7 dígitos', () => {
    component.formulario.patchValue({
      tipoDocumento: 'DNI',
      numeroDocumento: '123456',
    });

    expect(
      component.formulario.hasError('dniInvalido'),
    ).toBe(true);
  });

  it('debe rechazar un DNI mayor a 8 dígitos', () => {
    component.formulario.patchValue({
      tipoDocumento: 'DNI',
      numeroDocumento: '123456789',
    });

    expect(
      component.formulario.hasError('dniInvalido'),
    ).toBe(true);
  });

  it('debe aceptar un CUIT válido', () => {
    component.formulario.patchValue({
      nombreRazonSocial: 'Cliente de prueba',
      tipoDocumento: 'CUIT',
      numeroDocumento: '20301234563',
    });

    expect(component.formulario.valid).toBe(true);
  });

  it('debe rechazar un CUIT con longitud incorrecta', () => {
    component.formulario.patchValue({
      tipoDocumento: 'CUIT',
      numeroDocumento: '2030123456',
    });

    expect(
      component.formulario.hasError('cuitInvalido'),
    ).toBe(true);
  });

  it('debe rechazar un CUIT con dígito verificador inválido', () => {
    component.formulario.patchValue({
      tipoDocumento: 'CUIT',
      numeroDocumento: '20301234560',
    });

    expect(
      component.formulario.hasError('cuitVerificadorInvalido'),
    ).toBe(true);
  });

  it('debe aceptar un correo electrónico válido', () => {
    component.campos.email.setValue('juan@example.com');

    expect(component.campos.email.valid).toBe(true);
  });

  it('debe rechazar un correo electrónico inválido', () => {
    component.campos.email.setValue('correo-invalido');

    expect(component.campos.email.invalid).toBe(true);
  });

  it('debe rechazar un correo sin dominio completo', () => {
    component.campos.email.setValue('juan@correo');

    expect(
      component.campos.email.hasError('emailInvalido'),
    ).toBe(true);
  });

  it('debe rechazar un correo mayor a 254 caracteres', () => {
    component.campos.email.setValue(
      `${'a'.repeat(250)}@example.com`,
    );

    expect(
      component.campos.email.hasError('maxlength'),
    ).toBe(true);
  });

  it('debe rechazar teléfonos mayores a 30 caracteres', () => {
    component.campos.telefono.setValue('1'.repeat(31));

    expect(
      component.campos.telefono.hasError('maxlength'),
    ).toBe(true);
  });

  it('debe rechazar direcciones mayores a 250 caracteres', () => {
    component.campos.direccion.setValue('A'.repeat(251));

    expect(
      component.campos.direccion.hasError('maxlength'),
    ).toBe(true);
  });

  it('debe impedir el registro de un formulario inválido', () => {
    component.guardarCliente();

    expect(clienteServiceMock.crearCliente).not.toHaveBeenCalled();
    expect(component.submitted()).toBe(true);
    expect(component.campos.nombreRazonSocial.touched).toBe(true);
  });

  it('debe registrar un cliente correctamente', () => {
    completarFormulario();

    component.guardarCliente();

    expect(clienteServiceMock.crearCliente).toHaveBeenCalledWith(
      datosCliente,
    );

    expect(component.isSaving()).toBe(false);
  });

  it('debe emitir el cliente registrado', () => {
    const emitSpy = vi.spyOn(component.clienteGuardado, 'emit');

    completarFormulario();
    component.guardarCliente();

    expect(emitSpy).toHaveBeenCalledWith(respuestaCliente);
  });

  it('debe convertir los campos opcionales vacíos en null', () => {
    component.campos.nombreRazonSocial.setValue('Cliente ocasional');

    component.guardarCliente();

    expect(clienteServiceMock.crearCliente).toHaveBeenCalledWith({
      nombreRazonSocial: 'Cliente ocasional',
      tipoDocumento: null,
      numeroDocumento: null,
      email: null,
      telefono: null,
      direccion: null,
    });
  });

  it('debe eliminar espacios innecesarios de los datos', () => {
    completarFormulario();

    component.formulario.patchValue({
      nombreRazonSocial: '  Juan Pérez  ',
      numeroDocumento: ' 30123456 ',
      telefono: ' 3511234567 ',
      direccion: ' Córdoba ',
    });

    component.guardarCliente();

    expect(clienteServiceMock.crearCliente).toHaveBeenCalledWith(
      datosCliente,
    );
  });

  it('debe indicar cuando se está registrando un cliente', () => {
    const solicitud = new Subject<ClienteRespuesta>();

    clienteServiceMock.crearCliente.mockReturnValue(solicitud);

    completarFormulario();
    component.guardarCliente();

    expect(component.isSaving()).toBe(true);

    solicitud.next(respuestaCliente);
    solicitud.complete();

    expect(component.isSaving()).toBe(false);
  });

  it('debe impedir registros simultáneos', () => {
    const solicitud = new Subject<ClienteRespuesta>();

    clienteServiceMock.crearCliente.mockReturnValue(solicitud);

    completarFormulario();

    component.guardarCliente();
    component.guardarCliente();

    expect(clienteServiceMock.crearCliente).toHaveBeenCalledTimes(1);

    solicitud.next(respuestaCliente);
    solicitud.complete();
  });

  it('debe emitir el evento al cancelar', () => {
    const emitSpy = vi.spyOn(component.cancelar, 'emit');

    component.cancelarFormulario();

    expect(emitSpy).toHaveBeenCalledTimes(1);
  });

  it('debe impedir cancelar mientras se registra un cliente', () => {
    const emitSpy = vi.spyOn(component.cancelar, 'emit');

    component.isSaving.set(true);
    component.cancelarFormulario();

    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('debe manejar errores de conexión', () => {
    clienteServiceMock.crearCliente.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 0 })),
    );

    completarFormulario();
    component.guardarCliente();

    expect(component.errorMessage()).toBe(
      'No se pudo establecer conexión con el servidor.',
    );

    expect(component.isSaving()).toBe(false);
  });

  it('debe manejar el error 400 del backend', () => {
    const mensaje = 'Los datos ingresados no son válidos.';

    clienteServiceMock.crearCliente.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: mensaje,
          }),
      ),
    );

    completarFormulario();
    component.guardarCliente();

    expect(component.errorMessage()).toBe(mensaje);
  });

  it('debe manejar el error 401', () => {
    clienteServiceMock.crearCliente.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 401 })),
    );

    completarFormulario();
    component.guardarCliente();

    expect(component.errorMessage()).toBe(
      'Tu sesión ha expirado.',
    );
  });

  it('debe manejar el error 403', () => {
    clienteServiceMock.crearCliente.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 403 })),
    );

    completarFormulario();
    component.guardarCliente();

    expect(component.errorMessage()).toBe(
      'No tenés permisos para registrar clientes.',
    );
  });

  it('debe manejar el error 409 por documento duplicado', () => {
    const mensaje =
      'Ya existe un cliente registrado con ese documento.';

    clienteServiceMock.crearCliente.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: mensaje,
          }),
      ),
    );

    completarFormulario();
    component.guardarCliente();

    expect(component.errorMessage()).toBe(mensaje);
    expect(component.isSaving()).toBe(false);
  });

  it('debe manejar el error 429', () => {
    clienteServiceMock.crearCliente.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 429 })),
    );

    completarFormulario();
    component.guardarCliente();

    expect(component.errorMessage()).toBe(
      'Demasiadas solicitudes. Intentá nuevamente más tarde.',
    );
  });

  it('debe manejar el error 500', () => {
    clienteServiceMock.crearCliente.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );

    completarFormulario();
    component.guardarCliente();

    expect(component.errorMessage()).toBe(
      'Ocurrió un error interno en el servidor.',
    );
  });

  it('debe cerrar el mensaje de error', () => {
    component.errorMessage.set('Error de prueba');

    component.cerrarMensajeError();

    expect(component.errorMessage()).toBe('');
  });

  it('debe mostrar el título del formulario', () => {
    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.querySelector('h2')?.textContent?.trim()).toBe(
      'Nuevo cliente',
    );
  });

  it('debe mostrar el error del nombre obligatorio', () => {
    component.guardarCliente();

    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.textContent).toContain(
      'El nombre o razón social es obligatorio.',
    );
  });

  it('debe mostrar el error de documento incompleto', () => {
    component.formulario.patchValue({
      nombreRazonSocial: 'Juan Pérez',
      tipoDocumento: 'DNI',
      numeroDocumento: '',
    });

    component.guardarCliente();

    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.textContent).toContain(
      'Debés proporcionar el tipo y el número de documento juntos.',
    );
  });

  it('debe deshabilitar el botón de registro durante una solicitud', () => {
    component.isSaving.set(true);

    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    const boton = elemento.querySelector(
      'button[type="submit"]',
    ) as HTMLButtonElement;

    expect(boton.disabled).toBe(true);
    expect(boton.textContent).toContain('Registrando...');
  });

  it('debe iniciar en modo registro cuando no recibe un cliente', () => {
    expect(component.cliente()).toBeNull();
    expect(component.modoEdicion()).toBe(false);
    expect(component.titulo()).toBe('Nuevo cliente');
    expect(component.textoBoton()).toBe('Registrar cliente');
  });

  it('debe reconocer el modo edición', () => {
    iniciarEdicion();

    expect(component.modoEdicion()).toBe(true);
  });

  it('debe cargar los datos del cliente seleccionado', () => {
    iniciarEdicion();

    expect(component.formulario.getRawValue()).toEqual(datosCliente);
  });

  it('debe mostrar el título Editar cliente', () => {
    iniciarEdicion();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.querySelector('h2')?.textContent?.trim()).toBe(
      'Editar cliente',
    );
  });

  it('debe mostrar el botón Guardar cambios', () => {
    iniciarEdicion();

    const elemento = fixture.nativeElement as HTMLElement;

    const boton = elemento.querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    )!;

    expect(boton.textContent).toContain('Guardar cambios');
  });

  it('debe actualizar el cliente mediante el servicio', () => {
    iniciarEdicion();

    component.campos.telefono.setValue('3515559999');
    component.guardarCliente();

    expect(clienteServiceMock.actualizarCliente).toHaveBeenCalledWith(
      respuestaCliente.id,
      {
        ...datosCliente,
        telefono: '3515559999',
      },
    );

    expect(clienteServiceMock.crearCliente).not.toHaveBeenCalled();
    expect(component.isSaving()).toBe(false);
  });

  it('debe emitir la respuesta de actualización', () => {
    iniciarEdicion();

    const emitSpy = vi.spyOn(component.clienteGuardado, 'emit');

    component.guardarCliente();

    expect(emitSpy).toHaveBeenCalledWith(respuestaActualizada);
  });

  it('debe impedir actualizar un formulario inválido', () => {
    iniciarEdicion();

    component.campos.nombreRazonSocial.setValue('');
    component.guardarCliente();

    expect(clienteServiceMock.actualizarCliente).not.toHaveBeenCalled();
    expect(component.submitted()).toBe(true);
    expect(component.campos.nombreRazonSocial.touched).toBe(true);
  });

  it('debe impedir actualizar un cliente inactivo', () => {
    iniciarEdicion(false);

    component.guardarCliente();

    expect(clienteServiceMock.actualizarCliente).not.toHaveBeenCalled();
    expect(clienteServiceMock.crearCliente).not.toHaveBeenCalled();

    expect(component.errorMessage()).toBe(
      'No se puede modificar un cliente inactivo. Primero debes activarlo.',
    );
  });

  it('debe manejar el error 404 al actualizar', () => {
    iniciarEdicion();

    clienteServiceMock.actualizarCliente.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 404 })),
    );

    component.guardarCliente();

    expect(component.errorMessage()).toBe('Cliente no encontrado.');
    expect(component.isSaving()).toBe(false);
  });

  it('debe manejar el error 403 al actualizar', () => {
    iniciarEdicion();

    clienteServiceMock.actualizarCliente.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 403 })),
    );

    component.guardarCliente();

    expect(component.errorMessage()).toBe(
      'No tenés permisos para modificar clientes.',
    );

    expect(component.isSaving()).toBe(false);
  });

  it('debe manejar documentos duplicados durante la edición', () => {
    iniciarEdicion();

    const mensaje =
      'Ya existe un cliente registrado con ese documento.';

    clienteServiceMock.actualizarCliente.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: mensaje,
          }),
      ),
    );

    component.campos.numeroDocumento.setValue('35482719');
    component.guardarCliente();

    expect(component.errorMessage()).toBe(mensaje);
    expect(component.campos.numeroDocumento.value).toBe('35482719');
    expect(component.isSaving()).toBe(false);
  });

  it('debe impedir actualizaciones simultáneas', () => {
    iniciarEdicion();

    const solicitud = new Subject<ClienteRespuesta>();

    clienteServiceMock.actualizarCliente.mockReturnValue(solicitud);

    component.guardarCliente();
    component.guardarCliente();

    expect(clienteServiceMock.actualizarCliente).toHaveBeenCalledTimes(1);
    expect(component.isSaving()).toBe(true);

    solicitud.next(respuestaActualizada);
    solicitud.complete();

    expect(component.isSaving()).toBe(false);
  });

  it('debe mostrar Guardando mientras se actualiza el cliente', () => {
    iniciarEdicion();

    const solicitud = new Subject<ClienteRespuesta>();

    clienteServiceMock.actualizarCliente.mockReturnValue(solicitud);

    component.guardarCliente();
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    const boton = elemento.querySelector<HTMLButtonElement>(
      'button[type="submit"]',
    )!;

    expect(boton.disabled).toBe(true);
    expect(boton.textContent).toContain('Guardando...');

    solicitud.next(respuestaActualizada);
    solicitud.complete();

    fixture.detectChanges();

    expect(boton.disabled).toBe(false);
    expect(boton.textContent).toContain('Guardar cambios');
  });

  it('no debe mostrar el botón X superior del formulario', () => {
    iniciarEdicion();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(
      elemento.querySelector(
        '.formulario-header button[aria-label="Cerrar formulario"]',
      ),
    ).toBeNull();

    expect(
      elemento.querySelector('.formulario-footer .btn-secondary')
        ?.textContent?.trim(),
    ).toBe('Cancelar');
  });
});