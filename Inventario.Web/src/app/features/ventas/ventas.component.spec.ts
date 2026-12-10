import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { VentasComponent } from './ventas.component';
import { VentaService } from '../../core/services/venta.service';
import { AuthService } from '../../core/services/auth.service';
import { VentaListado, VentaDetalle } from '../../models/venta.model';
import { Overlay } from '@angular/cdk/overlay';
import { CrearVentaResponse } from '../../models/venta.model';

describe('VentasComponent', () => {
  let component: VentasComponent;
  let fixture: ComponentFixture<VentasComponent>;

  const permisos = signal<string[]>([
    'VENTAS_VER',
    'VENTAS_GESTIONAR',
    'COBROS_REGISTRAR',
  ]);

  const ventasMock: VentaListado[] = [
    {
      id: 1,
      clienteId: 10,
      cliente: 'Cliente de prueba',
      fechaVenta: '2026-12-09T15:00:00Z',
      numeroComprobante: 'V-0001',
      estado: 'Borrador',
      total: 10000,
      cantidadProductos: 1,
    },
    {
      id: 2,
      clienteId: 20,
      cliente: 'Ferretería Central',
      fechaVenta: '2026-12-09T16:00:00Z',
      numeroComprobante: 'V-0002',
      estado: 'Confirmada',
      total: 25000,
      cantidadProductos: 3,
    },
    {
      id: 3,
      clienteId: null,
      cliente: 'Consumidor final',
      fechaVenta: '2026-12-09T17:00:00Z',
      numeroComprobante: null,
      estado: 'Confirmada',
      total: 15000,
      cantidadProductos: 2,
    },
    {
      id: 4,
      clienteId: 10,
      cliente: 'Cliente de prueba',
      fechaVenta: '2026-12-09T18:00:00Z',
      numeroComprobante: 'V-0004',
      estado: 'Anulada',
      total: 5000,
      cantidadProductos: 1,
    },
  ];

  const ventaServiceMock = {
  getVentas: vi.fn(),
  getVentaPorId: vi.fn(),
  getClientesVenta: vi.fn(),
  crearVenta: vi.fn(),
};
  describe('Integración del formulario de ventas', () => {
    it('debe iniciar con el formulario cerrado', () => {
      expect(component.mostrarFormulario()).toBe(false);
      expect(component.modalAbierto()).toBe(false);
    });

    it('debe abrir el formulario de nueva venta', () => {
      fixture.detectChanges();

      component.abrirFormulario();

      expect(component.mostrarFormulario()).toBe(true);
      expect(component.modalAbierto()).toBe(true);
    });

    it('debe bloquear el desplazamiento al abrir el formulario', () => {
      fixture.detectChanges();

      component.abrirFormulario();

      expect(
        scrollStrategyMock.enable,
      ).toHaveBeenCalledTimes(1);
    });

    it('debe cerrar el formulario', () => {
      fixture.detectChanges();

      component.abrirFormulario();
      component.cerrarFormulario();

      expect(component.mostrarFormulario()).toBe(false);
      expect(component.modalAbierto()).toBe(false);
    });

    it('debe liberar el desplazamiento al cerrar el formulario', () => {
      fixture.detectChanges();

      component.abrirFormulario();
      component.cerrarFormulario();

      expect(
        scrollStrategyMock.disable,
      ).toHaveBeenCalledTimes(1);
    });

    it('no debe abrir el formulario dos veces', () => {
      fixture.detectChanges();

      component.abrirFormulario();
      component.abrirFormulario();

      expect(
        scrollStrategyMock.enable,
      ).toHaveBeenCalledTimes(1);
    });

    it('no debe cerrar nuevamente un formulario cerrado', () => {
      fixture.detectChanges();

      component.cerrarFormulario();

      expect(
        scrollStrategyMock.disable,
      ).not.toHaveBeenCalled();
    });

    it('no debe abrir el formulario durante la carga', () => {
      const respuesta$ = new Subject<VentaListado[]>();

      ventaServiceMock.getVentas.mockReturnValue(
        respuesta$,
      );

      fixture.detectChanges();

      component.abrirFormulario();

      expect(component.mostrarFormulario()).toBe(false);

      expect(
        scrollStrategyMock.enable,
      ).not.toHaveBeenCalled();

      respuesta$.complete();
    });

    it('no debe abrir el formulario sin permiso de gestión', () => {
      permisos.set(['VENTAS_VER']);

      fixture.detectChanges();

      component.abrirFormulario();

      expect(component.mostrarFormulario()).toBe(false);
    });

    it('no debe abrir el formulario sin permiso de consulta', () => {
      permisos.set(['VENTAS_GESTIONAR']);

      fixture.detectChanges();

      component.abrirFormulario();

      expect(component.mostrarFormulario()).toBe(false);
    });

    it('debe limpiar los mensajes al abrir el formulario', () => {
      fixture.detectChanges();

      component.errorMessage.set('Error anterior');
      component.successMessage.set('Éxito anterior');

      component.abrirFormulario();

      expect(component.errorMessage()).toBe('');
      expect(component.successMessage()).toBe('');
    });

    it('debe cerrar el formulario al crear una venta', () => {
      fixture.detectChanges();

      component.abrirFormulario();
      component.onVentaCreada(ventaCreadaMock);

      expect(component.mostrarFormulario()).toBe(false);
      expect(component.modalAbierto()).toBe(false);
    });

    it('debe mostrar el mensaje de éxito al crear una venta', () => {
      fixture.detectChanges();

      component.abrirFormulario();
      component.onVentaCreada(ventaCreadaMock);

      expect(component.successMessage()).toBe(
        ventaCreadaMock.mensaje,
      );
    });

    it('debe actualizar el listado al crear una venta', () => {
      fixture.detectChanges();

      component.abrirFormulario();
      component.onVentaCreada(ventaCreadaMock);

      expect(
        ventaServiceMock.getVentas,
      ).toHaveBeenCalledTimes(2);
    });

    it('debe limpiar los filtros al crear una venta', () => {
      fixture.detectChanges();

      component.actualizarBusqueda('cliente');
      component.cambiarFiltroEstado('Confirmada');
      component.cambiarFiltroCliente(10);

      component.abrirFormulario();
      component.onVentaCreada(ventaCreadaMock);

      expect(component.busqueda()).toBe('');
      expect(component.filtroEstado()).toBe('todos');
      expect(component.filtroCliente()).toBe('todos');
    });

    it('debe permitir cerrar el mensaje de éxito', () => {
      component.successMessage.set(
        ventaCreadaMock.mensaje,
      );

      component.cerrarMensajeExito();

      expect(component.successMessage()).toBe('');
    });

    it('debe limpiar el mensaje de éxito al actualizar', () => {
      fixture.detectChanges();

      component.successMessage.set(
        ventaCreadaMock.mensaje,
      );

      component.actualizarListado();

      expect(component.successMessage()).toBe('');
    });

    it('no debe actualizar el listado con el formulario abierto', () => {
      fixture.detectChanges();

      component.abrirFormulario();
      component.actualizarListado();

      expect(
        ventaServiceMock.getVentas,
      ).toHaveBeenCalledTimes(1);
    });

    it('debe mostrar el botón Nueva venta con permiso de gestión', () => {
      fixture.detectChanges();

      const boton = fixture.nativeElement.querySelector(
        '.btn-nueva-venta',
      ) as HTMLButtonElement;

      expect(boton).toBeTruthy();
      expect(boton.disabled).toBe(false);

      expect(boton.textContent).toContain(
        'Nueva venta',
      );
    });

    it('debe ocultar el botón Nueva venta sin permiso de gestión', () => {
      permisos.set(['VENTAS_VER']);

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector(
          '.btn-nueva-venta',
        ),
      ).toBeNull();
    });

    it('debe abrir el formulario al pulsar Nueva venta', () => {
      fixture.detectChanges();

      const boton = fixture.nativeElement.querySelector(
        '.btn-nueva-venta',
      ) as HTMLButtonElement;

      boton.click();

      fixture.detectChanges();

      expect(component.mostrarFormulario()).toBe(true);

      expect(
        fixture.nativeElement.querySelector(
          'app-venta-formulario',
        ),
      ).toBeTruthy();
    });

    it('debe renderizar el contenedor del modal', () => {
      fixture.detectChanges();

      component.abrirFormulario();

      fixture.detectChanges();

      const modal = fixture.nativeElement.querySelector(
        '.modal-container',
      ) as HTMLElement;

      expect(modal).toBeTruthy();
      expect(modal.getAttribute('role')).toBe('dialog');
      expect(modal.getAttribute('aria-modal')).toBe('true');

      expect(
        modal.getAttribute('aria-labelledby'),
      ).toBe('venta-formulario-titulo');
    });

    it('debe deshabilitar Nueva venta con el modal abierto', () => {
      fixture.detectChanges();

      component.abrirFormulario();

      fixture.detectChanges();

      const boton = fixture.nativeElement.querySelector(
        '.btn-nueva-venta',
      ) as HTMLButtonElement;

      expect(boton.disabled).toBe(true);
    });

    it('debe deshabilitar Actualizar con el modal abierto', () => {
      fixture.detectChanges();

      component.abrirFormulario();

      fixture.detectChanges();

      const boton = fixture.nativeElement.querySelector(
        '.header-actions .btn-secondary',
      ) as HTMLButtonElement;

      expect(boton.disabled).toBe(true);
    });

    it('debe cerrar el formulario mediante el botón Cancelar', () => {
      fixture.detectChanges();

      component.abrirFormulario();

      fixture.detectChanges();

      const boton = fixture.nativeElement.querySelector(
        'app-venta-formulario .modal-footer .btn-secondary',
      ) as HTMLButtonElement;

      boton.click();

      fixture.detectChanges();

      expect(component.mostrarFormulario()).toBe(false);
    });

    it('debe cerrar el formulario mediante ESC', () => {
      fixture.detectChanges();

      component.abrirFormulario();

      fixture.detectChanges();

      const modal = fixture.nativeElement.querySelector(
        '.modal-container',
      ) as HTMLElement;

      modal.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
          cancelable: true,
        }),
      );

      fixture.detectChanges();

      expect(component.mostrarFormulario()).toBe(false);
    });

    it('debe eliminar el modal del DOM al cerrarlo', () => {
      fixture.detectChanges();

      component.abrirFormulario();

      fixture.detectChanges();

      component.cerrarFormulario();

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector(
          '.modal-overlay',
        ),
      ).toBeNull();
    });

    it('debe renderizar el mensaje de éxito', () => {
      fixture.detectChanges();

      component.successMessage.set(
        ventaCreadaMock.mensaje,
      );

      fixture.detectChanges();

      const alerta = fixture.nativeElement.querySelector(
        '.alert-success',
      ) as HTMLElement;

      expect(alerta).toBeTruthy();

      expect(alerta.textContent).toContain(
        ventaCreadaMock.mensaje,
      );
    });

    it('debe cerrar el mensaje de éxito desde la interfaz', () => {
      fixture.detectChanges();

      component.successMessage.set(
        ventaCreadaMock.mensaje,
      );

      fixture.detectChanges();

      const boton = fixture.nativeElement.querySelector(
        '.alert-success .alert-close',
      ) as HTMLButtonElement;

      boton.click();

      fixture.detectChanges();

      expect(component.successMessage()).toBe('');
    });

    it('debe liberar el desplazamiento al destruir el componente', () => {
      fixture.detectChanges();

      component.abrirFormulario();

      fixture.destroy();

      expect(
        scrollStrategyMock.disable,
      ).toHaveBeenCalledTimes(1);
    });
  });
