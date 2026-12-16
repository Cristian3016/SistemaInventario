import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { VentaFormularioComponent } from './venta-formulario.component';
import { VentaService } from '../../../core/services/venta.service';
import { AuthService } from '../../../core/services/auth.service';

import {
  ClienteVenta,
  CrearVentaResponse,
} from '../../../models/venta.model';

describe('VentaFormularioComponent', () => {
  let component: VentaFormularioComponent;
  let fixture: ComponentFixture<VentaFormularioComponent>;

  const permisoGestionar = signal(true);

  const clientesMock: ClienteVenta[] = [
    {
      id: 2,
      nombreRazonSocial: 'Carlos Rodríguez',
      numeroDocumento: '35482719',
    },
    {
      id: 1,
      nombreRazonSocial: 'Juan Pérez',
      numeroDocumento: '30123456',
    },
    {
      id: 3,
      nombreRazonSocial: 'Cliente ocasional',
      numeroDocumento: null,
    },
  ];

  const respuestaMock: CrearVentaResponse = {
    mensaje: 'Venta registrada correctamente.',
    id: 1,
    clienteId: null,
    cliente: 'Consumidor final',
    fechaVenta: '2026-12-09T15:00:00Z',
    numeroComprobante: null,
    estado: 'Borrador',
    total: 0,
  };

  const ventaServiceMock = {
    getClientesVenta: vi.fn(),
    crearVenta: vi.fn(),
  };

  const authServiceMock = {
    hasPermission: vi.fn(
      (codigo: string) =>
        codigo === 'VENTAS_GESTIONAR' &&
        permisoGestionar(),
    ),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    permisoGestionar.set(true);

    ventaServiceMock.getClientesVenta.mockReturnValue(
      of(clientesMock),
    );

    ventaServiceMock.crearVenta.mockReturnValue(
      of(respuestaMock),
    );

    await TestBed.configureTestingModule({
      imports: [VentaFormularioComponent],
      providers: [
        {
          provide: VentaService,
          useValue: ventaServiceMock,
        },
        {
          provide: AuthService,
          useValue: authServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(
      VentaFormularioComponent,
    );

    component = fixture.componentInstance;
  });

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debe cargar los clientes al inicializar', () => {
    fixture.detectChanges();

    expect(
      ventaServiceMock.getClientesVenta,
    ).toHaveBeenCalledTimes(1);

    expect(component.clientes()).toEqual(clientesMock);
  });

  it('debe finalizar la carga de clientes', () => {
    fixture.detectChanges();

    expect(component.isLoading()).toBe(false);
    expect(component.errorCarga()).toBe(false);
  });

  it('debe seleccionar consumidor final inicialmente', () => {
    fixture.detectChanges();

    expect(component.clienteId()).toBeNull();
    expect(component.clienteSeleccionado()).toBeNull();
  });

  it('debe iniciar con el comprobante vacío', () => {
    expect(component.numeroComprobante()).toBe('');
  });

  it('debe iniciar sin cambios pendientes', () => {
    expect(component.hayCambios()).toBe(false);
  });

  it('debe permitir guardar una venta a consumidor final', () => {
    fixture.detectChanges();

    expect(component.puedeGuardar()).toBe(true);
  });

  it('debe seleccionar un cliente registrado', () => {
    fixture.detectChanges();

    component.cambiarCliente(2);

    expect(component.clienteId()).toBe(2);
    expect(component.clienteSeleccionado()).toEqual(
      clientesMock[0],
    );
  });

  it('debe admitir clientes sin número de documento', () => {
    fixture.detectChanges();

    component.cambiarCliente(3);

    expect(component.clienteValido()).toBe(true);
    expect(
      component.clienteSeleccionado()?.numeroDocumento,
    ).toBeNull();
  });

  it('debe permitir volver a consumidor final', () => {
    fixture.detectChanges();

    component.cambiarCliente(2);
    component.cambiarCliente(null);

    expect(component.clienteId()).toBeNull();
    expect(component.clienteSeleccionado()).toBeNull();
    expect(component.clienteValido()).toBe(true);
  });

  it('debe admitir una lista vacía de clientes', () => {
    ventaServiceMock.getClientesVenta.mockReturnValue(
      of([]),
    );

    fixture.detectChanges();

    expect(component.clientes()).toEqual([]);
    expect(component.puedeGuardar()).toBe(true);
  });

  it.each([
    0,
    -1,
    1.5,
    999,
    NaN,
    Infinity,
    Number.MAX_SAFE_INTEGER + 1,
  ])(
    'debe rechazar un cliente inválido: %s',
    id => {
      fixture.detectChanges();

      component.cambiarCliente(id);

      expect(component.clienteValido()).toBe(false);
      expect(component.puedeGuardar()).toBe(false);
    },
  );

  it('debe actualizar el número de comprobante', () => {
    component.actualizarComprobante('V-0001');

    expect(component.numeroComprobante()).toBe(
      'V-0001',
    );
  });

  it.each([
    '',
    ' ',
    'V-0001',
    'A'.repeat(100),
  ])(
    'debe admitir un comprobante válido',
    comprobante => {
      fixture.detectChanges();

      component.actualizarComprobante(comprobante);

      expect(component.comprobanteValido()).toBe(true);
      expect(component.puedeGuardar()).toBe(true);
    },
  );

  it.each([101, 150, 200])(
    'debe rechazar un comprobante de %s caracteres',
    longitud => {
      fixture.detectChanges();

      component.actualizarComprobante(
        'A'.repeat(longitud),
      );

      expect(component.comprobanteValido()).toBe(false);
      expect(component.puedeGuardar()).toBe(false);
    },
  );

  it('debe detectar cambios al seleccionar un cliente', () => {
    fixture.detectChanges();

    component.cambiarCliente(2);

    expect(component.hayCambios()).toBe(true);
  });

  it('debe detectar cambios al ingresar un comprobante', () => {
    component.actualizarComprobante('V-0001');

    expect(component.hayCambios()).toBe(true);
  });

  it('debe ignorar comprobantes compuestos por espacios', () => {
    component.actualizarComprobante('   ');

    expect(component.hayCambios()).toBe(false);
  });

  it('debe dejar de detectar cambios al restaurar los datos iniciales', () => {
    fixture.detectChanges();

    component.cambiarCliente(2);
    component.actualizarComprobante('V-0001');

    component.cambiarCliente(null);
    component.actualizarComprobante('');

    expect(component.hayCambios()).toBe(false);
  });

  it('debe crear una venta a consumidor final', () => {
    fixture.detectChanges();

    component.guardarVenta();

    expect(
      ventaServiceMock.crearVenta,
    ).toHaveBeenCalledWith({
      clienteId: null,
      numeroComprobante: null,
    });
  });

  it('debe crear una venta con cliente registrado', () => {
    fixture.detectChanges();

    component.cambiarCliente(2);
    component.guardarVenta();

    expect(
      ventaServiceMock.crearVenta,
    ).toHaveBeenCalledWith({
      clienteId: 2,
      numeroComprobante: null,
    });
  });

  it('debe crear una venta con comprobante', () => {
    fixture.detectChanges();

    component.actualizarComprobante('V-0001');
    component.guardarVenta();

    expect(
      ventaServiceMock.crearVenta,
    ).toHaveBeenCalledWith({
      clienteId: null,
      numeroComprobante: 'V-0001',
    });
  });

  it('debe eliminar espacios externos del comprobante', () => {
    fixture.detectChanges();

    component.actualizarComprobante('  V-0001  ');
    component.guardarVenta();

    expect(
      ventaServiceMock.crearVenta,
    ).toHaveBeenCalledWith({
      clienteId: null,
      numeroComprobante: 'V-0001',
    });
  });

  it('debe enviar null cuando el comprobante contiene espacios', () => {
    fixture.detectChanges();

    component.actualizarComprobante('   ');
    component.guardarVenta();

    expect(
      ventaServiceMock.crearVenta,
    ).toHaveBeenCalledWith({
      clienteId: null,
      numeroComprobante: null,
    });
  });

  it('debe emitir el evento al crear la venta', () => {
    fixture.detectChanges();

    const emitSpy = vi.spyOn(
      component.ventaCreada,
      'emit',
    );

    component.guardarVenta();

    expect(emitSpy).toHaveBeenCalledTimes(1);

    expect(emitSpy).toHaveBeenCalledWith(
      respuestaMock,
    );
  });

  it('no debe guardar con un cliente inválido', () => {
    fixture.detectChanges();

    component.cambiarCliente(999);
    component.guardarVenta();

    expect(
      ventaServiceMock.crearVenta,
    ).not.toHaveBeenCalled();
  });

  it('no debe guardar con un comprobante inválido', () => {
    fixture.detectChanges();

    component.actualizarComprobante(
      'A'.repeat(101),
    );

    component.guardarVenta();

    expect(
      ventaServiceMock.crearVenta,
    ).not.toHaveBeenCalled();
  });

  it('debe bloquear el guardado durante la carga', () => {
    const clientes$ = new Subject<ClienteVenta[]>();

    ventaServiceMock.getClientesVenta.mockReturnValue(
      clientes$,
    );

    fixture.detectChanges();

    expect(component.isLoading()).toBe(true);
    expect(component.puedeGuardar()).toBe(false);

    component.guardarVenta();

    expect(
      ventaServiceMock.crearVenta,
    ).not.toHaveBeenCalled();

    clientes$.complete();
  });

  it('debe evitar solicitudes simultáneas de clientes', () => {
    const clientes$ = new Subject<ClienteVenta[]>();

    ventaServiceMock.getClientesVenta.mockReturnValue(
      clientes$,
    );

    fixture.detectChanges();

    component.cargarClientes();
    component.cargarClientes();

    expect(
      ventaServiceMock.getClientesVenta,
    ).toHaveBeenCalledTimes(1);

    clientes$.complete();
  });

  it('debe activar el estado de guardado', () => {
    const respuesta$ = new Subject<CrearVentaResponse>();

    ventaServiceMock.crearVenta.mockReturnValue(
      respuesta$,
    );

    fixture.detectChanges();

    component.guardarVenta();

    expect(component.isSaving()).toBe(true);
    expect(component.puedeGuardar()).toBe(false);

    respuesta$.next(respuestaMock);
    respuesta$.complete();

    expect(component.isSaving()).toBe(false);
  });

  it('debe evitar registros duplicados durante el guardado', () => {
    const respuesta$ = new Subject<CrearVentaResponse>();

    ventaServiceMock.crearVenta.mockReturnValue(
      respuesta$,
    );

    fixture.detectChanges();

    component.guardarVenta();
    component.guardarVenta();

    expect(
      ventaServiceMock.crearVenta,
    ).toHaveBeenCalledTimes(1);

    respuesta$.complete();
  });

  it('debe impedir la modificación del cliente durante el guardado', () => {
    const respuesta$ = new Subject<CrearVentaResponse>();

    ventaServiceMock.crearVenta.mockReturnValue(
      respuesta$,
    );

    fixture.detectChanges();

    component.guardarVenta();
    component.cambiarCliente(2);

    expect(component.clienteId()).toBeNull();

    respuesta$.complete();
  });

  it('debe impedir la modificación del comprobante durante el guardado', () => {
    const respuesta$ = new Subject<CrearVentaResponse>();

    ventaServiceMock.crearVenta.mockReturnValue(
      respuesta$,
    );

    fixture.detectChanges();

    component.guardarVenta();
    component.actualizarComprobante('V-0001');

    expect(component.numeroComprobante()).toBe('');

    respuesta$.complete();
  });

  it('debe impedir la recarga de clientes durante el guardado', () => {
    const respuesta$ = new Subject<CrearVentaResponse>();

    ventaServiceMock.crearVenta.mockReturnValue(
      respuesta$,
    );

    fixture.detectChanges();

    component.guardarVenta();
    component.cargarClientes();

    expect(
      ventaServiceMock.getClientesVenta,
    ).toHaveBeenCalledTimes(1);

    respuesta$.complete();
  });

  it('debe permitir cancelar si no existen cambios', () => {
    fixture.detectChanges();

    const emitSpy = vi.spyOn(
      component.cancelar,
      'emit',
    );

    component.cancelarFormulario();

    expect(emitSpy).toHaveBeenCalledTimes(1);
  });

  it('debe solicitar confirmación si existen cambios', () => {
    fixture.detectChanges();

    const emitSpy = vi.spyOn(
      component.cancelar,
      'emit',
    );

    component.actualizarComprobante('V-0001');
    component.cancelarFormulario();

    expect(component.confirmarCancelacion()).toBe(true);
    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('debe permitir continuar editando', () => {
    fixture.detectChanges();

    component.cambiarCliente(2);
    component.cancelarFormulario();
    component.continuarEditando();

    expect(component.confirmarCancelacion()).toBe(false);
    expect(component.clienteId()).toBe(2);
  });

  it('debe conservar los datos al continuar editando', () => {
    fixture.detectChanges();

    component.cambiarCliente(2);
    component.actualizarComprobante('V-0001');

    component.cancelarFormulario();
    component.continuarEditando();

    expect(component.clienteId()).toBe(2);
    expect(component.numeroComprobante()).toBe(
      'V-0001',
    );
  });

  it('debe emitir cancelar al descartar los cambios', () => {
    fixture.detectChanges();

    const emitSpy = vi.spyOn(
      component.cancelar,
      'emit',
    );

    component.actualizarComprobante('V-0001');
    component.cancelarFormulario();
    component.descartarCambios();

    expect(component.confirmarCancelacion()).toBe(false);
    expect(emitSpy).toHaveBeenCalledTimes(1);
  });

  it('no debe descartar cambios sin confirmación', () => {
    fixture.detectChanges();

    const emitSpy = vi.spyOn(
      component.cancelar,
      'emit',
    );

    component.descartarCambios();

    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('debe cerrar la confirmación al cancelar nuevamente', () => {
    fixture.detectChanges();

    component.actualizarComprobante('V-0001');
    component.cancelarFormulario();
    component.cancelarFormulario();

    expect(component.confirmarCancelacion()).toBe(false);
    expect(component.hayCambios()).toBe(true);
  });

  it('debe bloquear el guardado durante la confirmación', () => {
    fixture.detectChanges();

    component.actualizarComprobante('V-0001');
    component.cancelarFormulario();
    component.guardarVenta();

    expect(component.puedeGuardar()).toBe(false);

    expect(
      ventaServiceMock.crearVenta,
    ).not.toHaveBeenCalled();
  });

  it('debe impedir el cierre durante el guardado', () => {
    const respuesta$ = new Subject<CrearVentaResponse>();

    ventaServiceMock.crearVenta.mockReturnValue(
      respuesta$,
    );

    fixture.detectChanges();

    const emitSpy = vi.spyOn(
      component.cancelar,
      'emit',
    );

    component.guardarVenta();
    component.cancelarFormulario();

    expect(emitSpy).not.toHaveBeenCalled();
    expect(component.confirmarCancelacion()).toBe(false);

    respuesta$.complete();
  });

  it('debe impedir descartar durante el guardado', () => {
    const respuesta$ = new Subject<CrearVentaResponse>();

    ventaServiceMock.crearVenta.mockReturnValue(
      respuesta$,
    );

    fixture.detectChanges();

    const emitSpy = vi.spyOn(
      component.cancelar,
      'emit',
    );

    component.guardarVenta();
    component.descartarCambios();

    expect(emitSpy).not.toHaveBeenCalled();

    respuesta$.complete();
  });

  it('debe manejar un error al cargar clientes', () => {
    ventaServiceMock.getClientesVenta.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 500,
        }),
      ),
    );

    fixture.detectChanges();

    expect(component.errorCarga()).toBe(true);
    expect(component.isLoading()).toBe(false);
    expect(component.puedeGuardar()).toBe(false);
  });

  it('debe conservar el bloqueo al cerrar el mensaje de error de carga', () => {
    ventaServiceMock.getClientesVenta.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 500,
        }),
      ),
    );

    fixture.detectChanges();

    component.cerrarMensajeError();

    expect(component.errorMessage()).toBe('');
    expect(component.errorCarga()).toBe(true);
    expect(component.puedeGuardar()).toBe(false);
  });

  it('debe recuperar los clientes al reintentar la carga', () => {
    ventaServiceMock.getClientesVenta.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 500,
        }),
      ),
    );

    fixture.detectChanges();

    ventaServiceMock.getClientesVenta.mockReturnValue(
      of(clientesMock),
    );

    component.cargarClientes();

    expect(component.errorCarga()).toBe(false);
    expect(component.errorMessage()).toBe('');
    expect(component.clientes()).toEqual(clientesMock);
    expect(component.puedeGuardar()).toBe(true);
  });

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
      'No tenés permisos para gestionar ventas.',
    ],
    [
      404,
      'No se encontró la información solicitada.',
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
      'No se pudo registrar la venta.',
    ],
  ] as const)(
    'debe manejar el error HTTP %s al guardar',
    (status, mensaje) => {
      ventaServiceMock.crearVenta.mockReturnValue(
        throwError(() =>
          new HttpErrorResponse({
            status,
          }),
        ),
      );

      fixture.detectChanges();

      component.guardarVenta();

      expect(component.errorMessage()).toBe(mensaje);
      expect(component.isSaving()).toBe(false);
    },
  );

  it.each([
    [400, 'El número de comprobante no es válido.'],
    [404, 'Cliente no encontrado.'],
    [
      409,
      'No se pueden registrar ventas a un cliente inactivo.',
    ],
  ] as const)(
    'debe mostrar el mensaje del backend para el error %s',
    (status, mensaje) => {
      ventaServiceMock.crearVenta.mockReturnValue(
        throwError(() =>
          new HttpErrorResponse({
            status,
            error: mensaje,
          }),
        ),
      );

      fixture.detectChanges();

      component.guardarVenta();

      expect(component.errorMessage()).toBe(mensaje);
    },
  );

  it('debe conservar los datos si falla el guardado', () => {
    ventaServiceMock.crearVenta.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 500,
        }),
      ),
    );

    fixture.detectChanges();

    component.cambiarCliente(2);
    component.actualizarComprobante('V-0001');

    component.guardarVenta();

    expect(component.clienteId()).toBe(2);
    expect(component.numeroComprobante()).toBe(
      'V-0001',
    );

    expect(component.hayCambios()).toBe(true);
  });

  it('no debe emitir ventaCreada si falla el guardado', () => {
    ventaServiceMock.crearVenta.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 500,
        }),
      ),
    );

    fixture.detectChanges();

    const emitSpy = vi.spyOn(
      component.ventaCreada,
      'emit',
    );

    component.guardarVenta();

    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('debe permitir cerrar el mensaje de error', () => {
    component.errorMessage.set('Error de prueba');

    component.cerrarMensajeError();

    expect(component.errorMessage()).toBe('');
  });

  it('debe permitir reintentar el guardado después de un error', () => {
    ventaServiceMock.crearVenta.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 500,
        }),
      ),
    );

    fixture.detectChanges();

    component.guardarVenta();

    ventaServiceMock.crearVenta.mockReturnValue(
      of(respuestaMock),
    );

    const emitSpy = vi.spyOn(
      component.ventaCreada,
      'emit',
    );

    component.guardarVenta();

    expect(component.errorMessage()).toBe('');

    expect(emitSpy).toHaveBeenCalledWith(
      respuestaMock,
    );
  });

  it('debe reconocer el permiso de gestión de ventas', () => {
    expect(component.puedeGestionarVentas()).toBe(true);
  });

  it('no debe cargar clientes sin permiso', () => {
    permisoGestionar.set(false);

    fixture.detectChanges();

    expect(component.puedeGestionarVentas()).toBe(false);

    expect(
      ventaServiceMock.getClientesVenta,
    ).not.toHaveBeenCalled();
  });

  it('no debe guardar una venta sin permiso', () => {
    permisoGestionar.set(false);

    fixture.detectChanges();

    component.guardarVenta();

    expect(
      ventaServiceMock.crearVenta,
    ).not.toHaveBeenCalled();
  });

  it('debe reaccionar si se pierde el permiso de gestión', () => {
    fixture.detectChanges();

    expect(component.puedeGuardar()).toBe(true);

    permisoGestionar.set(false);

    expect(component.puedeGuardar()).toBe(false);
  });

  it('debe mostrar el título Nueva venta', () => {
    fixture.detectChanges();

    const titulo = fixture.nativeElement.querySelector(
      'h2',
    ) as HTMLElement;

    expect(titulo.textContent?.trim()).toBe(
      'Nueva venta',
    );
  });

  it('debe mostrar consumidor final y los clientes disponibles', () => {
    fixture.detectChanges();

    const opciones = fixture.nativeElement.querySelectorAll(
      '#clienteVentaFormulario option',
    );

    expect(opciones).toHaveLength(4);

    expect(opciones[0].textContent).toContain(
      'Consumidor final',
    );
  });

  it('debe mostrar la información del cliente seleccionado', () => {
    fixture.detectChanges();

    component.cambiarCliente(2);

    fixture.detectChanges();

    const cliente = fixture.nativeElement.querySelector(
      '.cliente-seleccionado',
    ) as HTMLElement;

    expect(cliente.textContent).toContain(
      'Carlos Rodríguez',
    );

    expect(cliente.textContent).toContain(
      '35482719',
    );
  });

  it('debe mostrar Sin documento cuando el cliente no tiene documento', () => {
    fixture.detectChanges();

    component.cambiarCliente(3);

    fixture.detectChanges();

    const cliente = fixture.nativeElement.querySelector(
      '.cliente-seleccionado',
    ) as HTMLElement;

    expect(cliente.textContent).toContain(
      'Sin documento',
    );
  });

  it('debe ocultar la información del cliente para consumidor final', () => {
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        '.cliente-seleccionado',
      ),
    ).toBeNull();
  });

  it('debe mostrar el contador de caracteres', () => {
    fixture.detectChanges();

    component.actualizarComprobante('V-0001');

    fixture.detectChanges();

    const contador = fixture.nativeElement.querySelector(
      '.character-counter',
    ) as HTMLElement;

    expect(contador.textContent?.trim()).toBe('6/100');
  });

  it('debe limitar el comprobante a 100 caracteres en la interfaz', () => {
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector(
      '#comprobanteVenta',
    ) as HTMLInputElement;

    expect(input.maxLength).toBe(100);
  });

  it('debe mostrar el estado inicial Borrador', () => {
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Estado inicial: Borrador',
    );
  });

  it('no debe mostrar un botón X en el encabezado', () => {
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        '.modal-header button',
      ),
    ).toBeNull();
  });

  it('debe mostrar el botón Cancelar', () => {
    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      '.modal-footer .btn-secondary',
    ) as HTMLButtonElement;

    expect(boton.textContent?.trim()).toBe('Cancelar');
  });

  it('debe mostrar la confirmación al intentar cancelar con cambios', () => {
    fixture.detectChanges();

    component.actualizarComprobante('V-0001');
    component.cancelarFormulario();

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        '.confirmation-box',
      ),
    ).toBeTruthy();
  });

  it('debe deshabilitar el botón Crear venta durante el guardado', () => {
    const respuesta$ = new Subject<CrearVentaResponse>();

    ventaServiceMock.crearVenta.mockReturnValue(
      respuesta$,
    );

    fixture.detectChanges();

    component.guardarVenta();

    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      'button[type="submit"]',
    ) as HTMLButtonElement;

    expect(boton.disabled).toBe(true);

    respuesta$.complete();
  });

  it('debe deshabilitar el botón Cancelar durante el guardado', () => {
    const respuesta$ = new Subject<CrearVentaResponse>();

    ventaServiceMock.crearVenta.mockReturnValue(
      respuesta$,
    );

    fixture.detectChanges();

    component.guardarVenta();

    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      '.modal-footer .btn-secondary',
    ) as HTMLButtonElement;

    expect(boton.disabled).toBe(true);

    respuesta$.complete();
  });

  it('debe deshabilitar los campos durante el guardado', () => {
    const respuesta$ = new Subject<CrearVentaResponse>();

    ventaServiceMock.crearVenta.mockReturnValue(
      respuesta$,
    );

    fixture.detectChanges();

    component.guardarVenta();

    fixture.detectChanges();

    const campos = fixture.nativeElement.querySelector(
      'fieldset',
    ) as HTMLFieldSetElement;

    expect(campos.disabled).toBe(true);

    respuesta$.complete();
  });

  it('debe mostrar Guardando durante el registro', () => {
    const respuesta$ = new Subject<CrearVentaResponse>();

    ventaServiceMock.crearVenta.mockReturnValue(
      respuesta$,
    );

    fixture.detectChanges();

    component.guardarVenta();

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Guardando...',
    );

    respuesta$.complete();
  });

  it('debe mostrar el indicador de carga de clientes', () => {
    const clientes$ = new Subject<ClienteVenta[]>();

    ventaServiceMock.getClientesVenta.mockReturnValue(
      clientes$,
    );

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        '.loading-spinner',
      ),
    ).toBeTruthy();

    clientes$.complete();
  });

  it('debe mostrar el botón Reintentar si falla la carga', () => {
    ventaServiceMock.getClientesVenta.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 500,
        }),
      ),
    );

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Reintentar',
    );
  });

  it('debe mostrar un mensaje si el usuario no tiene permiso', () => {
    permisoGestionar.set(false);

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'No tenés permisos para gestionar ventas.',
    );
  });

  it('debe cancelar la carga pendiente al destruirse', () => {
    const clientes$ = new Subject<ClienteVenta[]>();

    ventaServiceMock.getClientesVenta.mockReturnValue(
      clientes$,
    );

    fixture.detectChanges();

    fixture.destroy();

    clientes$.next(clientesMock);
    clientes$.complete();

    expect(component.clientes()).toEqual([]);
    expect(component.isLoading()).toBe(false);
  });

  it('no debe emitir una respuesta de guardado después de destruirse', () => {
    const respuesta$ = new Subject<CrearVentaResponse>();

    ventaServiceMock.crearVenta.mockReturnValue(
      respuesta$,
    );

    fixture.detectChanges();

    const emitSpy = vi.spyOn(
      component.ventaCreada,
      'emit',
    );

    component.guardarVenta();

    fixture.destroy();

    respuesta$.next(respuestaMock);
    respuesta$.complete();

    expect(emitSpy).not.toHaveBeenCalled();
    expect(component.isSaving()).toBe(false);
  });
});