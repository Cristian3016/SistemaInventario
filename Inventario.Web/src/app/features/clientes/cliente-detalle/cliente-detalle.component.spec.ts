import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { ClienteDetalleComponent } from './cliente-detalle.component';
import { ClienteService } from '../../../core/services/cliente.service';
import { Cliente } from '../../../models/cliente.model';

describe('ClienteDetalleComponent', () => {
  let component: ClienteDetalleComponent;
  let fixture: ComponentFixture<ClienteDetalleComponent>;
  let clienteServiceMock: {
    getClientePorId: ReturnType<typeof vi.fn>;
  };

  const cliente: Cliente = {
    id: 1,
    nombreRazonSocial: 'Juan Pérez',
    tipoDocumento: 'DNI',
    numeroDocumento: '30123456',
    email: 'juan@example.com',
    telefono: '3511234567',
    direccion: 'Córdoba',
    activo: true,
    fechaCreacion: '2026-12-03T16:00:00Z',
  };

  beforeEach(async () => {
    clienteServiceMock = {
      getClientePorId: vi.fn().mockReturnValue(of(cliente)),
    };

    await TestBed.configureTestingModule({
      imports: [ClienteDetalleComponent],
      providers: [
        {
          provide: ClienteService,
          useValue: clienteServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ClienteDetalleComponent);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('clienteId', cliente.id);
  });

  it('debe crear el componente', () => {
    fixture.detectChanges();

    expect(component).toBeTruthy();
  });

  it('debe consultar el cliente al inicializar', () => {
    fixture.detectChanges();

    expect(clienteServiceMock.getClientePorId).toHaveBeenCalledWith(
      cliente.id,
    );

    expect(clienteServiceMock.getClientePorId).toHaveBeenCalledTimes(1);
  });

  it('debe almacenar la información del cliente', () => {
    fixture.detectChanges();

    expect(component.cliente()).toEqual(cliente);
    expect(component.isLoading()).toBe(false);
  });

  it('debe generar las iniciales del cliente', () => {
    fixture.detectChanges();

    expect(component.iniciales()).toBe('JP');
  });

  it('debe generar iniciales para un nombre de una sola palabra', () => {
    clienteServiceMock.getClientePorId.mockReturnValue(
      of({
        ...cliente,
        nombreRazonSocial: 'Ferretería',
      }),
    );

    fixture.detectChanges();

    expect(component.iniciales()).toBe('F');
  });

  it('debe devolver iniciales vacías cuando no existe un cliente', () => {
    expect(component.iniciales()).toBe('');
  });

  it('debe formatear la fecha de creación con horario argentino de 24 horas', () => {
    fixture.detectChanges();

    const fechaEsperada = new Intl.DateTimeFormat('es-AR', {
      dateStyle: 'short',
      timeStyle: 'short',
      hourCycle: 'h23',
      timeZone: 'America/Argentina/Cordoba',
    }).format(new Date(cliente.fechaCreacion));

    expect(component.fechaCreacionFormateada()).toBe(fechaEsperada);
    expect(component.fechaCreacionFormateada()).toContain('13:00');
  });

  it('debe manejar una fecha de creación inválida', () => {
    clienteServiceMock.getClientePorId.mockReturnValue(
      of({
        ...cliente,
        fechaCreacion: 'fecha-invalida',
      }),
    );

    fixture.detectChanges();

    expect(component.fechaCreacionFormateada()).toBe(
      'Sin información',
    );
  });

  it('debe indicar cuando no existe información de la fecha', () => {
    expect(component.fechaCreacionFormateada()).toBe(
      'Sin información',
    );
  });

  it('debe indicar cuando se está consultando el cliente', () => {
    const solicitud = new Subject<Cliente>();

    clienteServiceMock.getClientePorId.mockReturnValue(solicitud);

    fixture.detectChanges();

    expect(component.isLoading()).toBe(true);

    solicitud.next(cliente);
    solicitud.complete();

    expect(component.isLoading()).toBe(false);
    expect(component.cliente()).toEqual(cliente);
  });

  it('debe impedir consultas simultáneas', () => {
    const solicitud = new Subject<Cliente>();

    clienteServiceMock.getClientePorId.mockReturnValue(solicitud);

    fixture.detectChanges();

    component.cargarCliente();
    component.cargarCliente();

    expect(clienteServiceMock.getClientePorId).toHaveBeenCalledTimes(1);

    solicitud.next(cliente);
    solicitud.complete();
  });

  it('debe manejar errores de conexión', () => {
    clienteServiceMock.getClientePorId.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 0 })),
    );

    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'No se pudo establecer conexión con el servidor.',
    );

    expect(component.isLoading()).toBe(false);
  });

  it('debe manejar el error 401', () => {
    clienteServiceMock.getClientePorId.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 401 })),
    );

    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'Tu sesión ha expirado.',
    );
  });

  it('debe manejar el error 403', () => {
    clienteServiceMock.getClientePorId.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 403 })),
    );

    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'No tenés permisos para consultar clientes.',
    );
  });

  it('debe manejar el error 404', () => {
    clienteServiceMock.getClientePorId.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 404 })),
    );

    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'El cliente solicitado no existe.',
    );

    expect(component.cliente()).toBeNull();
  });

  it('debe manejar el error 429', () => {
    clienteServiceMock.getClientePorId.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 429 })),
    );

    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'Demasiadas solicitudes. Intentá nuevamente más tarde.',
    );
  });

  it('debe manejar el error 500', () => {
    clienteServiceMock.getClientePorId.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );

    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'Ocurrió un error interno en el servidor.',
    );
  });

  it('debe manejar errores HTTP no contemplados', () => {
    clienteServiceMock.getClientePorId.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 400 })),
    );

    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'No se pudo obtener la información del cliente.',
    );
  });

  it('debe permitir reintentar una consulta fallida', () => {
    clienteServiceMock.getClientePorId.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );

    fixture.detectChanges();

    expect(component.errorMessage()).not.toBe('');

    component.cargarCliente();

    expect(clienteServiceMock.getClientePorId).toHaveBeenCalledTimes(2);
    expect(component.errorMessage()).toBe('');
    expect(component.cliente()).toEqual(cliente);
  });

  it('debe emitir el evento al cerrar el detalle', () => {
    fixture.detectChanges();

    const emitSpy = vi.spyOn(component.cerrar, 'emit');

    component.cerrarDetalle();

    expect(emitSpy).toHaveBeenCalledTimes(1);
  });

  it('debe mostrar el título del componente', () => {
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.querySelector('h2')?.textContent?.trim()).toBe(
      'Detalle del cliente',
    );
  });

  it('debe mostrar la información completa del cliente', () => {
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.textContent).toContain(cliente.nombreRazonSocial);
    expect(elemento.textContent).toContain(cliente.numeroDocumento);
    expect(elemento.textContent).toContain(cliente.email);
    expect(elemento.textContent).toContain(cliente.telefono);
    expect(elemento.textContent).toContain(cliente.direccion);
  });

  it('debe mostrar el estado activo del cliente', () => {
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.querySelector('.status-active')).not.toBeNull();
  });

  it('debe mostrar el estado inactivo del cliente', () => {
    clienteServiceMock.getClientePorId.mockReturnValue(
      of({
        ...cliente,
        activo: false,
      }),
    );

    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.querySelector('.status-inactive')).not.toBeNull();
  });

  it('debe mostrar textos alternativos para campos opcionales vacíos', () => {
    clienteServiceMock.getClientePorId.mockReturnValue(
      of({
        ...cliente,
        tipoDocumento: null,
        numeroDocumento: null,
        email: null,
        telefono: null,
        direccion: null,
      }),
    );

    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.textContent).toContain('Sin documento');
    expect(elemento.textContent).toContain('Sin correo electrónico');
    expect(elemento.textContent).toContain('Sin teléfono');
    expect(elemento.textContent).toContain('Sin dirección');
  });

  it('debe mostrar el estado de carga en la interfaz', () => {
    const solicitud = new Subject<Cliente>();

    clienteServiceMock.getClientePorId.mockReturnValue(solicitud);

    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.querySelector('.loading-state')).not.toBeNull();
    expect(elemento.textContent).toContain('Cargando cliente');

    solicitud.next(cliente);
    solicitud.complete();
  });

  it('debe mostrar el mensaje de error en la interfaz', () => {
    clienteServiceMock.getClientePorId.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 404 })),
    );

    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.querySelector('.error-state')).not.toBeNull();

    expect(elemento.textContent).toContain(
      'El cliente solicitado no existe.',
    );
  });

  it('debe reintentar la consulta al presionar Reintentar', () => {
    clienteServiceMock.getClientePorId.mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );

    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    const boton = elemento.querySelector<HTMLButtonElement>(
      '.error-state button',
    )!;

    boton.click();
    fixture.detectChanges();

    expect(clienteServiceMock.getClientePorId).toHaveBeenCalledTimes(2);
    expect(component.cliente()).toEqual(cliente);
    expect(component.errorMessage()).toBe('');
  });

  it('debe emitir el evento al presionar el botón Cerrar', () => {
    fixture.detectChanges();

    const emitSpy = vi.spyOn(component.cerrar, 'emit');
    const elemento = fixture.nativeElement as HTMLElement;

    const boton = elemento.querySelector<HTMLButtonElement>(
      '.detalle-footer button',
    )!;

    boton.click();

    expect(emitSpy).toHaveBeenCalledTimes(1);
  });

  it('debe mostrar el detalle sin campos editables ni botón X superior', () => {
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(
      elemento.querySelectorAll('input, select, textarea').length,
    ).toBe(0);

    expect(
      elemento.querySelector('.detalle-header button'),
    ).toBeNull();
  });
});