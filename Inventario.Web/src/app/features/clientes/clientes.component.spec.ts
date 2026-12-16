import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError, Subject } from 'rxjs';
import { vi } from 'vitest';
import { Overlay } from '@angular/cdk/overlay';
import { By } from '@angular/platform-browser';

import { ClientesComponent } from './clientes.component';
import { ClienteService } from '../../core/services/cliente.service';
import { ClienteFormularioComponent } from './cliente-formulario/cliente-formulario.component';
import { ClienteDetalleComponent } from './cliente-detalle/cliente-detalle.component';
import {
  Cliente,
  ClienteRespuesta,
  ClienteEstadoRespuesta,
} from '../../models/cliente.model';

describe('ClientesComponent', () => {
  let component: ClientesComponent;
  let fixture: ComponentFixture<ClientesComponent>;
  let clientesServidor: Cliente[];

  let clienteServiceMock: {
    getClientes: ReturnType<typeof vi.fn>;
    getClientePorId: ReturnType<typeof vi.fn>;
    activarCliente: ReturnType<typeof vi.fn>;
    desactivarCliente: ReturnType<typeof vi.fn>;
  };

  const clientes: Cliente[] = [
    {
      id: 1,
      nombreRazonSocial: 'Juan Pérez',
      tipoDocumento: 'DNI',
      numeroDocumento: '30123456',
      email: 'juan@example.com',
      telefono: '3511234567',
      direccion: 'Córdoba',
      activo: true,
      fechaCreacion: '2026-12-03T12:00:00Z',
    },
    {
      id: 2,
      nombreRazonSocial: 'Constructora del Sur',
      tipoDocumento: null,
      numeroDocumento: null,
      email: null,
      telefono: null,
      direccion: null,
      activo: true,
      fechaCreacion: '2026-12-03T12:00:00Z',
    },
    {
      id: 3,
      nombreRazonSocial: 'María González',
      tipoDocumento: 'DNI',
      numeroDocumento: '32456789',
      email: 'maria@example.com',
      telefono: null,
      direccion: null,
      activo: false,
      fechaCreacion: '2026-12-03T12:00:00Z',
    },
  ];

  beforeEach(async () => {
    clientesServidor = clientes.map((cliente) => ({ ...cliente }));

    clienteServiceMock = {
      getClientes: vi.fn().mockImplementation(
        () => of(clientesServidor.map((cliente) => ({ ...cliente }))),
      ),

      getClientePorId: vi.fn().mockImplementation((id: number) => {
        const cliente = clientesServidor.find((item) => item.id === id);

        return cliente
          ? of({ ...cliente })
          : throwError(() => new HttpErrorResponse({ status: 404 }));
      }),

      activarCliente: vi.fn().mockImplementation((id: number) => {
        clientesServidor = clientesServidor.map((cliente) =>
          cliente.id === id
            ? { ...cliente, activo: true }
            : cliente,
        );

        const respuesta: ClienteEstadoRespuesta = {
          mensaje: 'Cliente activado correctamente.',
          clienteId: id,
          activo: true,
        };

        return of(respuesta);
      }),

      desactivarCliente: vi.fn().mockImplementation((id: number) => {
        clientesServidor = clientesServidor.map((cliente) =>
          cliente.id === id
            ? { ...cliente, activo: false }
            : cliente,
        );

        const respuesta: ClienteEstadoRespuesta = {
          mensaje: 'Cliente desactivado correctamente.',
          clienteId: id,
          activo: false,
        };

        return of(respuesta);
      }),
    };

    await TestBed.configureTestingModule({
      imports: [ClientesComponent],
      providers: [
        {
          provide: ClienteService,
          useValue: clienteServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ClientesComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    fixture.destroy();
    vi.restoreAllMocks();
  });

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debe cargar los clientes al inicializar', () => {
    fixture.detectChanges();

    expect(clienteServiceMock.getClientes).toHaveBeenCalledTimes(1);
    expect(component.clientes()).toEqual(clientes);
    expect(component.isLoading()).toBe(false);
  });

  it('debe calcular el total de clientes', () => {
    fixture.detectChanges();

    expect(component.totalClientes()).toBe(3);
  });

  it('debe calcular los clientes activos', () => {
    fixture.detectChanges();

    expect(component.clientesActivos()).toBe(2);
  });

  it('debe calcular los clientes inactivos', () => {
    fixture.detectChanges();

    expect(component.clientesInactivos()).toBe(1);
  });

  it('debe mostrar todos los clientes inicialmente', () => {
    fixture.detectChanges();

    expect(component.clientesFiltrados()).toEqual(clientes);
  });

  it('debe buscar clientes por nombre', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('Juan');

    expect(component.clientesFiltrados()).toEqual([clientes[0]]);
  });

  it('debe buscar clientes por razón social', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('Constructora');

    expect(component.clientesFiltrados()).toEqual([clientes[1]]);
  });

  it('debe buscar clientes por número de documento', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('32456789');

    expect(component.clientesFiltrados()).toEqual([clientes[2]]);
  });

  it('debe buscar sin distinguir mayúsculas y minúsculas', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('JUAN');

    expect(component.clientesFiltrados()).toEqual([clientes[0]]);
  });

  it('debe ignorar espacios al buscar', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('  Juan  ');

    expect(component.clientesFiltrados()).toEqual([clientes[0]]);
  });

  it('debe filtrar los clientes activos', () => {
    fixture.detectChanges();

    component.cambiarFiltroEstado('activos');

    expect(component.clientesFiltrados()).toEqual([
      clientes[0],
      clientes[1],
    ]);
  });

  it('debe filtrar los clientes inactivos', () => {
    fixture.detectChanges();

    component.cambiarFiltroEstado('inactivos');

    expect(component.clientesFiltrados()).toEqual([clientes[2]]);
  });

  it('debe combinar la búsqueda con el filtro de estado', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('María');
    component.cambiarFiltroEstado('inactivos');

    expect(component.clientesFiltrados()).toEqual([clientes[2]]);
  });

  it('debe devolver una lista vacía si no existen coincidencias', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('Cliente inexistente');

    expect(component.clientesFiltrados()).toEqual([]);
  });

  it('debe limpiar los filtros', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('Juan');
    component.cambiarFiltroEstado('activos');
    component.limpiarFiltros();

    expect(component.busqueda()).toBe('');
    expect(component.filtroEstado()).toBe('todos');
    expect(component.clientesFiltrados()).toEqual(clientes);
  });

  it('debe mantener los indicadores generales al aplicar filtros', () => {
    fixture.detectChanges();

    component.cambiarFiltroEstado('inactivos');

    expect(component.clientesFiltrados().length).toBe(1);
    expect(component.totalClientes()).toBe(3);
    expect(component.clientesActivos()).toBe(2);
    expect(component.clientesInactivos()).toBe(1);
  });

  it('debe actualizar el listado manualmente', () => {
    fixture.detectChanges();

    component.actualizarListado();

    expect(clienteServiceMock.getClientes).toHaveBeenCalledTimes(2);
  });

  it('debe limpiar el mensaje de éxito al actualizar', () => {
    fixture.detectChanges();

    component.successMessage.set('Operación exitosa');
    component.actualizarListado();

    expect(component.successMessage()).toBe('');
  });

  it('debe indicar cuando se están cargando los clientes', () => {
    const solicitud = new Subject<Cliente[]>();

    clienteServiceMock.getClientes.mockReturnValue(solicitud);

    fixture.detectChanges();

    expect(component.isLoading()).toBe(true);

    solicitud.next(clientes);
    solicitud.complete();

    expect(component.isLoading()).toBe(false);
    expect(component.clientes()).toEqual(clientes);
  });

  it('debe evitar solicitudes simultáneas', () => {
    const solicitud = new Subject<Cliente[]>();

    clienteServiceMock.getClientes.mockReturnValue(solicitud);

    fixture.detectChanges();

    component.cargarClientes();
    component.cargarClientes();

    expect(clienteServiceMock.getClientes).toHaveBeenCalledTimes(1);

    solicitud.next(clientes);
    solicitud.complete();
  });

  it('debe manejar errores de conexión', () => {
    clienteServiceMock.getClientes.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 0 })),
    );

    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'No se pudo establecer conexión con el servidor.',
    );

    expect(component.isLoading()).toBe(false);
  });

  it('debe manejar el error 401', () => {
    clienteServiceMock.getClientes.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 401 })),
    );

    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'Tu sesión ha expirado.',
    );
  });

  it('debe manejar el error 403', () => {
    clienteServiceMock.getClientes.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 403 })),
    );

    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'No tenés permisos para gestionar clientes.',
    );
  });

  it('debe manejar el error 429', () => {
    clienteServiceMock.getClientes.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 429 })),
    );

    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'Demasiadas solicitudes. Intentá nuevamente más tarde.',
    );
  });

  it('debe manejar el error 500', () => {
    clienteServiceMock.getClientes.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );

    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'Ocurrió un error interno en el servidor.',
    );
  });

  it('debe manejar errores HTTP no contemplados', () => {
    clienteServiceMock.getClientes.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 404 })),
    );

    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'No se pudo cargar el listado de clientes.',
    );
  });

  it('debe cerrar el mensaje de error', () => {
    component.errorMessage.set('Error de prueba');

    component.cerrarMensajeError();

    expect(component.errorMessage()).toBe('');
  });

  it('debe cerrar el mensaje de éxito', () => {
    component.successMessage.set('Operación exitosa');

    component.cerrarMensajeExito();

    expect(component.successMessage()).toBe('');
  });

  it('debe formatear correctamente el documento', () => {
    expect(component.formatearDocumento(clientes[0])).toBe(
      'DNI 30123456',
    );
  });

  it('debe indicar cuando un cliente no tiene documento', () => {
    expect(component.formatearDocumento(clientes[1])).toBe(
      'Sin documento',
    );
  });

  it('debe mostrar el título del módulo', () => {
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.querySelector('h1')?.textContent?.trim()).toBe(
      'Clientes',
    );
  });

  it('debe mostrar los clientes en la tabla', () => {
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.querySelectorAll('tbody tr').length).toBe(3);
  });

  it('debe mostrar el estado vacío cuando no existen clientes', () => {
    clienteServiceMock.getClientes.mockReturnValue(of([]));

    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.textContent).toContain(
      'No hay clientes registrados',
    );
  });

  it('debe mostrar un mensaje cuando no existen resultados', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('Inexistente');

    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.textContent).toContain(
      'No se encontraron resultados',
    );
  });

  it('debe mostrar el mensaje de error en la interfaz', () => {
    clienteServiceMock.getClientes.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 403 })),
    );

    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(elemento.textContent).toContain(
      'No tenés permisos para gestionar clientes.',
    );
  });

  it('debe iniciar con el formulario cerrado', () => {
    expect(component.mostrarFormulario()).toBe(false);
  });

  it('debe abrir el formulario de registro', () => {
    component.abrirFormulario();

    expect(component.mostrarFormulario()).toBe(true);
  });

  it('debe cerrar el formulario de registro', () => {
    component.abrirFormulario();
    component.cerrarFormulario();

    expect(component.mostrarFormulario()).toBe(false);
  });

  it('debe impedir abrir el formulario durante la carga', () => {
    component.isLoading.set(true);

    component.abrirFormulario();

    expect(component.mostrarFormulario()).toBe(false);
  });

  it('debe limpiar los mensajes al abrir el formulario', () => {
    component.errorMessage.set('Error de prueba');
    component.successMessage.set('Operación exitosa');

    component.abrirFormulario();

    expect(component.errorMessage()).toBe('');
    expect(component.successMessage()).toBe('');
  });

  it('debe impedir abrir nuevamente un formulario abierto', () => {
    component.abrirFormulario();
    component.errorMessage.set('Mensaje de prueba');

    component.abrirFormulario();

    expect(component.mostrarFormulario()).toBe(true);
    expect(component.errorMessage()).toBe('Mensaje de prueba');
  });

  it('debe cerrar el formulario después de registrar un cliente', () => {
    const respuesta: ClienteRespuesta = {
      ...clientes[0],
      mensaje: 'Cliente registrado correctamente.',
    };

    component.abrirFormulario();
    component.onClienteGuardado(respuesta);

    expect(component.mostrarFormulario()).toBe(false);
  });

  it('debe mostrar el mensaje de registro exitoso', () => {
    const respuesta: ClienteRespuesta = {
      ...clientes[0],
      mensaje: 'Cliente registrado correctamente.',
    };

    component.onClienteGuardado(respuesta);

    expect(component.successMessage()).toBe(
      'Cliente registrado correctamente.',
    );
  });

  it('debe actualizar el listado después de registrar un cliente', () => {
    fixture.detectChanges();

    const respuesta: ClienteRespuesta = {
      ...clientes[0],
      mensaje: 'Cliente registrado correctamente.',
    };

    component.onClienteGuardado(respuesta);

    expect(clienteServiceMock.getClientes).toHaveBeenCalledTimes(2);
  });

  it('debe limpiar los filtros después de registrar un cliente', () => {
    const respuesta: ClienteRespuesta = {
      ...clientes[0],
      mensaje: 'Cliente registrado correctamente.',
    };

    component.actualizarBusqueda('Juan');
    component.cambiarFiltroEstado('inactivos');

    component.onClienteGuardado(respuesta);

    expect(component.busqueda()).toBe('');
    expect(component.filtroEstado()).toBe('todos');
  });

  it('debe mostrar el formulario al presionar Nuevo cliente', () => {
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    const boton = elemento.querySelector(
      '.header-actions .btn-primary',
    ) as HTMLButtonElement;

    boton.click();

    fixture.detectChanges();

    expect(component.mostrarFormulario()).toBe(true);

    expect(
      elemento.querySelector('app-cliente-formulario'),
    ).not.toBeNull();
  });

  it('debe deshabilitar los botones principales con el formulario abierto', () => {
    fixture.detectChanges();

    component.abrirFormulario();

    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    const botonNuevo = elemento.querySelector(
      '.header-actions .btn-primary',
    ) as HTMLButtonElement;

    const botonActualizar = elemento.querySelector(
      '.header-actions .btn-secondary',
    ) as HTMLButtonElement;

    expect(botonNuevo.disabled).toBe(true);
    expect(botonActualizar.disabled).toBe(true);
  });

  it('debe mostrar el modal con el rol dialog', () => {
    fixture.detectChanges();

    component.abrirFormulario();
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;
    const modal = elemento.querySelector('[role="dialog"]');

    expect(modal).not.toBeNull();
    expect(modal?.getAttribute('aria-modal')).toBe('true');
  });

  it('debe mostrar una etiqueta accesible en el modal', () => {
    fixture.detectChanges();

    component.abrirFormulario();
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;
    const modal = elemento.querySelector('[role="dialog"]');

    expect(modal?.getAttribute('aria-label')).toBe(
      'Formulario de cliente',
    );
  });

  it('debe mostrar el fondo del modal', () => {
    fixture.detectChanges();

    component.abrirFormulario();
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(
      elemento.querySelector('.modal-overlay'),
    ).not.toBeNull();
  });

  it('debe eliminar el modal al cerrar el formulario', () => {
    fixture.detectChanges();

    component.abrirFormulario();
    fixture.detectChanges();

    component.cerrarFormulario();
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(
      elemento.querySelector('.modal-overlay'),
    ).toBeNull();
  });

  it('debe cerrar el modal mediante Escape', () => {
    fixture.detectChanges();

    component.abrirFormulario();
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;
    const modal = elemento.querySelector('.modal-container')!;

    modal.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
      }),
    );

    fixture.detectChanges();

    expect(component.mostrarFormulario()).toBe(false);
  });

  it('debe impedir cerrar el modal con Escape durante el registro', () => {
    fixture.detectChanges();

    component.abrirFormulario();
    fixture.detectChanges();

    const formulario = fixture.debugElement.query(
      By.directive(ClienteFormularioComponent),
    ).componentInstance as ClienteFormularioComponent;

    formulario.isSaving.set(true);
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;
    const modal = elemento.querySelector('.modal-container')!;

    modal.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
      }),
    );

    fixture.detectChanges();

    expect(component.mostrarFormulario()).toBe(true);
  });

  it('debe habilitar el bloqueo de desplazamiento al abrir el modal', () => {
    const overlay = TestBed.inject(Overlay);
    const estrategia = overlay.scrollStrategies.block();

    const enableSpy = vi
      .spyOn(estrategia, 'enable')
      .mockImplementation(() => {});

    vi.spyOn(estrategia, 'disable')
      .mockImplementation(() => {});

    const spy = vi
      .spyOn(overlay.scrollStrategies, 'block')
      .mockReturnValue(estrategia);

    const nuevaFixture =
      TestBed.createComponent(ClientesComponent);

    try {
      nuevaFixture.detectChanges();

      nuevaFixture.componentInstance.abrirFormulario();

      expect(enableSpy).toHaveBeenCalledTimes(1);
    } finally {
      nuevaFixture.destroy();
      spy.mockRestore();
    }
  });

  it('debe desbloquear el desplazamiento al cerrar el modal', () => {
    const overlay = TestBed.inject(Overlay);
    const estrategia = overlay.scrollStrategies.block();

    vi.spyOn(estrategia, 'enable')
      .mockImplementation(() => {});

    const disableSpy = vi
      .spyOn(estrategia, 'disable')
      .mockImplementation(() => {});

    const spy = vi
      .spyOn(overlay.scrollStrategies, 'block')
      .mockReturnValue(estrategia);

    const nuevaFixture =
      TestBed.createComponent(ClientesComponent);

    try {
      nuevaFixture.detectChanges();

      nuevaFixture.componentInstance.abrirFormulario();
      nuevaFixture.componentInstance.cerrarFormulario();

      expect(disableSpy).toHaveBeenCalledTimes(1);
    } finally {
      nuevaFixture.destroy();
      spy.mockRestore();
    }
  });

  it('debe iniciar sin un cliente seleccionado', () => {
    expect(component.clienteSeleccionado()).toBeNull();
    expect(component.modoEdicion()).toBe(false);
  });

  it('debe abrir el formulario en modo edición', () => {
    fixture.detectChanges();

    component.editarCliente(clientes[0]);

    expect(component.mostrarFormulario()).toBe(true);
    expect(component.modoEdicion()).toBe(true);
  });

  it('debe seleccionar correctamente el cliente a editar', () => {
    fixture.detectChanges();

    component.editarCliente(clientes[0]);

    expect(component.clienteSeleccionado()).toEqual(clientes[0]);
  });

  it('debe impedir editar un cliente inactivo', () => {
    fixture.detectChanges();

    component.editarCliente(clientes[2]);

    expect(component.mostrarFormulario()).toBe(false);
    expect(component.clienteSeleccionado()).toBeNull();

    expect(component.errorMessage()).toBe(
      'No se puede modificar un cliente inactivo. Primero debes activarlo.',
    );
  });

  it('debe impedir editar durante la carga del listado', () => {
    component.isLoading.set(true);

    component.editarCliente(clientes[0]);

    expect(component.mostrarFormulario()).toBe(false);
    expect(component.clienteSeleccionado()).toBeNull();
  });

  it('debe impedir cambiar el cliente con el formulario abierto', () => {
    fixture.detectChanges();

    component.editarCliente(clientes[0]);
    component.editarCliente(clientes[1]);

    expect(component.clienteSeleccionado()).toEqual(clientes[0]);
  });

  it('debe limpiar el cliente seleccionado al cerrar el formulario', () => {
    fixture.detectChanges();

    component.editarCliente(clientes[0]);
    component.cerrarFormulario();

    expect(component.clienteSeleccionado()).toBeNull();
    expect(component.modoEdicion()).toBe(false);
    expect(component.mostrarFormulario()).toBe(false);
  });

  it('debe abrir un nuevo registro después de cancelar una edición', () => {
    fixture.detectChanges();

    component.editarCliente(clientes[0]);
    component.cerrarFormulario();
    component.abrirFormulario();

    expect(component.clienteSeleccionado()).toBeNull();
    expect(component.modoEdicion()).toBe(false);
    expect(component.mostrarFormulario()).toBe(true);
  });

  it('debe mostrar un botón Editar por cada cliente', () => {
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;
    const botones = elemento.querySelectorAll('.btn-edit');

    expect(botones.length).toBe(3);
  });

  it('debe deshabilitar el botón Editar de los clientes inactivos', () => {
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    const botones =
      elemento.querySelectorAll<HTMLButtonElement>('.btn-edit');

    expect(botones[0].disabled).toBe(false);
    expect(botones[1].disabled).toBe(false);
    expect(botones[2].disabled).toBe(true);
  });

  it('debe abrir el formulario al presionar Editar', () => {
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    const boton =
      elemento.querySelector<HTMLButtonElement>('.btn-edit')!;

    boton.click();
    fixture.detectChanges();

    expect(component.mostrarFormulario()).toBe(true);
    expect(component.modoEdicion()).toBe(true);
    expect(component.clienteSeleccionado()).toEqual(clientes[0]);
  });

  it('debe transferir los datos del cliente al formulario de edición', () => {
    fixture.detectChanges();

    component.editarCliente(clientes[0]);
    fixture.detectChanges();

    const formulario = fixture.debugElement.query(
      By.directive(ClienteFormularioComponent),
    ).componentInstance as ClienteFormularioComponent;

    expect(formulario.cliente()).toEqual(clientes[0]);
    expect(formulario.modoEdicion()).toBe(true);

    expect(formulario.campos.nombreRazonSocial.value).toBe(
      clientes[0].nombreRazonSocial,
    );

    expect(formulario.campos.numeroDocumento.value).toBe(
      clientes[0].numeroDocumento,
    );
  });

  it('debe iniciar con el detalle cerrado', () => {
    expect(component.mostrarDetalle()).toBe(false);
    expect(component.clienteDetalleId()).toBeNull();
    expect(component.hayModalAbierto()).toBe(false);
  });

  it('debe abrir el detalle de un cliente activo', () => {
    fixture.detectChanges();

    component.verDetalle(clientes[0]);

    expect(component.mostrarDetalle()).toBe(true);
    expect(component.clienteDetalleId()).toBe(clientes[0].id);
    expect(component.hayModalAbierto()).toBe(true);
  });

  it('debe abrir el detalle de un cliente inactivo', () => {
    fixture.detectChanges();

    component.verDetalle(clientes[2]);

    expect(component.mostrarDetalle()).toBe(true);
    expect(component.clienteDetalleId()).toBe(clientes[2].id);
  });

  it('debe cerrar el detalle y limpiar el identificador', () => {
    fixture.detectChanges();

    component.verDetalle(clientes[0]);
    component.cerrarDetalle();

    expect(component.mostrarDetalle()).toBe(false);
    expect(component.clienteDetalleId()).toBeNull();
    expect(component.hayModalAbierto()).toBe(false);
  });

  it('debe impedir abrir el detalle durante la carga', () => {
    component.isLoading.set(true);

    component.verDetalle(clientes[0]);

    expect(component.mostrarDetalle()).toBe(false);
    expect(component.clienteDetalleId()).toBeNull();
  });

  it('debe impedir abrir el detalle con el formulario abierto', () => {
    fixture.detectChanges();

    component.abrirFormulario();
    component.verDetalle(clientes[0]);

    expect(component.mostrarFormulario()).toBe(true);
    expect(component.mostrarDetalle()).toBe(false);
  });

  it('debe impedir abrir el formulario con el detalle abierto', () => {
    fixture.detectChanges();

    component.verDetalle(clientes[0]);
    component.abrirFormulario();

    expect(component.mostrarDetalle()).toBe(true);
    expect(component.mostrarFormulario()).toBe(false);
  });

  it('debe impedir editar un cliente con el detalle abierto', () => {
    fixture.detectChanges();

    component.verDetalle(clientes[0]);
    component.editarCliente(clientes[1]);

    expect(component.mostrarDetalle()).toBe(true);
    expect(component.mostrarFormulario()).toBe(false);
    expect(component.clienteSeleccionado()).toBeNull();
  });

  it('debe mostrar un botón Ver detalle por cada cliente', () => {
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(
      elemento.querySelectorAll('.btn-detail').length,
    ).toBe(clientes.length);
  });

  it('debe consultar el cliente al presionar Ver detalle', () => {
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    const boton =
      elemento.querySelector<HTMLButtonElement>('.btn-detail')!;

    boton.click();
    fixture.detectChanges();

    const detalle = fixture.debugElement.query(
      By.directive(ClienteDetalleComponent),
    ).componentInstance as ClienteDetalleComponent;

    expect(component.mostrarDetalle()).toBe(true);
    expect(detalle.clienteId()).toBe(clientes[0].id);

    expect(clienteServiceMock.getClientePorId).toHaveBeenCalledWith(
      clientes[0].id,
    );
  });

  it('debe cerrar el modal de detalle mediante Escape', () => {
    fixture.detectChanges();

    component.verDetalle(clientes[0]);
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    const modal = elemento.querySelector('.modal-container')!;

    modal.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
      }),
    );

    fixture.detectChanges();

    expect(component.mostrarDetalle()).toBe(false);
    expect(component.clienteDetalleId()).toBeNull();
    expect(elemento.querySelector('.modal-container')).toBeNull();
  });

  it('debe cerrar el modal al presionar el botón Cerrar', () => {
    fixture.detectChanges();

    component.verDetalle(clientes[0]);
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    const boton = elemento.querySelector<HTMLButtonElement>(
      '.detalle-footer button',
    )!;

    boton.click();
    fixture.detectChanges();

    expect(component.mostrarDetalle()).toBe(false);
    expect(component.clienteDetalleId()).toBeNull();
    expect(component.hayModalAbierto()).toBe(false);
  });

  it('debe iniciar con la confirmación de estado cerrada', () => {
    expect(component.mostrarConfirmacionEstado()).toBe(false);
    expect(component.clienteCambioEstado()).toBeNull();
    expect(component.isChangingState()).toBe(false);
    expect(component.errorCambioEstado()).toBe('');
  });

  it('debe abrir la confirmación para desactivar un cliente', () => {
    fixture.detectChanges();

    component.solicitarCambioEstado(clientes[0]);

    expect(component.mostrarConfirmacionEstado()).toBe(true);
    expect(component.clienteCambioEstado()).toEqual(clientes[0]);
    expect(component.hayModalAbierto()).toBe(true);
  });

  it('debe abrir la confirmación para activar un cliente', () => {
    fixture.detectChanges();

    component.solicitarCambioEstado(clientes[2]);

    expect(component.mostrarConfirmacionEstado()).toBe(true);
    expect(component.clienteCambioEstado()).toEqual(clientes[2]);
  });

  it('debe impedir solicitar un cambio de estado durante la carga', () => {
    component.isLoading.set(true);

    component.solicitarCambioEstado(clientes[0]);

    expect(component.mostrarConfirmacionEstado()).toBe(false);
    expect(component.clienteCambioEstado()).toBeNull();
  });

  it('debe impedir solicitar un cambio de estado con otro modal abierto', () => {
    fixture.detectChanges();

    component.abrirFormulario();
    component.solicitarCambioEstado(clientes[0]);

    expect(component.mostrarFormulario()).toBe(true);
    expect(component.mostrarConfirmacionEstado()).toBe(false);
  });

  it('debe cancelar el cambio de estado sin llamar al servicio', () => {
    fixture.detectChanges();

    component.solicitarCambioEstado(clientes[0]);
    component.cancelarCambioEstado();

    expect(component.mostrarConfirmacionEstado()).toBe(false);
    expect(component.clienteCambioEstado()).toBeNull();
    expect(component.hayModalAbierto()).toBe(false);

    expect(
      clienteServiceMock.activarCliente,
    ).not.toHaveBeenCalled();

    expect(
      clienteServiceMock.desactivarCliente,
    ).not.toHaveBeenCalled();
  });

  it('debe desactivar correctamente un cliente activo', () => {
    fixture.detectChanges();

    component.solicitarCambioEstado(clientes[0]);
    component.confirmarCambioEstado();

    expect(
      clienteServiceMock.desactivarCliente,
    ).toHaveBeenCalledWith(clientes[0].id);

    expect(
      clienteServiceMock.activarCliente,
    ).not.toHaveBeenCalled();

    const cliente = component.clientes().find(
      (item) => item.id === clientes[0].id,
    );

    expect(cliente?.activo).toBe(false);
    expect(component.mostrarConfirmacionEstado()).toBe(false);
    expect(component.isChangingState()).toBe(false);
  });

  it('debe activar correctamente un cliente inactivo', () => {
    fixture.detectChanges();

    component.solicitarCambioEstado(clientes[2]);
    component.confirmarCambioEstado();

    expect(
      clienteServiceMock.activarCliente,
    ).toHaveBeenCalledWith(clientes[2].id);

    expect(
      clienteServiceMock.desactivarCliente,
    ).not.toHaveBeenCalled();

    const cliente = component.clientes().find(
      (item) => item.id === clientes[2].id,
    );

    expect(cliente?.activo).toBe(true);
    expect(component.mostrarConfirmacionEstado()).toBe(false);
    expect(component.isChangingState()).toBe(false);
  });

  it('debe actualizar los indicadores después de cambiar el estado', () => {
    fixture.detectChanges();

    component.solicitarCambioEstado(clientes[0]);
    component.confirmarCambioEstado();

    expect(component.totalClientes()).toBe(3);
    expect(component.clientesActivos()).toBe(1);
    expect(component.clientesInactivos()).toBe(2);

    const clienteInactivo = component.clientes().find(
      (item) => item.id === clientes[0].id,
    )!;

    component.solicitarCambioEstado(clienteInactivo);
    component.confirmarCambioEstado();

    expect(component.totalClientes()).toBe(3);
    expect(component.clientesActivos()).toBe(2);
    expect(component.clientesInactivos()).toBe(1);
  });

  it('debe actualizar el listado después de cambiar el estado', () => {
    fixture.detectChanges();

    component.solicitarCambioEstado(clientes[0]);
    component.confirmarCambioEstado();

    expect(
      clienteServiceMock.getClientes,
    ).toHaveBeenCalledTimes(2);

    expect(component.successMessage()).toBe(
      'Cliente desactivado correctamente.',
    );
  });

  it('debe mostrar el mensaje de éxito después de activar un cliente', () => {
    fixture.detectChanges();

    component.solicitarCambioEstado(clientes[2]);
    component.confirmarCambioEstado();

    expect(component.successMessage()).toBe(
      'Cliente activado correctamente.',
    );
  });

  it('debe impedir confirmar un cambio sin un cliente seleccionado', () => {
    fixture.detectChanges();

    component.confirmarCambioEstado();

    expect(
      clienteServiceMock.activarCliente,
    ).not.toHaveBeenCalled();

    expect(
      clienteServiceMock.desactivarCliente,
    ).not.toHaveBeenCalled();
  });

  it('debe impedir solicitudes simultáneas de cambio de estado', () => {
    const solicitud = new Subject<ClienteEstadoRespuesta>();

    clienteServiceMock.desactivarCliente.mockReturnValue(solicitud);

    fixture.detectChanges();

    component.solicitarCambioEstado(clientes[0]);

    component.confirmarCambioEstado();
    component.confirmarCambioEstado();

    expect(
      clienteServiceMock.desactivarCliente,
    ).toHaveBeenCalledTimes(1);

    expect(component.isChangingState()).toBe(true);

    clientesServidor = clientesServidor.map((cliente) =>
      cliente.id === clientes[0].id
        ? { ...cliente, activo: false }
        : cliente,
    );

    solicitud.next({
      mensaje: 'Cliente desactivado correctamente.',
      clienteId: clientes[0].id,
      activo: false,
    });

    solicitud.complete();

    expect(component.isChangingState()).toBe(false);
    expect(component.mostrarConfirmacionEstado()).toBe(false);
  });

  it('debe impedir cancelar mientras se cambia el estado', () => {
    const solicitud = new Subject<ClienteEstadoRespuesta>();

    clienteServiceMock.desactivarCliente.mockReturnValue(solicitud);

    fixture.detectChanges();

    component.solicitarCambioEstado(clientes[0]);
    component.confirmarCambioEstado();
    component.cancelarCambioEstado();

    expect(component.isChangingState()).toBe(true);
    expect(component.mostrarConfirmacionEstado()).toBe(true);
    expect(component.clienteCambioEstado()).toEqual(clientes[0]);

    solicitud.complete();
  });

  it('debe manejar errores de conexión durante el cambio de estado', () => {
    clienteServiceMock.desactivarCliente.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 0 })),
    );

    fixture.detectChanges();

    component.solicitarCambioEstado(clientes[0]);
    component.confirmarCambioEstado();

    expect(component.errorCambioEstado()).toBe(
      'No se pudo establecer conexión con el servidor.',
    );

    expect(component.isChangingState()).toBe(false);
    expect(component.mostrarConfirmacionEstado()).toBe(true);
    expect(component.clientes()[0].activo).toBe(true);
  });

  it('debe manejar el error 403 durante el cambio de estado', () => {
    clienteServiceMock.desactivarCliente.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 403 })),
    );

    fixture.detectChanges();

    component.solicitarCambioEstado(clientes[0]);
    component.confirmarCambioEstado();

    expect(component.errorCambioEstado()).toBe(
      'No tenés permisos para cambiar el estado del cliente.',
    );

    expect(component.mostrarConfirmacionEstado()).toBe(true);
    expect(component.isChangingState()).toBe(false);
  });

  it('debe manejar el error 409 y permitir reintentar el cambio de estado', () => {
    const mensaje = 'No se pudo cambiar el estado del cliente.';

    clienteServiceMock.desactivarCliente.mockReturnValueOnce(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: mensaje,
          }),
      ),
    );

    fixture.detectChanges();

    component.solicitarCambioEstado(clientes[0]);
    component.confirmarCambioEstado();

    expect(component.errorCambioEstado()).toBe(mensaje);
    expect(component.mostrarConfirmacionEstado()).toBe(true);
    expect(component.isChangingState()).toBe(false);
    expect(component.clientes()[0].activo).toBe(true);

    component.confirmarCambioEstado();

    expect(
      clienteServiceMock.desactivarCliente,
    ).toHaveBeenCalledTimes(2);

    expect(component.clientes()[0].activo).toBe(false);
    expect(component.errorCambioEstado()).toBe('');
    expect(component.mostrarConfirmacionEstado()).toBe(false);
  });

  it('debe mostrar los botones Activar y Desactivar según el estado', () => {
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    const botonesDesactivar =
      elemento.querySelectorAll<HTMLButtonElement>(
        '.btn-deactivate',
      );

    const botonesActivar =
      elemento.querySelectorAll<HTMLButtonElement>(
        '.btn-activate',
      );

    expect(botonesDesactivar.length).toBe(2);
    expect(botonesActivar.length).toBe(1);

    expect(botonesDesactivar[0].textContent).toContain(
      'Desactivar',
    );

    expect(botonesActivar[0].textContent).toContain(
      'Activar',
    );
  });

  it('debe abrir y cerrar la confirmación de estado mediante Escape', () => {
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    const boton =
      elemento.querySelector<HTMLButtonElement>('.btn-deactivate')!;

    boton.click();
    fixture.detectChanges();

    const modal = elemento.querySelector('[role="alertdialog"]')!;

    expect(modal).not.toBeNull();
    expect(modal.getAttribute('aria-modal')).toBe('true');
    expect(modal.textContent).toContain('Desactivar cliente');

    modal.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
      }),
    );

    fixture.detectChanges();

    expect(component.mostrarConfirmacionEstado()).toBe(false);
    expect(component.clienteCambioEstado()).toBeNull();

    expect(
      elemento.querySelector('[role="alertdialog"]'),
    ).toBeNull();

    expect(
      clienteServiceMock.desactivarCliente,
    ).not.toHaveBeenCalled();
  });

  it('debe bloquear Escape y los botones durante el cambio de estado', () => {
    const solicitud = new Subject<ClienteEstadoRespuesta>();

    clienteServiceMock.desactivarCliente.mockReturnValue(solicitud);

    fixture.detectChanges();

    component.solicitarCambioEstado(clientes[0]);
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    const botonConfirmar = elemento.querySelector<HTMLButtonElement>(
      '.confirmacion-footer .btn-confirmar',
    )!;

    const botonCancelar = elemento.querySelector<HTMLButtonElement>(
      '.confirmacion-footer .btn-secondary',
    )!;

    botonConfirmar.click();
    fixture.detectChanges();

    expect(component.isChangingState()).toBe(true);
    expect(botonConfirmar.disabled).toBe(true);
    expect(botonCancelar.disabled).toBe(true);
    expect(botonConfirmar.textContent).toContain('Desactivando...');

    const modal = elemento.querySelector('[role="alertdialog"]')!;

    modal.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
      }),
    );

    fixture.detectChanges();

    expect(component.mostrarConfirmacionEstado()).toBe(true);

    clientesServidor = clientesServidor.map((cliente) =>
      cliente.id === clientes[0].id
        ? { ...cliente, activo: false }
        : cliente,
    );

    solicitud.next({
      mensaje: 'Cliente desactivado correctamente.',
      clienteId: clientes[0].id,
      activo: false,
    });

    solicitud.complete();

    fixture.detectChanges();

    expect(component.isChangingState()).toBe(false);
    expect(component.mostrarConfirmacionEstado()).toBe(false);
    expect(component.clienteCambioEstado()).toBeNull();
  });
});