const scrollStrategyMock = {
  enable: vi.fn(),
  disable: vi.fn(),
};

const overlayMock = {
  scrollStrategies: {
    block: vi.fn(() => scrollStrategyMock),
  },
};

const ventaCreadaMock: CrearVentaResponse = {
  mensaje: 'Venta registrada correctamente.',
  id: 5,
  clienteId: null,
  cliente: 'Consumidor final',
  fechaVenta: '2026-12-09T15:00:00Z',
  numeroComprobante: null,
  estado: 'Borrador',
  total: 0,
};

  const authServiceMock = {
    hasPermission: vi.fn(
      (codigo: string) => permisos().includes(codigo),
    ),
  };

beforeEach(async () => {
  vi.clearAllMocks();

  permisos.set([
    'VENTAS_VER',
    'VENTAS_GESTIONAR',
    'COBROS_REGISTRAR',
  ]);

  ventaServiceMock.getVentas.mockReturnValue(
    of(ventasMock),
  );

  ventaServiceMock.getVentaPorId.mockImplementation((id: number) => {
    const venta = ventasMock.find(item => item.id === id);

    if (!venta) {
      return throwError(() => new HttpErrorResponse({ status: 404 }));
    }

    const detalle: VentaDetalle = {
      ...venta,
      detalles: [],
    };

    return of(detalle);
  });

  ventaServiceMock.getClientesVenta.mockReturnValue(
    of([]),
  );

  ventaServiceMock.crearVenta.mockReturnValue(
    of(ventaCreadaMock),
  );

  await TestBed.configureTestingModule({
    imports: [VentasComponent],
    providers: [
      {
        provide: VentaService,
        useValue: ventaServiceMock,
      },
      {
        provide: AuthService,
        useValue: authServiceMock,
      },
      {
        provide: Overlay,
        useValue: overlayMock,
      },
    ],
  }).compileComponents();

  fixture = TestBed.createComponent(VentasComponent);
  component = fixture.componentInstance;
});

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debe cargar las ventas al inicializar', () => {
    fixture.detectChanges();

    expect(
      ventaServiceMock.getVentas,
    ).toHaveBeenCalledTimes(1);

    expect(component.ventas()).toEqual(ventasMock);
    expect(component.isLoading()).toBe(false);
  });

  it('debe calcular el total de ventas', () => {
    fixture.detectChanges();

    expect(component.totalVentas()).toBe(4);
  });

  it('debe calcular las ventas en borrador', () => {
    fixture.detectChanges();

    expect(component.ventasBorrador()).toBe(1);
  });

  it('debe calcular las ventas confirmadas', () => {
    fixture.detectChanges();

    expect(component.ventasConfirmadas()).toBe(2);
  });

  it('debe calcular las ventas anuladas', () => {
    fixture.detectChanges();

    expect(component.ventasAnuladas()).toBe(1);
  });

  it('debe calcular únicamente el importe confirmado', () => {
    fixture.detectChanges();

    expect(component.importeConfirmado()).toBe(40000);
  });

  it('debe calcular los indicadores con una lista vacía', () => {
    ventaServiceMock.getVentas.mockReturnValue(of([]));

    fixture.detectChanges();

    expect(component.totalVentas()).toBe(0);
    expect(component.ventasBorrador()).toBe(0);
    expect(component.ventasConfirmadas()).toBe(0);
    expect(component.ventasAnuladas()).toBe(0);
    expect(component.importeConfirmado()).toBe(0);
  });

  it('debe mostrar todas las ventas inicialmente', () => {
    fixture.detectChanges();

    expect(component.ventasFiltradas()).toEqual(
      ventasMock,
    );
  });

  it('debe buscar ventas por nombre de cliente', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('ferretería');

    expect(component.ventasFiltradas()).toEqual([
      ventasMock[1],
    ]);
  });

  it('debe buscar ventas sin distinguir mayúsculas', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('CLIENTE DE PRUEBA');

    expect(component.ventasFiltradas()).toEqual([
      ventasMock[0],
      ventasMock[3],
    ]);
  });

  it('debe ignorar espacios externos en la búsqueda', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('  ferretería  ');

    expect(component.ventasFiltradas()).toEqual([
      ventasMock[1],
    ]);
  });

  it('debe buscar una venta por comprobante', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('V-0004');

    expect(component.ventasFiltradas()).toEqual([
      ventasMock[3],
    ]);
  });

  it('debe buscar una venta por ID', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('4');

    expect(component.ventasFiltradas()).toEqual([
      ventasMock[3],
    ]);
  });

  it('debe buscar ventas a consumidor final', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('consumidor final');

    expect(component.ventasFiltradas()).toEqual([
      ventasMock[2],
    ]);
  });

  it('debe devolver todas las ventas con espacios en la búsqueda', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('   ');

    expect(component.ventasFiltradas()).toEqual(
      ventasMock,
    );
  });

  it('debe devolver una lista vacía si no hay coincidencias', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('inexistente');

    expect(component.ventasFiltradas()).toEqual([]);
  });

  it.each([
    'Borrador',
    'Confirmada',
    'Anulada',
  ] as const)(
    'debe filtrar ventas por estado %s',
    estado => {
      fixture.detectChanges();

      component.cambiarFiltroEstado(estado);

      expect(component.ventasFiltradas()).toEqual(
        ventasMock.filter(venta =>
          venta.estado === estado,
        ),
      );
    },
  );

  it('debe volver a mostrar todos los estados', () => {
    fixture.detectChanges();

    component.cambiarFiltroEstado('Confirmada');
    component.cambiarFiltroEstado('todos');

    expect(component.ventasFiltradas()).toEqual(
      ventasMock,
    );
  });

  it('debe obtener clientes únicos ordenados por nombre', () => {
    fixture.detectChanges();

    expect(component.clientesDisponibles()).toEqual([
      {
        id: 10,
        nombre: 'Cliente de prueba',
      },
      {
        id: 20,
        nombre: 'Ferretería Central',
      },
    ]);
  });

  it('no debe incluir consumidor final como cliente registrado', () => {
    fixture.detectChanges();

    expect(
      component.clientesDisponibles().some(
        cliente => cliente.nombre === 'Consumidor final',
      ),
    ).toBe(false);
  });

  it('debe filtrar por cliente registrado', () => {
    fixture.detectChanges();

    component.cambiarFiltroCliente(10);

    expect(component.ventasFiltradas()).toEqual([
      ventasMock[0],
      ventasMock[3],
    ]);
  });

  it('debe filtrar por consumidor final', () => {
    fixture.detectChanges();

    component.cambiarFiltroCliente('consumidor-final');

    expect(component.ventasFiltradas()).toEqual([
      ventasMock[2],
    ]);
  });

  it('debe mostrar todos los clientes al quitar el filtro', () => {
    fixture.detectChanges();

    component.cambiarFiltroCliente(10);
    component.cambiarFiltroCliente('todos');

    expect(component.ventasFiltradas()).toEqual(
      ventasMock,
    );
  });

  it('debe combinar búsqueda, estado y cliente', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('cliente');
    component.cambiarFiltroEstado('Anulada');
    component.cambiarFiltroCliente(10);

    expect(component.ventasFiltradas()).toEqual([
      ventasMock[3],
    ]);
  });

  it('debe mantener los indicadores generales al filtrar', () => {
    fixture.detectChanges();

    component.cambiarFiltroEstado('Confirmada');

    expect(component.ventasFiltradas()).toHaveLength(2);
    expect(component.totalVentas()).toBe(4);
    expect(component.importeConfirmado()).toBe(40000);
  });

  it('debe detectar filtros activos', () => {
    fixture.detectChanges();

    expect(component.hayFiltrosActivos()).toBe(false);

    component.actualizarBusqueda('cliente');

    expect(component.hayFiltrosActivos()).toBe(true);
  });

  it('debe detectar un filtro de estado activo', () => {
    fixture.detectChanges();

    component.cambiarFiltroEstado('Anulada');

    expect(component.hayFiltrosActivos()).toBe(true);
  });

  it('debe detectar un filtro de cliente activo', () => {
    fixture.detectChanges();

    component.cambiarFiltroCliente(10);

    expect(component.hayFiltrosActivos()).toBe(true);
  });

  it('debe limpiar todos los filtros', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('cliente');
    component.cambiarFiltroEstado('Borrador');
    component.cambiarFiltroCliente(10);

    component.limpiarFiltros();

    expect(component.busqueda()).toBe('');
    expect(component.filtroEstado()).toBe('todos');
    expect(component.filtroCliente()).toBe('todos');
    expect(component.hayFiltrosActivos()).toBe(false);

    expect(component.ventasFiltradas()).toEqual(
      ventasMock,
    );
  });

  it('debe actualizar el listado', () => {
    fixture.detectChanges();

    component.actualizarListado();

    expect(
      ventaServiceMock.getVentas,
    ).toHaveBeenCalledTimes(2);
  });

  it('debe mantener los filtros durante la actualización', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('cliente');
    component.cambiarFiltroEstado('Borrador');
    component.cambiarFiltroCliente(10);

    component.actualizarListado();

    expect(component.busqueda()).toBe('cliente');
    expect(component.filtroEstado()).toBe('Borrador');
    expect(component.filtroCliente()).toBe(10);
  });

  it('debe limpiar un cliente que ya no existe en el listado', () => {
    fixture.detectChanges();

    component.cambiarFiltroCliente(10);

    ventaServiceMock.getVentas.mockReturnValue(
      of([ventasMock[1]]),
    );

    component.actualizarListado();

    expect(component.filtroCliente()).toBe('todos');
    expect(component.ventasFiltradas()).toEqual([
      ventasMock[1],
    ]);
  });

  it('debe activar el estado de carga', () => {
    const respuesta$ = new Subject<VentaListado[]>();

    ventaServiceMock.getVentas.mockReturnValue(
      respuesta$,
    );

    fixture.detectChanges();

    expect(component.isLoading()).toBe(true);

    respuesta$.next(ventasMock);
    respuesta$.complete();

    expect(component.isLoading()).toBe(false);
  });

  it('debe evitar solicitudes simultáneas', () => {
    const respuesta$ = new Subject<VentaListado[]>();

    ventaServiceMock.getVentas.mockReturnValue(
      respuesta$,
    );

    fixture.detectChanges();

    component.actualizarListado();
    component.actualizarListado();

    expect(
      ventaServiceMock.getVentas,
    ).toHaveBeenCalledTimes(1);

    respuesta$.complete();
  });

  it('debe finalizar la carga después de un error', () => {
    ventaServiceMock.getVentas.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 500,
        }),
      ),
    );

    fixture.detectChanges();

    expect(component.isLoading()).toBe(false);
    expect(component.errorCarga()).toBe(true);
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
      'No tenés permisos para consultar ventas.',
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
      'No se pudo cargar el listado de ventas.',
    ],
  ] as const)(
    'debe manejar el error HTTP %s',
    (status, mensaje) => {
      ventaServiceMock.getVentas.mockReturnValue(
        throwError(() =>
          new HttpErrorResponse({
            status,
          }),
        ),
      );

      fixture.detectChanges();

      expect(component.errorMessage()).toBe(mensaje);
      expect(component.errorCarga()).toBe(true);
      expect(component.isLoading()).toBe(false);
    },
  );

  it.each([400, 409])(
    'debe mostrar el mensaje del backend para el error %s',
    status => {
      ventaServiceMock.getVentas.mockReturnValue(
        throwError(() =>
          new HttpErrorResponse({
            status,
            error: 'Mensaje personalizado del backend.',
          }),
        ),
      );

      fixture.detectChanges();

      expect(component.errorMessage()).toBe(
        'Mensaje personalizado del backend.',
      );
    },
  );

  it('debe permitir cerrar el mensaje de error', () => {
    component.errorMessage.set('Error de prueba');

    component.cerrarMensajeError();

    expect(component.errorMessage()).toBe('');
  });

  it('debe mantener el estado de error al cerrar el mensaje', () => {
    component.errorCarga.set(true);
    component.errorMessage.set('Error de prueba');

    component.cerrarMensajeError();

    expect(component.errorCarga()).toBe(true);
  });

  it('debe recuperarse de un error al actualizar', () => {
    ventaServiceMock.getVentas.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 500,
        }),
      ),
    );

    fixture.detectChanges();

    ventaServiceMock.getVentas.mockReturnValue(
      of(ventasMock),
    );

    component.actualizarListado();

    expect(component.errorMessage()).toBe('');
    expect(component.errorCarga()).toBe(false);
    expect(component.ventas()).toEqual(ventasMock);
  });

  it('debe reconocer todos los permisos de ventas', () => {
    fixture.detectChanges();

    expect(component.puedeVerVentas()).toBe(true);
    expect(component.puedeGestionarVentas()).toBe(true);
    expect(component.puedeRegistrarCobros()).toBe(true);
  });

  it('debe admitir un usuario con permiso de solo lectura', () => {
    permisos.set(['VENTAS_VER']);

    fixture.detectChanges();

    expect(component.puedeVerVentas()).toBe(true);
    expect(component.puedeGestionarVentas()).toBe(false);
    expect(component.puedeRegistrarCobros()).toBe(false);

    expect(
      ventaServiceMock.getVentas,
    ).toHaveBeenCalledTimes(1);
  });

  it('debe reconocer el permiso de cobros independientemente', () => {
    permisos.set([
      'VENTAS_VER',
      'COBROS_REGISTRAR',
    ]);

    fixture.detectChanges();

    expect(component.puedeVerVentas()).toBe(true);
    expect(component.puedeGestionarVentas()).toBe(false);
    expect(component.puedeRegistrarCobros()).toBe(true);
  });

  it('no debe consultar ventas sin permiso de lectura', () => {
    permisos.set([]);

    fixture.detectChanges();

    expect(component.puedeVerVentas()).toBe(false);

    expect(
      ventaServiceMock.getVentas,
    ).not.toHaveBeenCalled();
  });

  it('no debe actualizar el listado sin permiso de lectura', () => {
    permisos.set([]);

    fixture.detectChanges();

    component.actualizarListado();

    expect(
      ventaServiceMock.getVentas,
    ).not.toHaveBeenCalled();
  });

  it('debe reaccionar ante cambios de permisos', () => {
    expect(component.puedeGestionarVentas()).toBe(true);

    permisos.set(['VENTAS_VER']);

    expect(component.puedeGestionarVentas()).toBe(false);
    expect(component.puedeRegistrarCobros()).toBe(false);
  });

  it('debe formatear importes en pesos argentinos', () => {
    const esperado = new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(25000);

    expect(component.formatearMoneda(25000)).toBe(
      esperado,
    );
  });

  it('debe formatear un importe igual a cero', () => {
    const esperado = new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(0);

    expect(component.formatearMoneda(0)).toBe(esperado);
  });

  it('debe formatear fechas UTC en horario argentino', () => {
    const fecha = '2026-12-09T15:00:00Z';

    const esperado = new Intl.DateTimeFormat('es-AR', {
      dateStyle: 'short',
      timeStyle: 'short',
      hourCycle: 'h23',
      timeZone: 'America/Argentina/Cordoba',
    }).format(new Date(fecha));

    expect(component.formatearFecha(fecha)).toBe(
      esperado,
    );
  });

  it('debe interpretar como UTC una fecha sin zona horaria', () => {
    expect(
      component.formatearFecha(
        '2026-12-09T15:00:00',
      ),
    ).toBe(
      component.formatearFecha(
        '2026-12-09T15:00:00Z',
      ),
    );
  });

  it('debe conservar una fecha con zona horaria explícita', () => {
    expect(
      component.formatearFecha(
        '2026-12-09T12:00:00-03:00',
      ),
    ).toBe(
      component.formatearFecha(
        '2026-12-09T15:00:00Z',
      ),
    );
  });

  it.each(['', 'fecha-invalida'])(
    'debe manejar una fecha inválida: %s',
    fecha => {
      expect(component.formatearFecha(fecha)).toBe(
        'Sin información',
      );
    },
  );

  it('debe mostrar el título del módulo', () => {
    fixture.detectChanges();

    const titulo = fixture.nativeElement.querySelector(
      'h1',
    ) as HTMLElement;

    expect(titulo.textContent?.trim()).toBe('Ventas');
  });

  it('debe renderizar las cuatro tarjetas de resumen', () => {
    fixture.detectChanges();

    const tarjetas = fixture.nativeElement.querySelectorAll(
      '.stat-card',
    );

    expect(tarjetas).toHaveLength(4);
  });

  it('debe renderizar las filas del listado', () => {
    fixture.detectChanges();

    const filas = fixture.nativeElement.querySelectorAll(
      '.ventas-table tbody tr',
    );

    expect(filas).toHaveLength(4);
  });

  it('debe mostrar el estado de cada venta', () => {
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll(
        '.status-draft',
      ),
    ).toHaveLength(1);

    expect(
      fixture.nativeElement.querySelectorAll(
        '.status-confirmed',
      ),
    ).toHaveLength(2);

    expect(
      fixture.nativeElement.querySelectorAll(
        '.status-cancelled',
      ),
    ).toHaveLength(1);
  });

  it('debe mostrar consumidor final cuando no existe cliente asociado', () => {
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Consumidor final',
    );

    expect(fixture.nativeElement.textContent).toContain(
      'Sin cliente asociado',
    );
  });

  it('debe mostrar las ventas sin comprobante', () => {
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Sin comprobante',
    );
  });

  it('debe actualizar las filas al aplicar un filtro', () => {
    fixture.detectChanges();

    component.cambiarFiltroEstado('Confirmada');

    fixture.detectChanges();

    const filas = fixture.nativeElement.querySelectorAll(
      '.ventas-table tbody tr',
    );

    expect(filas).toHaveLength(2);
  });

  it('debe mostrar un mensaje cuando no existen ventas', () => {
    ventaServiceMock.getVentas.mockReturnValue(of([]));

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'No hay ventas registradas',
    );
  });

  it('debe mostrar un mensaje cuando los filtros no coinciden', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('inexistente');

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'No se encontraron resultados',
    );
  });

  it('debe mostrar el indicador de carga', () => {
    const respuesta$ = new Subject<VentaListado[]>();

    ventaServiceMock.getVentas.mockReturnValue(
      respuesta$,
    );

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        '.loading-spinner',
      ),
    ).toBeTruthy();

    respuesta$.complete();
  });

  it('debe deshabilitar Actualizar durante la carga', () => {
    const respuesta$ = new Subject<VentaListado[]>();

    ventaServiceMock.getVentas.mockReturnValue(
      respuesta$,
    );

    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      '.header-actions button',
    ) as HTMLButtonElement;

    expect(boton.disabled).toBe(true);

    respuesta$.complete();
  });

  it('debe deshabilitar Limpiar filtros inicialmente', () => {
    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      '.btn-clear',
    ) as HTMLButtonElement;

    expect(boton.disabled).toBe(true);
  });

  it('debe habilitar Limpiar filtros cuando existe un filtro activo', () => {
    fixture.detectChanges();

    component.actualizarBusqueda('cliente');

    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      '.btn-clear',
    ) as HTMLButtonElement;

    expect(boton.disabled).toBe(false);
  });

  it('debe ocultar el listado sin permiso de lectura', () => {
    permisos.set([]);

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        '.ventas-panel',
      ),
    ).toBeNull();

    expect(fixture.nativeElement.textContent).toContain(
      'No tenés permisos para consultar ventas.',
    );
  });

  it('debe cancelar una solicitud pendiente al destruirse', () => {
    const respuesta$ = new Subject<VentaListado[]>();

    ventaServiceMock.getVentas.mockReturnValue(
      respuesta$,
    );

    fixture.detectChanges();

    fixture.destroy();

    respuesta$.next(ventasMock);
    respuesta$.complete();

    expect(component.ventas()).toEqual([]);
    expect(component.isLoading()).toBe(false);
  });

  describe('Integración del detalle de venta', () => {
    it('debe iniciar con el detalle cerrado', () => {
      expect(component.mostrarDetalle()).toBe(false);
      expect(component.ventaSeleccionada()).toBeNull();
      expect(component.modalAbierto()).toBe(false);
    });

    it('debe seleccionar la venta al abrir el detalle', () => {
      fixture.detectChanges();

      component.abrirDetalle(ventasMock[0]);

      expect(component.ventaSeleccionada()).toEqual(ventasMock[0]);
      expect(component.mostrarDetalle()).toBe(true);
      expect(component.modalAbierto()).toBe(true);
    });

    it('debe bloquear el desplazamiento al abrir el detalle', () => {
      fixture.detectChanges();

      component.abrirDetalle(ventasMock[0]);

      expect(scrollStrategyMock.enable).toHaveBeenCalledTimes(1);
    });

    it('debe cerrar el detalle y limpiar la selección', () => {
      fixture.detectChanges();

      component.abrirDetalle(ventasMock[0]);
      component.cerrarDetalle();

      expect(component.mostrarDetalle()).toBe(false);
      expect(component.ventaSeleccionada()).toBeNull();
      expect(component.modalAbierto()).toBe(false);
      expect(scrollStrategyMock.disable).toHaveBeenCalledTimes(1);
    });

    it('no debe liberar el desplazamiento si el detalle ya está cerrado', () => {
      component.cerrarDetalle();

      expect(scrollStrategyMock.disable).not.toHaveBeenCalled();
    });

    it('no debe reemplazar la venta seleccionada con otro detalle abierto', () => {
      fixture.detectChanges();

      component.abrirDetalle(ventasMock[0]);
      component.abrirDetalle(ventasMock[1]);

      expect(component.ventaSeleccionada()).toEqual(ventasMock[0]);
      expect(scrollStrategyMock.enable).toHaveBeenCalledTimes(1);
    });

    it.each([0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])(
      'no debe abrir el detalle con ID inválido: %s',
      id => {
        fixture.detectChanges();

        component.abrirDetalle({ ...ventasMock[0], id });

        expect(component.mostrarDetalle()).toBe(false);
        expect(component.ventaSeleccionada()).toBeNull();
        expect(scrollStrategyMock.enable).not.toHaveBeenCalled();
      },
    );

    it('no debe abrir el detalle durante la carga', () => {
      const respuesta$ = new Subject<VentaListado[]>();
      ventaServiceMock.getVentas.mockReturnValue(respuesta$);

      fixture.detectChanges();

      component.abrirDetalle(ventasMock[0]);

      expect(component.mostrarDetalle()).toBe(false);
      respuesta$.complete();
    });

    it('no debe abrir el detalle si falló la carga', () => {
      ventaServiceMock.getVentas.mockReturnValue(
        throwError(() => new HttpErrorResponse({ status: 500 })),
      );

      fixture.detectChanges();

      component.abrirDetalle(ventasMock[0]);

      expect(component.mostrarDetalle()).toBe(false);
    });

    it('no debe abrir el detalle sin permiso de consulta', () => {
      permisos.set(['VENTAS_GESTIONAR']);

      fixture.detectChanges();

      component.abrirDetalle(ventasMock[0]);

      expect(component.mostrarDetalle()).toBe(false);
    });

    it('debe abrir el detalle con permiso de consulta solamente', () => {
      permisos.set(['VENTAS_VER']);

      fixture.detectChanges();

      component.abrirDetalle(ventasMock[0]);

      expect(component.mostrarDetalle()).toBe(true);
    });

    it('no debe abrir el detalle con el formulario abierto', () => {
      fixture.detectChanges();

      component.abrirFormulario();
      component.abrirDetalle(ventasMock[0]);

      expect(component.mostrarDetalle()).toBe(false);
      expect(component.mostrarFormulario()).toBe(true);
    });

    it('no debe abrir el formulario con el detalle abierto', () => {
      fixture.detectChanges();

      component.abrirDetalle(ventasMock[0]);
      component.abrirFormulario();

      expect(component.mostrarFormulario()).toBe(false);
      expect(component.mostrarDetalle()).toBe(true);
    });

    it('no debe actualizar manualmente el listado con el detalle abierto', () => {
      fixture.detectChanges();

      component.abrirDetalle(ventasMock[0]);
      component.actualizarListado();

      expect(ventaServiceMock.getVentas).toHaveBeenCalledTimes(1);
    });

    it('debe mostrar el mensaje y recargar el listado al actualizar una venta', () => {
      fixture.detectChanges();

      component.abrirDetalle(ventasMock[0]);
      component.onVentaActualizada('Venta actualizada.');

      expect(component.successMessage()).toBe('Venta actualizada.');
      expect(ventaServiceMock.getVentas).toHaveBeenCalledTimes(2);
      expect(component.mostrarDetalle()).toBe(true);
    });

    it('debe conservar los filtros al actualizar una venta', () => {
      fixture.detectChanges();

      component.actualizarBusqueda('cliente');
      component.cambiarFiltroEstado('Borrador');
      component.cambiarFiltroCliente(10);
      component.abrirDetalle(ventasMock[0]);
      component.onVentaActualizada('Venta actualizada.');

      expect(component.busqueda()).toBe('cliente');
      expect(component.filtroEstado()).toBe('Borrador');
      expect(component.filtroCliente()).toBe(10);
    });

    it('debe renderizar la columna Acciones y un botón por venta', () => {
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('.actions-header')?.textContent).toContain('Acciones');
      expect(fixture.nativeElement.querySelectorAll('.btn-detalle')).toHaveLength(4);
    });

    it('debe abrir el detalle al pulsar Ver detalle y consultar su ID', () => {
      fixture.detectChanges();

      const boton = fixture.nativeElement.querySelector('.btn-detalle') as HTMLButtonElement;
      boton.click();
      fixture.detectChanges();

      expect(component.mostrarDetalle()).toBe(true);
      expect(ventaServiceMock.getVentaPorId).toHaveBeenCalledWith(1);
      expect(fixture.nativeElement.querySelector('app-venta-detalle')).toBeTruthy();
    });

    it('debe renderizar un diálogo accesible para el detalle', () => {
      fixture.detectChanges();

      component.abrirDetalle(ventasMock[0]);
      fixture.detectChanges();

      const modal = fixture.nativeElement.querySelector('.modal-container-detalle') as HTMLElement;

      expect(modal.getAttribute('role')).toBe('dialog');
      expect(modal.getAttribute('aria-modal')).toBe('true');
      expect(modal.getAttribute('aria-labelledby')).toBe('venta-detalle-titulo');
    });

    it('debe deshabilitar los botones de apertura mientras el detalle está abierto', () => {
      fixture.detectChanges();

      component.abrirDetalle(ventasMock[0]);
      fixture.detectChanges();

      const botones = fixture.nativeElement.querySelectorAll('.btn-detalle, .btn-nueva-venta, .header-actions .btn-secondary') as NodeListOf<HTMLButtonElement>;

      expect(botones.length).toBe(6);
      expect(Array.from(botones).every(boton => boton.disabled)).toBe(true);
    });

    it('debe cerrar el detalle mediante el botón Cerrar', () => {
      fixture.detectChanges();

      component.abrirDetalle(ventasMock[0]);
      fixture.detectChanges();

      const boton = fixture.nativeElement.querySelector('app-venta-detalle .btn-close') as HTMLButtonElement;

      boton.click();
      fixture.detectChanges();

      expect(component.mostrarDetalle()).toBe(false);
      expect(fixture.nativeElement.querySelector('app-venta-detalle')).toBeNull();
    });

    it('debe cerrar el detalle mediante ESC', () => {
      fixture.detectChanges();

      component.abrirDetalle(ventasMock[0]);
      fixture.detectChanges();

      document.dispatchEvent(new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      }));

      fixture.detectChanges();

      expect(component.mostrarDetalle()).toBe(false);
      expect(component.ventaSeleccionada()).toBeNull();
    });

    it('debe liberar el desplazamiento al destruir el componente con el detalle abierto', () => {
      fixture.detectChanges();

      component.abrirDetalle(ventasMock[0]);
      fixture.destroy();

      expect(scrollStrategyMock.disable).toHaveBeenCalledTimes(1);
    });
  });
});
