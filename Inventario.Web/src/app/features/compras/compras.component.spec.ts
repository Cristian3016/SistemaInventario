import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Subject, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { By } from '@angular/platform-browser';
import { Overlay } from '@angular/cdk/overlay';

import { ComprasComponent } from './compras.component';
import { CompraService } from '../../core/services/compra.service';

import {
  Compra,
  CompraDetalle,
  CrearCompraRespuesta,
  ProveedorCompra,
} from '../../models/compra.model';

import {
  CompraFormularioComponent,
} from './compra-formulario/compra-formulario.component';

import {
  CompraDetalleComponent,
} from './compra-detalle/compra-detalle.component';

describe('ComprasComponent', () => {
  let component: ComprasComponent;
  let fixture: ComponentFixture<ComprasComponent>;

  const compras: Compra[] = [
    {
      id: 101,
      proveedorId: 1,
      proveedor: 'Distribuidora Ferretera',
      fechaCompra: '2026-12-07T16:00:00Z',
      numeroComprobante: 'FC-001',
      estado: 'Confirmada',
      total: 125000.5,
      cantidadProductos: 3,
    },
    {
      id: 102,
      proveedorId: 2,
      proveedor: 'Herramientas del Centro',
      fechaCompra: '2026-12-07T17:00:00Z',
      numeroComprobante: 'FC-002',
      estado: 'Borrador',
      total: 35000,
      cantidadProductos: 2,
    },
    {
      id: 103,
      proveedorId: 3,
      proveedor: 'Materiales Industriales',
      fechaCompra: '2026-12-07T18:00:00Z',
      numeroComprobante: null,
      estado: 'Anulada',
      total: 15000,
      cantidadProductos: 1,
    },
  ];

  const compraServiceMock = {
    getCompras: vi.fn(),
    getCompraPorId: vi.fn(),
    crearCompra: vi.fn(),
    getProveedoresCompra: vi.fn(),
  };

  const proveedor: ProveedorCompra = {
    id: 1,
    razonSocial: 'Distribuidora Ferretera',
    cuit: null,
    activo: true,
  };

  const compraCreada: CrearCompraRespuesta = {
    mensaje: 'Compra registrada correctamente.',
    id: 104,
    proveedorId: 1,
    razonSocial: 'Distribuidora Ferretera',
    fechaCompra: '2026-12-07T16:00:00Z',
    numeroComprobante: 'FC-004',
    estado: 'Borrador',
    total: 0,
  };

  const compraDetalle: CompraDetalle = {
    id: 102,
    proveedorId: 2,
    proveedor: 'Herramientas del Centro',
    fechaCompra: '2026-12-07T17:00:00Z',
    numeroComprobante: 'FC-002',
    estado: 'Borrador',
    total: 35000,
    detalles: [
      {
        id: 201,
        productoId: 9,
        producto: 'Taladro eléctrico Bosch',
        cantidad: 2,
        precioUnitario: 10000,
        subtotal: 20000,
      },
      {
        id: 202,
        productoId: 32,
        producto: 'Amoladora angular Makita',
        cantidad: 1,
        precioUnitario: 15000,
        subtotal: 15000,
      },
    ],
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    compraServiceMock.getCompras.mockReturnValue(
      of(compras),
    );

    compraServiceMock.getCompraPorId.mockReturnValue(
      of(compraDetalle),
    );

    compraServiceMock.crearCompra.mockReturnValue(
      of(compraCreada),
    );

    compraServiceMock.getProveedoresCompra.mockReturnValue(
      of([proveedor]),
    );

    await TestBed.configureTestingModule({
      imports: [ComprasComponent],
      providers: [
        {
          provide: CompraService,
          useValue: compraServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ComprasComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();

    await fixture.whenStable();
  });

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debe cargar las compras al inicializarse', () => {
    expect(
      compraServiceMock.getCompras,
    ).toHaveBeenCalledTimes(1);

    expect(component.compras()).toEqual(compras);
  });

  it('debe finalizar el estado de carga', () => {
    expect(component.isLoading()).toBe(false);
  });

  it('debe calcular el total de compras', () => {
    expect(component.totalCompras()).toBe(3);
  });

  it('debe calcular las compras en borrador', () => {
    expect(component.comprasBorrador()).toBe(1);
  });

  it('debe calcular las compras confirmadas', () => {
    expect(component.comprasConfirmadas()).toBe(1);
  });

  it('debe calcular las compras anuladas', () => {
    expect(component.comprasAnuladas()).toBe(1);
  });

  it('debe calcular solamente el importe confirmado', () => {
    expect(component.importeConfirmado()).toBe(
      125000.5,
    );
  });

  it('debe calcular el importe de varias compras confirmadas', () => {
    component.compras.set([
      ...compras,
      {
        ...compras[0],
        id: 104,
        total: 20000,
      },
    ]);

    expect(component.importeConfirmado()).toBe(
      145000.5,
    );
  });

  it('debe calcular importe cero sin compras confirmadas', () => {
    component.compras.set([
      compras[1],
      compras[2],
    ]);

    expect(component.importeConfirmado()).toBe(0);
  });

  it('debe mostrar todas las compras inicialmente', () => {
    expect(component.comprasFiltradas()).toEqual(
      compras,
    );
  });

  it('debe filtrar por nombre del proveedor', () => {
    component.actualizarBusqueda('ferretera');

    expect(component.comprasFiltradas()).toEqual([
      compras[0],
    ]);
  });

  it('debe ignorar mayúsculas en la búsqueda', () => {
    component.actualizarBusqueda('HERRAMIENTAS');

    expect(component.comprasFiltradas()).toEqual([
      compras[1],
    ]);
  });

  it('debe ignorar espacios externos en la búsqueda', () => {
    component.actualizarBusqueda('  ferretera  ');

    expect(component.comprasFiltradas()).toEqual([
      compras[0],
    ]);
  });

  it('debe filtrar por número de comprobante', () => {
    component.actualizarBusqueda('FC-002');

    expect(component.comprasFiltradas()).toEqual([
      compras[1],
    ]);
  });

  it('debe filtrar por ID de compra', () => {
    component.actualizarBusqueda('103');

    expect(component.comprasFiltradas()).toEqual([
      compras[2],
    ]);
  });

  it('debe procesar compras sin comprobante', () => {
    component.actualizarBusqueda('industriales');

    expect(component.comprasFiltradas()).toEqual([
      compras[2],
    ]);
  });

  it('debe filtrar las compras en borrador', () => {
    component.cambiarFiltroEstado('Borrador');

    expect(component.comprasFiltradas()).toEqual([
      compras[1],
    ]);
  });

  it('debe filtrar las compras confirmadas', () => {
    component.cambiarFiltroEstado('Confirmada');

    expect(component.comprasFiltradas()).toEqual([
      compras[0],
    ]);
  });

  it('debe filtrar las compras anuladas', () => {
    component.cambiarFiltroEstado('Anulada');

    expect(component.comprasFiltradas()).toEqual([
      compras[2],
    ]);
  });

  it('debe combinar búsqueda y estado', () => {
    component.actualizarBusqueda('herramientas');
    component.cambiarFiltroEstado('Borrador');

    expect(component.comprasFiltradas()).toEqual([
      compras[1],
    ]);
  });

  it('debe devolver un listado vacío con filtros incompatibles', () => {
    component.actualizarBusqueda('ferretera');
    component.cambiarFiltroEstado('Anulada');

    expect(component.comprasFiltradas()).toEqual([]);
  });

  it('debe devolver un listado vacío sin coincidencias', () => {
    component.actualizarBusqueda('inexistente');

    expect(component.comprasFiltradas()).toEqual([]);
  });

  it('debe limpiar todos los filtros', () => {
    component.actualizarBusqueda('ferretera');
    component.cambiarFiltroEstado('Confirmada');

    component.limpiarFiltros();

    expect(component.busqueda()).toBe('');
    expect(component.filtroEstado()).toBe('todos');

    expect(component.comprasFiltradas()).toEqual(
      compras,
    );
  });

  it('debe actualizar el listado', () => {
    component.actualizarListado();

    expect(
      compraServiceMock.getCompras,
    ).toHaveBeenCalledTimes(2);
  });

  it('debe limpiar el mensaje de éxito al actualizar', () => {
    component.successMessage.set(
      'Operación exitosa.',
    );

    component.actualizarListado();

    expect(component.successMessage()).toBe('');
  });

  it('debe evitar solicitudes simultáneas', () => {
    const respuesta = new Subject<Compra[]>();

    compraServiceMock.getCompras.mockReturnValue(
      respuesta,
    );

    component.cargarCompras();
    component.cargarCompras();

    expect(component.isLoading()).toBe(true);

    expect(
      compraServiceMock.getCompras,
    ).toHaveBeenCalledTimes(2);

    respuesta.next(compras);
    respuesta.complete();

    expect(component.isLoading()).toBe(false);
  });

  it('debe cerrar el mensaje de error', () => {
    component.errorMessage.set('Error de prueba');

    component.cerrarMensajeError();

    expect(component.errorMessage()).toBe('');
  });

  it('debe cerrar el mensaje de éxito', () => {
    component.successMessage.set('Compra registrada');

    component.cerrarMensajeExito();

    expect(component.successMessage()).toBe('');
  });

  it('debe formatear importes en pesos argentinos', () => {
    const resultado = component.formatearMoneda(
      125000.5,
    );

    expect(resultado).toContain('$');
    expect(resultado).toContain('125.000,50');
  });

  it('debe formatear importes con dos decimales', () => {
    const resultado = component.formatearMoneda(100);

    expect(resultado).toContain('100,00');
  });

  it('debe formatear la hora en formato de 24 horas', () => {
    const resultado = component.formatearFecha(
      '2026-12-07T16:00:00Z',
    );

    expect(resultado).toContain('13:00');

    expect(resultado).not.toMatch(
      /a\.?\s?m\.?|p\.?\s?m\.?/i,
    );
  });

  it('debe interpretar como UTC una fecha sin zona horaria', () => {
    const resultado = component.formatearFecha(
      '2026-12-07T16:00:00',
    );

    expect(resultado).toContain('13:00');
  });

  it('debe respetar una fecha con desplazamiento horario', () => {
    const resultado = component.formatearFecha(
      '2026-12-07T13:00:00-03:00',
    );

    expect(resultado).toContain('13:00');
  });

  it('debe manejar fechas vacías', () => {
    expect(component.formatearFecha('')).toBe(
      'Sin información',
    );
  });

  it('debe manejar fechas inválidas', () => {
    expect(
      component.formatearFecha('fecha-invalida'),
    ).toBe('Sin información');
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
      'No tenés permisos para gestionar compras.',
    ],
    [
      404,
      'No se encontró la información solicitada.',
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
      'No se pudo cargar el listado de compras.',
    ],
  ])(
    'debe manejar el error HTTP %i',
    (status, mensaje) => {
      compraServiceMock.getCompras.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status,
            }),
        ),
      );

      component.cargarCompras();

      expect(component.errorMessage()).toBe(mensaje);
      expect(component.isLoading()).toBe(false);
    },
  );

  it('debe mostrar el mensaje de validación del servidor', () => {
    compraServiceMock.getCompras.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 400,
            error: 'El proveedor no es válido.',
          }),
      ),
    );

    component.cargarCompras();

    expect(component.errorMessage()).toBe(
      'El proveedor no es válido.',
    );
  });

  it('debe limpiar errores al cargar nuevamente', () => {
    component.errorMessage.set('Error anterior');

    component.cargarCompras();

    expect(component.errorMessage()).toBe('');
  });

  it('debe mostrar el título del módulo', () => {
    const elemento: HTMLElement = fixture.nativeElement;

    expect(
      elemento.querySelector('h1')?.textContent?.trim(),
    ).toBe('Compras');
  });

  it('debe mostrar las cuatro tarjetas de estadísticas', () => {
    const elemento: HTMLElement = fixture.nativeElement;

    expect(
      elemento.querySelectorAll('.stat-card').length,
    ).toBe(4);
  });

  it('debe mostrar las tres compras en la tabla', () => {
    const elemento: HTMLElement = fixture.nativeElement;

    expect(
      elemento.querySelectorAll(
        '.compras-table tbody tr',
      ).length,
    ).toBe(3);
  });

  it('debe mostrar el estado Borrador', () => {
    const elemento: HTMLElement = fixture.nativeElement;

    expect(
      elemento.querySelector(
        '.status-draft',
      )?.textContent?.trim(),
    ).toBe('Borrador');
  });

  it('debe mostrar el estado Confirmada', () => {
    const elemento: HTMLElement = fixture.nativeElement;

    expect(
      elemento.querySelector(
        '.status-confirmed',
      )?.textContent?.trim(),
    ).toBe('Confirmada');
  });

  it('debe mostrar el estado Anulada', () => {
    const elemento: HTMLElement = fixture.nativeElement;

    expect(
      elemento.querySelector(
        '.status-cancelled',
      )?.textContent?.trim(),
    ).toBe('Anulada');
  });

  it('debe mostrar Sin comprobante cuando no existe', () => {
    const elemento: HTMLElement = fixture.nativeElement;

    expect(elemento.textContent).toContain(
      'Sin comprobante',
    );
  });

  it('debe mostrar el estado vacío sin compras', () => {
    component.compras.set([]);

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    expect(
      elemento.querySelector('.empty-state')
        ?.textContent,
    ).toContain('No hay compras registradas');
  });

  it('debe mostrar el estado vacío sin coincidencias', () => {
    component.actualizarBusqueda('inexistente');

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    expect(
      elemento.querySelector('.empty-state')
        ?.textContent,
    ).toContain('No se encontraron resultados');
  });

  it('debe mostrar el indicador de carga', () => {
    component.isLoading.set(true);

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    expect(
      elemento.querySelector('.loading-spinner'),
    ).toBeTruthy();
  });

  it('debe mostrar el mensaje de error', () => {
    component.errorMessage.set('Error de prueba');

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    expect(
      elemento.querySelector('.alert-error')
        ?.textContent,
    ).toContain('Error de prueba');
  });

  it('debe mostrar el mensaje de éxito', () => {
    component.successMessage.set('Operación exitosa');

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    expect(
      elemento.querySelector('.alert-success')
        ?.textContent,
    ).toContain('Operación exitosa');
  });

  it('debe deshabilitar actualizar durante la carga', () => {
    component.isLoading.set(true);

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    const boton =
      elemento.querySelector<HTMLButtonElement>(
        '.header-actions button',
      );

    expect(boton?.disabled).toBe(true);
  });

  it('debe deshabilitar limpiar filtros inicialmente', () => {
    const elemento: HTMLElement = fixture.nativeElement;

    const boton =
      elemento.querySelector<HTMLButtonElement>(
        '.btn-clear',
      );

    expect(boton?.disabled).toBe(true);
  });

  it('debe habilitar limpiar filtros cuando existe una búsqueda', () => {
    component.actualizarBusqueda('ferretera');

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    const boton =
      elemento.querySelector<HTMLButtonElement>(
        '.btn-clear',
      );

    expect(boton?.disabled).toBe(false);
  });

  it('debe iniciar con el formulario cerrado', () => {
    expect(component.mostrarFormulario()).toBe(false);
  });

  it('debe abrir el formulario de nueva compra', () => {
    component.abrirFormulario();

    expect(component.mostrarFormulario()).toBe(true);
  });

  it('debe cerrar el formulario de nueva compra', () => {
    component.abrirFormulario();
    component.cerrarFormulario();

    expect(component.mostrarFormulario()).toBe(false);
  });

  it('debe impedir abrir el formulario durante la carga', () => {
    component.isLoading.set(true);

    component.abrirFormulario();

    expect(component.mostrarFormulario()).toBe(false);
  });

  it('debe impedir abrir dos formularios simultáneamente', () => {
    component.abrirFormulario();

    fixture.detectChanges();

    component.abrirFormulario();

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    expect(
      elemento.querySelectorAll('.modal-container').length,
    ).toBe(1);
  });

  it('debe limpiar los mensajes al abrir el formulario', () => {
    component.errorMessage.set('Error anterior');
    component.successMessage.set('Operación anterior');

    component.abrirFormulario();

    expect(component.errorMessage()).toBe('');
    expect(component.successMessage()).toBe('');
  });

  it('debe permitir cerrar un formulario que ya está cerrado', () => {
    component.cerrarFormulario();

    expect(component.mostrarFormulario()).toBe(false);
  });

  it('debe mostrar el botón Nueva compra', () => {
    const elemento: HTMLElement = fixture.nativeElement;

    const boton =
      elemento.querySelector<HTMLButtonElement>(
        '.btn-nueva-compra',
      );

    expect(boton).toBeTruthy();

    expect(
      boton?.textContent?.trim(),
    ).toBe('Nueva compra');

    expect(boton?.disabled).toBe(false);
  });

  it('debe abrir el formulario mediante el botón Nueva compra', () => {
    const elemento: HTMLElement = fixture.nativeElement;

    elemento
      .querySelector<HTMLButtonElement>(
        '.btn-nueva-compra',
      )
      ?.click();

    fixture.detectChanges();

    expect(component.mostrarFormulario()).toBe(true);

    expect(
      elemento.querySelector('.modal-container'),
    ).toBeTruthy();
  });

  it('debe deshabilitar Nueva compra durante la carga', () => {
    component.isLoading.set(true);

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    expect(
      elemento.querySelector<HTMLButtonElement>(
        '.btn-nueva-compra',
      )?.disabled,
    ).toBe(true);
  });

  it('debe deshabilitar Nueva compra cuando el modal está abierto', () => {
    component.abrirFormulario();

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    expect(
      elemento.querySelector<HTMLButtonElement>(
        '.btn-nueva-compra',
      )?.disabled,
    ).toBe(true);
  });

  it('debe deshabilitar Actualizar cuando el modal está abierto', () => {
    component.abrirFormulario();

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    expect(
      elemento.querySelector<HTMLButtonElement>(
        '.header-actions .btn-secondary',
      )?.disabled,
    ).toBe(true);
  });

  it('debe impedir actualizar el listado mientras el modal está abierto', () => {
    component.abrirFormulario();

    component.actualizarListado();

    expect(
      compraServiceMock.getCompras,
    ).toHaveBeenCalledTimes(1);
  });

  it('debe renderizar CompraFormularioComponent dentro del modal', () => {
    component.abrirFormulario();

    fixture.detectChanges();

    expect(
      fixture.debugElement.query(
        By.directive(CompraFormularioComponent),
      ),
    ).toBeTruthy();
  });

  it('debe cargar los proveedores al abrir el formulario', () => {
    component.abrirFormulario();

    fixture.detectChanges();

    expect(
      compraServiceMock.getProveedoresCompra,
    ).toHaveBeenCalledTimes(1);

    expect(
      compraServiceMock.getProveedoresCompra,
    ).toHaveBeenCalledWith();
  });

  it('debe identificar el contenedor como diálogo accesible', () => {
    component.abrirFormulario();

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    const modal = elemento.querySelector(
      '.modal-container',
    );

    expect(
      modal?.getAttribute('role'),
    ).toBe('dialog');

    expect(
      modal?.getAttribute('aria-modal'),
    ).toBe('true');

    expect(
      modal?.getAttribute('aria-labelledby'),
    ).toBe('compra-formulario-titulo');
  });

  it('debe mostrar el fondo del modal', () => {
    component.abrirFormulario();

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    expect(
      elemento.querySelector('.modal-overlay'),
    ).toBeTruthy();
  });

  it('debe eliminar el modal del DOM al cerrarlo', () => {
    component.abrirFormulario();

    fixture.detectChanges();

    component.cerrarFormulario();

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    expect(
      elemento.querySelector('.modal-container'),
    ).toBeNull();
  });

  it('debe cerrar el modal mediante el botón Cancelar', () => {
    component.abrirFormulario();

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    elemento
      .querySelector<HTMLButtonElement>('.btn-cancel')
      ?.click();

    fixture.detectChanges();

    expect(component.mostrarFormulario()).toBe(false);
  });

  it('debe cerrar el modal mediante la tecla Escape', () => {
    component.abrirFormulario();

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    const modal = elemento.querySelector(
      '.modal-container',
    );

    modal?.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      }),
    );

    fixture.detectChanges();

    expect(component.mostrarFormulario()).toBe(false);
  });

  it('debe mantener abierto el modal al presionar otras teclas', () => {
    component.abrirFormulario();

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    elemento.querySelector('.modal-container')
      ?.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'ArrowDown',
          bubbles: true,
        }),
      );

    expect(component.mostrarFormulario()).toBe(true);
  });

  it('debe impedir cerrar mediante Escape durante el guardado', () => {
    component.abrirFormulario();

    fixture.detectChanges();

    const formulario = fixture.debugElement.query(
      By.directive(CompraFormularioComponent),
    ).componentInstance as CompraFormularioComponent;

    formulario.isSaving.set(true);

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    elemento.querySelector('.modal-container')
      ?.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          bubbles: true,
          cancelable: true,
        }),
      );

    fixture.detectChanges();

    expect(component.mostrarFormulario()).toBe(true);
  });

  it('debe impedir cerrar mediante Cancelar durante el guardado', () => {
    component.abrirFormulario();

    fixture.detectChanges();

    const formulario = fixture.debugElement.query(
      By.directive(CompraFormularioComponent),
    ).componentInstance as CompraFormularioComponent;

    formulario.isSaving.set(true);

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    const boton =
      elemento.querySelector<HTMLButtonElement>(
        '.btn-cancel',
      );

    expect(boton?.disabled).toBe(true);

    boton?.click();

    expect(component.mostrarFormulario()).toBe(true);
  });

  it('no debe mostrar una X superior en el formulario', () => {
    component.abrirFormulario();

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    expect(
      elemento.querySelector('.form-header button'),
    ).toBeNull();
  });

  it('debe cerrar el formulario después de crear una compra', () => {
    component.abrirFormulario();

    component.onCompraCreada(compraCreada);

    expect(component.mostrarFormulario()).toBe(false);
  });

  it('debe mostrar el mensaje de éxito después de crear una compra', () => {
    component.abrirFormulario();

    component.onCompraCreada(compraCreada);

    expect(component.successMessage()).toBe(
      'Compra registrada correctamente.',
    );
  });

  it('debe limpiar los filtros después de crear una compra', () => {
    component.actualizarBusqueda('ferretera');
    component.cambiarFiltroEstado('Confirmada');

    component.abrirFormulario();
    component.onCompraCreada(compraCreada);

    expect(component.busqueda()).toBe('');
    expect(component.filtroEstado()).toBe('todos');
  });

  it('debe recargar el listado después de crear una compra', () => {
    component.abrirFormulario();

    component.onCompraCreada(compraCreada);

    expect(
      compraServiceMock.getCompras,
    ).toHaveBeenCalledTimes(2);
  });

  it('debe incorporar la nueva compra al listado actualizado', () => {
    const nuevaCompra: Compra = {
      id: compraCreada.id,
      proveedorId: compraCreada.proveedorId,
      proveedor: compraCreada.razonSocial,
      fechaCompra: compraCreada.fechaCompra,
      numeroComprobante: compraCreada.numeroComprobante,
      estado: compraCreada.estado,
      total: compraCreada.total,
      cantidadProductos: 0,
    };

    compraServiceMock.getCompras.mockReturnValue(
      of([nuevaCompra, ...compras]),
    );

    component.abrirFormulario();
    component.onCompraCreada(compraCreada);

    expect(component.totalCompras()).toBe(4);
    expect(component.comprasBorrador()).toBe(2);

    expect(component.compras()).toContainEqual(
      nuevaCompra,
    );
  });

  it('debe procesar el evento compraCreada emitido por el formulario', () => {
    component.abrirFormulario();

    fixture.detectChanges();

    const formulario = fixture.debugElement.query(
      By.directive(CompraFormularioComponent),
    ).componentInstance as CompraFormularioComponent;

    formulario.compraCreada.emit(compraCreada);

    fixture.detectChanges();

    expect(component.mostrarFormulario()).toBe(false);

    expect(component.successMessage()).toBe(
      compraCreada.mensaje,
    );
  });

  it('debe completar el flujo de creación desde el formulario', () => {
    component.abrirFormulario();

    fixture.detectChanges();

    const formulario = fixture.debugElement.query(
      By.directive(CompraFormularioComponent),
    ).componentInstance as CompraFormularioComponent;

    formulario.formulario.setValue({
      proveedorId: 1,
      numeroComprobante: 'FC-004',
    });

    formulario.crearCompra();

    fixture.detectChanges();

    expect(
      compraServiceMock.crearCompra,
    ).toHaveBeenCalledWith({
      proveedorId: 1,
      numeroComprobante: 'FC-004',
    });

    expect(component.mostrarFormulario()).toBe(false);

    expect(component.successMessage()).toBe(
      compraCreada.mensaje,
    );
  });

  it('debe mantener abierto el formulario cuando falla el registro', () => {
    compraServiceMock.crearCompra.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: 'El proveedor está inactivo.',
          }),
      ),
    );

    component.abrirFormulario();

    fixture.detectChanges();

    const formulario = fixture.debugElement.query(
      By.directive(CompraFormularioComponent),
    ).componentInstance as CompraFormularioComponent;

    formulario.formulario.setValue({
      proveedorId: 1,
      numeroComprobante: 'FC-004',
    });

    formulario.crearCompra();

    fixture.detectChanges();

    expect(component.mostrarFormulario()).toBe(true);

    expect(formulario.errorMessage()).toBe(
      'El proveedor está inactivo.',
    );

    expect(
      compraServiceMock.getCompras,
    ).toHaveBeenCalledTimes(1);
  });

  it('debe bloquear el desplazamiento al abrir el formulario', () => {
    const overlay = TestBed.inject(Overlay);

    const estrategia =
      overlay.scrollStrategies.block();

    const habilitar = vi.spyOn(
      estrategia,
      'enable',
    );

    const deshabilitar = vi.spyOn(
      estrategia,
      'disable',
    );

    const obtenerEstrategia = vi
      .spyOn(overlay.scrollStrategies, 'block')
      .mockReturnValue(estrategia);

    const nuevoFixture = TestBed.createComponent(
      ComprasComponent,
    );

    try {
      nuevoFixture.componentInstance.abrirFormulario();

      expect(habilitar).toHaveBeenCalledTimes(1);

      nuevoFixture.componentInstance.cerrarFormulario();

      expect(deshabilitar).toHaveBeenCalledTimes(1);
    } finally {
      nuevoFixture.destroy();
      obtenerEstrategia.mockRestore();
      habilitar.mockRestore();
      deshabilitar.mockRestore();
    }
  });

  it('debe liberar el bloqueo de desplazamiento al destruir el componente', () => {
    const overlay = TestBed.inject(Overlay);

    const estrategia =
      overlay.scrollStrategies.block();

    const deshabilitar = vi.spyOn(
      estrategia,
      'disable',
    );

    const obtenerEstrategia = vi
      .spyOn(overlay.scrollStrategies, 'block')
      .mockReturnValue(estrategia);

    const nuevoFixture = TestBed.createComponent(
      ComprasComponent,
    );

    try {
      nuevoFixture.componentInstance.abrirFormulario();

      nuevoFixture.destroy();

      expect(deshabilitar).toHaveBeenCalledTimes(1);
    } finally {
      obtenerEstrategia.mockRestore();
      deshabilitar.mockRestore();
    }
  });

  it('debe iniciar con el modal de detalle cerrado', () => {
    expect(component.mostrarDetalle()).toBe(false);
  });

  it('debe iniciar sin una compra seleccionada', () => {
    expect(component.compraSeleccionada()).toBeNull();
  });

  it('debe iniciar sin modales abiertos', () => {
    expect(component.modalAbierto()).toBe(false);
  });

  it('debe abrir el detalle de una compra', () => {
    component.abrirDetalle(compras[1]);

    expect(component.mostrarDetalle()).toBe(true);
    expect(component.modalAbierto()).toBe(true);
  });

  it('debe seleccionar correctamente la compra', () => {
    component.abrirDetalle(compras[1]);

    expect(component.compraSeleccionada()).toEqual(
      compras[1],
    );
  });

  it('debe cerrar el modal de detalle', () => {
    component.abrirDetalle(compras[1]);

    component.cerrarDetalle();

    expect(component.mostrarDetalle()).toBe(false);
    expect(component.modalAbierto()).toBe(false);
  });

  it('debe limpiar la compra seleccionada al cerrar el detalle', () => {
    component.abrirDetalle(compras[1]);

    component.cerrarDetalle();

    expect(component.compraSeleccionada()).toBeNull();
  });

  it('debe permitir cerrar un detalle que ya está cerrado', () => {
    component.cerrarDetalle();

    expect(component.mostrarDetalle()).toBe(false);
    expect(component.compraSeleccionada()).toBeNull();
  });

  it('debe impedir abrir el detalle durante la carga', () => {
    component.isLoading.set(true);

    component.abrirDetalle(compras[1]);

    expect(component.mostrarDetalle()).toBe(false);
    expect(component.compraSeleccionada()).toBeNull();
  });

  it.each([0, -1, 1.5, NaN, Infinity])(
    'debe rechazar una compra con ID inválido %s',
    id => {
      component.abrirDetalle({
        ...compras[1],
        id,
      });

      expect(component.mostrarDetalle()).toBe(false);

      expect(
        component.compraSeleccionada(),
      ).toBeNull();
    },
  );

  it('debe impedir abrir un detalle mientras el formulario está abierto', () => {
    component.abrirFormulario();

    component.abrirDetalle(compras[1]);

    expect(component.mostrarFormulario()).toBe(true);
    expect(component.mostrarDetalle()).toBe(false);
    expect(component.compraSeleccionada()).toBeNull();
  });

  it('debe impedir abrir el formulario mientras el detalle está abierto', () => {
    component.abrirDetalle(compras[1]);

    component.abrirFormulario();

    expect(component.mostrarDetalle()).toBe(true);
    expect(component.mostrarFormulario()).toBe(false);
  });

  it('debe impedir cambiar la compra mientras el detalle está abierto', () => {
    component.abrirDetalle(compras[1]);

    component.abrirDetalle(compras[0]);

    expect(component.compraSeleccionada()).toEqual(
      compras[1],
    );
  });

  it('debe impedir actualizar el listado mientras el detalle está abierto', () => {
    component.abrirDetalle(compras[1]);

    component.actualizarListado();

    expect(
      compraServiceMock.getCompras,
    ).toHaveBeenCalledTimes(1);
  });

  it('debe mostrar un botón de detalle por cada compra', () => {
    const elemento: HTMLElement = fixture.nativeElement;

    const botones = elemento.querySelectorAll(
      '.btn-detail',
    );

    expect(botones.length).toBe(3);
  });

  it('debe abrir el detalle mediante el botón correspondiente', () => {
    const elemento: HTMLElement = fixture.nativeElement;

    const botones =
      elemento.querySelectorAll<HTMLButtonElement>(
        '.btn-detail',
      );

    botones[1].click();

    fixture.detectChanges();

    expect(component.mostrarDetalle()).toBe(true);

    expect(component.compraSeleccionada()).toEqual(
      compras[1],
    );
  });

  it('debe renderizar CompraDetalleComponent y consultar la compra seleccionada', () => {
    component.abrirDetalle(compras[1]);

    fixture.detectChanges();

    const detalle = fixture.debugElement.query(
      By.directive(CompraDetalleComponent),
    );

    expect(detalle).toBeTruthy();

    const instancia =
      detalle.componentInstance as CompraDetalleComponent;

    expect(instancia.compraId()).toBe(102);

    expect(
      compraServiceMock.getCompraPorId,
    ).toHaveBeenCalledTimes(1);

    expect(
      compraServiceMock.getCompraPorId,
    ).toHaveBeenCalledWith(102);

    expect(instancia.compra()).toEqual(compraDetalle);
  });

  it('debe identificar el detalle como un diálogo accesible', () => {
    component.abrirDetalle(compras[1]);

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    const modal = elemento.querySelector(
      '.modal-detalle',
    );

    expect(modal).toBeTruthy();

    expect(
      modal?.getAttribute('role'),
    ).toBe('dialog');

    expect(
      modal?.getAttribute('aria-modal'),
    ).toBe('true');

    expect(
      modal?.getAttribute('aria-labelledby'),
    ).toBe('compra-detalle-titulo');
  });

  it('debe cerrar el detalle mediante el botón Cerrar', () => {
    component.abrirDetalle(compras[1]);

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    const boton =
      elemento.querySelector<HTMLButtonElement>(
        '.modal-detalle .btn-close',
      );

    expect(boton).toBeTruthy();

    boton?.click();

    fixture.detectChanges();

    expect(component.mostrarDetalle()).toBe(false);
    expect(component.compraSeleccionada()).toBeNull();

    expect(
      elemento.querySelector('.modal-detalle'),
    ).toBeNull();
  });

  it('debe cerrar el detalle mediante la tecla Escape', () => {
    component.abrirDetalle(compras[1]);

    fixture.detectChanges();

    const elemento: HTMLElement = fixture.nativeElement;

    const modal = elemento.querySelector(
      '.modal-detalle',
    );

    expect(modal).toBeTruthy();

    modal?.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      }),
    );

    fixture.detectChanges();

    expect(component.mostrarDetalle()).toBe(false);
    expect(component.compraSeleccionada()).toBeNull();

    expect(
      elemento.querySelector('.modal-detalle'),
    ).toBeNull();
  });

  it('debe bloquear y restaurar el desplazamiento del modal de detalle', () => {
    const overlay = TestBed.inject(Overlay);

    const estrategia =
      overlay.scrollStrategies.block();

    const habilitar = vi.spyOn(
      estrategia,
      'enable',
    );

    const deshabilitar = vi.spyOn(
      estrategia,
      'disable',
    );

    const obtenerEstrategia = vi
      .spyOn(overlay.scrollStrategies, 'block')
      .mockReturnValue(estrategia);

    const nuevoFixture = TestBed.createComponent(
      ComprasComponent,
    );

    try {
      nuevoFixture.componentInstance.abrirDetalle(
        compras[1],
      );

      expect(habilitar).toHaveBeenCalledTimes(1);

      nuevoFixture.componentInstance.cerrarDetalle();

      expect(deshabilitar).toHaveBeenCalledTimes(1);
    } finally {
      nuevoFixture.destroy();
      obtenerEstrategia.mockRestore();
      habilitar.mockRestore();
      deshabilitar.mockRestore();
    }
  });
});