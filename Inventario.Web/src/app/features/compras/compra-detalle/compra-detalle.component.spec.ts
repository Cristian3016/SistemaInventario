import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Subject, of, throwError } from 'rxjs';
import {
  describe,
  it,
  expect,
  beforeEach,
  vi,
} from 'vitest';

import {
  CompraDetalleComponent,
} from './compra-detalle.component';

import {
  CompraService,
} from '../../../core/services/compra.service';

import {
  CompraDetalle,
} from '../../../models/compra.model';
import { By } from '@angular/platform-browser';

import {
  CompraDetalleFormularioComponent,
} from '../compra-detalle-formulario/compra-detalle-formulario.component';

describe('CompraDetalleComponent', () => {
  let component: CompraDetalleComponent;
  let fixture: ComponentFixture<CompraDetalleComponent>;

  const compra: CompraDetalle = {
    id: 101,
    proveedorId: 1,
    proveedor: 'Distribuidora Ferretera',
    fechaCompra: '2026-12-07T16:00:00Z',
    numeroComprobante: 'FC-001',
    estado: 'Borrador',
    total: 107851.19,
    detalles: [
      {
        id: 1,
        productoId: 9,
        producto: 'Taladro eléctrico Bosch',
        cantidad: 2,
        precioUnitario: 52500,
        subtotal: 105000,
      },
      {
        id: 2,
        productoId: 7,
        producto: 'Cable unipolar 2,5 mm',
        cantidad: 2.375,
        precioUnitario: 1200.5,
        subtotal: 2851.19,
      },
    ],
  };

const compraServiceMock = {
  getCompraPorId: vi.fn(),
  getProductosCompra: vi.fn(),
  agregarDetalle: vi.fn(),
  actualizarDetalle: vi.fn(),
  eliminarDetalle: vi.fn(),
  confirmarCompra: vi.fn(),
  anularCompra: vi.fn(),
};

  beforeEach(async () => {
    vi.resetAllMocks();
    compraServiceMock.getProductosCompra.mockReturnValue(
  of([
    {
      id: 9,
      nombre: 'Taladro eléctrico Bosch',
      codigoSku: 'HER-TAL-001',
      stock: 8,
      activo: true,
      unidadMedida: 'Unidad',
      abreviatura: 'un',
      permiteFracciones: false,
    },
    {
      id: 7,
      nombre: 'Cable unipolar 2,5 mm',
      codigoSku: null,
      stock: 10.25,
      activo: true,
      unidadMedida: 'Metro',
      abreviatura: 'm',
      permiteFracciones: true,
    },
    {
      id: 32,
      nombre: 'Amoladora angular Makita',
      codigoSku: null,
      stock: 10,
      activo: true,
      unidadMedida: 'Unidad',
      abreviatura: 'un',
      permiteFracciones: false,
    },
  ]),
);

    compraServiceMock.getCompraPorId.mockReturnValue(
      of(compra),
    );

    await TestBed.configureTestingModule({
      imports: [
        CompraDetalleComponent,
      ],
      providers: [
        {
          provide: CompraService,
          useValue: compraServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(
      CompraDetalleComponent,
    );

    component = fixture.componentInstance;

    fixture.componentRef.setInput(
      'compraId',
      101,
    );

    fixture.detectChanges();

    await fixture.whenStable();
  });

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debe cargar la compra al inicializarse', () => {
    expect(
      compraServiceMock.getCompraPorId,
    ).toHaveBeenCalledTimes(1);

    expect(
      compraServiceMock.getCompraPorId,
    ).toHaveBeenCalledWith(101);
  });

  it('debe conservar los datos recibidos', () => {
    expect(component.compra()).toEqual(compra);
  });

  it('debe finalizar el estado de carga', () => {
    expect(component.isLoading()).toBe(false);
  });

  it('debe iniciar sin mensaje de error', () => {
    expect(component.errorMessage()).toBe('');
  });

  it('debe calcular la cantidad de productos registrados', () => {
    expect(component.cantidadProductos()).toBe(2);
  });

  it('debe utilizar el total registrado por el backend', () => {
    expect(component.totalCompra()).toBe(107851.19);
  });

  it('debe identificar una compra en borrador', () => {
    expect(component.esBorrador()).toBe(true);
    expect(component.esConfirmada()).toBe(false);
    expect(component.esAnulada()).toBe(false);
  });

  it('debe identificar una compra confirmada', () => {
    component.compra.set({
      ...compra,
      estado: 'Confirmada',
    });

    expect(component.esConfirmada()).toBe(true);
    expect(component.esBorrador()).toBe(false);
    expect(component.esAnulada()).toBe(false);
  });

  it('debe identificar una compra anulada', () => {
    component.compra.set({
      ...compra,
      estado: 'Anulada',
    });

    expect(component.esAnulada()).toBe(true);
    expect(component.esBorrador()).toBe(false);
    expect(component.esConfirmada()).toBe(false);
  });

  it('debe devolver cero productos cuando no hay compra', () => {
    component.compra.set(null);

    expect(component.cantidadProductos()).toBe(0);
  });

  it('debe devolver cero como total cuando no hay compra', () => {
    component.compra.set(null);

    expect(component.totalCompra()).toBe(0);
  });

  it('debe rechazar un ID igual a cero', () => {
    compraServiceMock.getCompraPorId.mockClear();

    fixture.componentRef.setInput(
      'compraId',
      0,
    );

    component.cargarCompra();

    expect(
      compraServiceMock.getCompraPorId,
    ).not.toHaveBeenCalled();

    expect(component.errorMessage()).toBe(
      'El ID de la compra no es válido.',
    );
  });

  it('debe rechazar un ID negativo', () => {
    compraServiceMock.getCompraPorId.mockClear();

    fixture.componentRef.setInput(
      'compraId',
      -1,
    );

    component.cargarCompra();

    expect(
      compraServiceMock.getCompraPorId,
    ).not.toHaveBeenCalled();
  });

  it('debe rechazar un ID fraccionado', () => {
    compraServiceMock.getCompraPorId.mockClear();

    fixture.componentRef.setInput(
      'compraId',
      1.5,
    );

    component.cargarCompra();

    expect(
      compraServiceMock.getCompraPorId,
    ).not.toHaveBeenCalled();
  });

  it('debe impedir solicitudes simultáneas', () => {
    const respuestaPendiente =
      new Subject<CompraDetalle>();

    compraServiceMock.getCompraPorId.mockClear();

    compraServiceMock.getCompraPorId.mockReturnValue(
      respuestaPendiente,
    );

    component.cargarCompra();
    component.cargarCompra();

    expect(
      compraServiceMock.getCompraPorId,
    ).toHaveBeenCalledTimes(1);

    expect(component.isLoading()).toBe(true);

    respuestaPendiente.next(compra);
    respuestaPendiente.complete();

    expect(component.isLoading()).toBe(false);
  });

  it('debe permitir actualizar el detalle', () => {
    const compraActualizada: CompraDetalle = {
      ...compra,
      total: 125000,
    };

    compraServiceMock.getCompraPorId.mockReturnValue(
      of(compraActualizada),
    );

    component.cargarCompra();

    expect(component.compra()).toEqual(
      compraActualizada,
    );

    expect(component.totalCompra()).toBe(125000);
  });

  it('debe limpiar el error al reintentar', () => {
    component.errorMessage.set(
      'Error anterior',
    );

    component.cargarCompra();

    expect(component.errorMessage()).toBe('');
  });

  it.each([
    [
      0,
      'No se pudo establecer conexión con el servidor.',
    ],
    [
      400,
      'La solicitud no es válida.',
    ],
    [
      401,
      'Tu sesión ha expirado.',
    ],
    [
      403,
      'No tenés permisos para consultar esta compra.',
    ],
    [
      404,
      'La compra solicitada no existe.',
    ],
    [
      409,
      'No se pudo consultar la compra debido a un conflicto.',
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
      'No se pudo cargar el detalle de la compra.',
    ],
  ])(
    'debe manejar el error HTTP %i',
    (status, mensaje) => {
      compraServiceMock.getCompraPorId.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status,
            }),
        ),
      );

      component.cargarCompra();

      expect(component.errorMessage()).toBe(mensaje);
      expect(component.compra()).toBeNull();
      expect(component.isLoading()).toBe(false);
    },
  );

  it('debe mostrar el mensaje de conflicto del backend', () => {
    compraServiceMock.getCompraPorId.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: 'La compra fue modificada.',
          }),
      ),
    );

    component.cargarCompra();

    expect(component.errorMessage()).toBe(
      'La compra fue modificada.',
    );
  });

  it('debe formatear correctamente los importes', () => {
    const esperado = new Intl.NumberFormat(
      'es-AR',
      {
        style: 'currency',
        currency: 'ARS',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      },
    ).format(107851.19);

    expect(
      component.formatearMoneda(107851.19),
    ).toBe(esperado);
  });

  it('debe formatear correctamente cantidades enteras', () => {
    expect(
      component.formatearCantidad(10),
    ).toBe('10');
  });

  it('debe formatear cantidades fraccionadas', () => {
    expect(
      component.formatearCantidad(2.375),
    ).toBe('2,375');
  });

  it('debe utilizar como máximo tres decimales', () => {
    expect(
      component.formatearCantidad(2.3754),
    ).toBe('2,375');
  });

  it('debe formatear la fecha en horario de 24 horas', () => {
    const fecha = component.formatearFecha(
      '2026-12-07T16:00:00Z',
    );

    expect(fecha).toContain('13:00');
    expect(fecha.toLowerCase()).not.toContain('p. m.');
    expect(fecha.toLowerCase()).not.toContain('a. m.');
  });

  it('debe interpretar fechas UTC sin indicador de zona', () => {
    expect(
      component.formatearFecha(
        '2026-12-07T16:00:00',
      ),
    ).toBe(
      component.formatearFecha(
        '2026-12-07T16:00:00Z',
      ),
    );
  });

  it('debe respetar fechas con desplazamiento horario', () => {
    expect(
      component.formatearFecha(
        '2026-12-07T13:00:00-03:00',
      ),
    ).toBe(
      component.formatearFecha(
        '2026-12-07T16:00:00Z',
      ),
    );
  });

  it('debe manejar una fecha vacía', () => {
    expect(
      component.formatearFecha(''),
    ).toBe('Sin información');
  });

  it('debe manejar una fecha inválida', () => {
    expect(
      component.formatearFecha('fecha-invalida'),
    ).toBe('Sin información');
  });

  it('debe devolver la clase visual de Borrador', () => {
    expect(
      component.obtenerClaseEstado('Borrador'),
    ).toBe('status-draft');
  });

  it('debe devolver la clase visual de Confirmada', () => {
    expect(
      component.obtenerClaseEstado('Confirmada'),
    ).toBe('status-confirmed');
  });

  it('debe devolver la clase visual de Anulada', () => {
    expect(
      component.obtenerClaseEstado('Anulada'),
    ).toBe('status-cancelled');
  });

  it('debe emitir el evento de cierre', () => {
    const emitir = vi.spyOn(
      component.cerrar,
      'emit',
    );

    component.cerrarDetalle();

    expect(emitir).toHaveBeenCalledTimes(1);
  });

  it('debe mostrar el título del detalle', () => {
    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('h2')
        ?.textContent?.trim(),
    ).toBe('Detalle de compra');
  });

  it('debe mostrar el número de compra', () => {
    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.compra-id')
        ?.textContent,
    ).toContain('#101');
  });

  it('debe mostrar el nombre del proveedor', () => {
    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(elemento.textContent).toContain(
      'Distribuidora Ferretera',
    );
  });

  it('debe mostrar el número de comprobante', () => {
    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(elemento.textContent).toContain(
      'FC-001',
    );
  });

  it('debe mostrar Sin comprobante cuando no existe', () => {
    component.compra.set({
      ...compra,
      numeroComprobante: null,
    });

    fixture.detectChanges();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(elemento.textContent).toContain(
      'Sin comprobante',
    );
  });

  it('debe mostrar el estado de la compra', () => {
    const elemento: HTMLElement =
      fixture.nativeElement;

    const estado = elemento.querySelector(
      '.status-badge',
    );

    expect(estado?.textContent).toContain(
      'Borrador',
    );

    expect(
      estado?.classList.contains('status-draft'),
    ).toBe(true);
  });

  it('debe mostrar los productos registrados', () => {
    const elemento: HTMLElement =
      fixture.nativeElement;

    const filas = elemento.querySelectorAll(
      '.products-table tbody tr',
    );

    expect(filas.length).toBe(2);

    expect(filas[0].textContent).toContain(
      'Taladro eléctrico Bosch',
    );

    expect(filas[1].textContent).toContain(
      'Cable unipolar 2,5 mm',
    );
  });

  it('debe mostrar cantidades fraccionadas en la tabla', () => {
    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.products-table')
        ?.textContent,
    ).toContain('2,375');
  });

  it('debe mostrar el importe total', () => {
    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.total-cell')
        ?.textContent,
    ).toContain(
      component.formatearMoneda(107851.19),
    );
  });

  it('debe mostrar un estado vacío sin productos', () => {
    component.compra.set({
      ...compra,
      detalles: [],
      total: 0,
    });

    fixture.detectChanges();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.empty-state')
        ?.textContent,
    ).toContain('No hay productos registrados');
  });

  it('debe mostrar la información de una compra en borrador', () => {
    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.information-draft')
        ?.textContent,
    ).toContain('Compra en borrador');
  });

  it('debe mostrar la información de una compra confirmada', () => {
    component.compra.set({
      ...compra,
      estado: 'Confirmada',
    });

    fixture.detectChanges();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.information-confirmed')
        ?.textContent,
    ).toContain('Compra confirmada');
  });

  it('debe mostrar la información de una compra anulada', () => {
    component.compra.set({
      ...compra,
      estado: 'Anulada',
    });

    fixture.detectChanges();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.information-cancelled')
        ?.textContent,
    ).toContain('Compra anulada');
  });

  it('debe mostrar el indicador de carga', () => {
    component.isLoading.set(true);

    fixture.detectChanges();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.loading-spinner'),
    ).toBeTruthy();
  });

  it('debe mostrar el mensaje de error', () => {
    component.errorMessage.set(
      'Error al consultar la compra.',
    );

    component.compra.set(null);

    fixture.detectChanges();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.error-state')
        ?.textContent,
    ).toContain('Error al consultar la compra.');
  });

  it('debe reintentar mediante el botón Reintentar', () => {
    component.errorMessage.set(
      'Error de prueba',
    );

    component.compra.set(null);

    fixture.detectChanges();

    const elemento: HTMLElement =
      fixture.nativeElement;

    const cargar = vi.spyOn(
      component,
      'cargarCompra',
    );

    elemento
      .querySelector<HTMLButtonElement>(
        '.btn-retry',
      )
      ?.click();

    expect(cargar).toHaveBeenCalledTimes(1);
  });

  it('debe cerrar mediante el botón Cerrar', () => {
    const emitir = vi.spyOn(
      component.cerrar,
      'emit',
    );

    const elemento: HTMLElement =
      fixture.nativeElement;

    elemento
      .querySelector<HTMLButtonElement>(
        '.btn-close',
      )
      ?.click();

    expect(emitir).toHaveBeenCalledTimes(1);
  });

  it('no debe mostrar un botón de cierre superior', () => {
    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.detail-header button'),
    ).toBeNull();
  });
  it('debe iniciar con el formulario de productos cerrado', () => {
  expect(component.mostrarFormulario()).toBe(false);
  expect(component.detalleSeleccionado()).toBeNull();
});

it('debe permitir gestionar productos en una compra borrador', () => {
  expect(component.puedeGestionarDetalles()).toBe(true);
});

it('no debe permitir gestionar productos en una compra confirmada', () => {
  component.compra.set({
    ...compra,
    estado: 'Confirmada',
  });

  expect(component.puedeGestionarDetalles()).toBe(false);
});

it('no debe permitir gestionar productos en una compra anulada', () => {
  component.compra.set({
    ...compra,
    estado: 'Anulada',
  });

  expect(component.puedeGestionarDetalles()).toBe(false);
});

it('no debe permitir gestionar productos mientras se carga la compra', () => {
  component.isLoading.set(true);

  expect(component.puedeGestionarDetalles()).toBe(false);
});

it('no debe permitir gestionar productos cuando existe un error', () => {
  component.errorMessage.set('Error de prueba');

  expect(component.puedeGestionarDetalles()).toBe(false);
});

it('no debe permitir gestionar productos sin una compra cargada', () => {
  component.compra.set(null);

  expect(component.puedeGestionarDetalles()).toBe(false);
});

it('debe abrir el formulario para agregar un producto', () => {
  component.abrirFormularioAgregar();

  expect(component.mostrarFormulario()).toBe(true);
  expect(component.detalleSeleccionado()).toBeNull();
  expect(component.modoEdicion()).toBe(false);
});

it('debe abrir el formulario en modo edición', () => {
  component.abrirFormularioEditar(compra.detalles[0]);

  expect(component.mostrarFormulario()).toBe(true);
  expect(component.modoEdicion()).toBe(true);
  expect(component.detalleSeleccionado()).toEqual(
    compra.detalles[0],
  );
});

it('no debe abrir el formulario de una compra confirmada', () => {
  component.compra.set({
    ...compra,
    estado: 'Confirmada',
  });

  component.abrirFormularioAgregar();

  expect(component.mostrarFormulario()).toBe(false);
});

it('no debe abrir el formulario de una compra anulada', () => {
  component.compra.set({
    ...compra,
    estado: 'Anulada',
  });

  component.abrirFormularioAgregar();

  expect(component.mostrarFormulario()).toBe(false);
});

it('no debe permitir editar productos de una compra confirmada', () => {
  component.compra.set({
    ...compra,
    estado: 'Confirmada',
  });

  component.abrirFormularioEditar(compra.detalles[0]);

  expect(component.mostrarFormulario()).toBe(false);
});

it('no debe permitir editar productos de una compra anulada', () => {
  component.compra.set({
    ...compra,
    estado: 'Anulada',
  });

  component.abrirFormularioEditar(compra.detalles[0]);

  expect(component.mostrarFormulario()).toBe(false);
});

it('no debe permitir editar un detalle inexistente', () => {
  component.abrirFormularioEditar({
    ...compra.detalles[0],
    id: 999,
  });

  expect(component.mostrarFormulario()).toBe(false);
});

it('debe utilizar el detalle original de la compra al editar', () => {
  component.abrirFormularioEditar({
    ...compra.detalles[0],
    cantidad: 999,
  });

  expect(component.detalleSeleccionado()).toEqual(
    compra.detalles[0],
  );
});

it('debe limpiar el mensaje de éxito al agregar un producto', () => {
  component.successMessage.set('Operación exitosa');

  component.abrirFormularioAgregar();

  expect(component.successMessage()).toBe('');
});

it('debe limpiar el mensaje de éxito al editar un producto', () => {
  component.successMessage.set('Operación exitosa');

  component.abrirFormularioEditar(compra.detalles[0]);

  expect(component.successMessage()).toBe('');
});

it('debe impedir abrir otro formulario simultáneamente', () => {
  component.abrirFormularioAgregar();

  component.abrirFormularioEditar(compra.detalles[0]);

  expect(component.mostrarFormulario()).toBe(true);
  expect(component.detalleSeleccionado()).toBeNull();
});

it('debe cerrar el formulario de productos', () => {
  component.abrirFormularioAgregar();

  component.cerrarFormulario();

  expect(component.mostrarFormulario()).toBe(false);
});

it('debe limpiar el detalle seleccionado al cancelar la edición', () => {
  component.abrirFormularioEditar(compra.detalles[0]);

  component.cerrarFormulario();

  expect(component.detalleSeleccionado()).toBeNull();
  expect(component.modoEdicion()).toBe(false);
  expect(component.mostrarFormulario()).toBe(false);
});

it('debe cerrar únicamente el formulario cuando se solicita cerrar el detalle', () => {
  const emitir = vi.spyOn(component.cerrar, 'emit');

  component.abrirFormularioAgregar();

  component.cerrarDetalle();

  expect(component.mostrarFormulario()).toBe(false);
  expect(emitir).not.toHaveBeenCalled();
});

it('debe emitir el cierre cuando no existe un formulario abierto', () => {
  const emitir = vi.spyOn(component.cerrar, 'emit');

  component.cerrarDetalle();

  expect(emitir).toHaveBeenCalledTimes(1);
});

it('debe impedir recargar la compra mientras el formulario está abierto', () => {
  component.abrirFormularioAgregar();

  compraServiceMock.getCompraPorId.mockClear();

  component.cargarCompra();

  expect(
    compraServiceMock.getCompraPorId,
  ).not.toHaveBeenCalled();
});

it('debe cerrar el formulario después de guardar un producto', () => {
  component.abrirFormularioAgregar();

  component.onDetalleGuardado(
    'Producto agregado correctamente.',
  );

  expect(component.mostrarFormulario()).toBe(false);
  expect(component.detalleSeleccionado()).toBeNull();
});

it('debe mostrar el mensaje de éxito después de guardar', () => {
  component.abrirFormularioAgregar();

  component.onDetalleGuardado(
    'Producto agregado correctamente.',
  );

  expect(component.successMessage()).toBe(
    'Producto agregado correctamente.',
  );
});

it('debe notificar al componente principal después de guardar', () => {
  const emitir = vi.spyOn(
    component.compraActualizada,
    'emit',
  );

  component.abrirFormularioAgregar();

  component.onDetalleGuardado(
    'Producto agregado correctamente.',
  );

  expect(emitir).toHaveBeenCalledWith(
    'Producto agregado correctamente.',
  );
});

it('debe recargar el detalle de compra después de guardar', () => {
  component.abrirFormularioAgregar();

  compraServiceMock.getCompraPorId.mockClear();

  component.onDetalleGuardado(
    'Producto agregado correctamente.',
  );

  expect(
    compraServiceMock.getCompraPorId,
  ).toHaveBeenCalledWith(101);

  expect(
    compraServiceMock.getCompraPorId,
  ).toHaveBeenCalledTimes(1);
});

it('debe actualizar el total después de agregar un producto', () => {
  const compraActualizada: CompraDetalle = {
    ...compra,
    total: 127851.19,
    detalles: [
      ...compra.detalles,
      {
        id: 3,
        productoId: 32,
        producto: 'Amoladora angular Makita',
        cantidad: 1,
        precioUnitario: 20000,
        subtotal: 20000,
      },
    ],
  };

  compraServiceMock.getCompraPorId.mockReturnValueOnce(
    of(compraActualizada),
  );

  component.abrirFormularioAgregar();

  component.onDetalleGuardado(
    'Producto agregado correctamente.',
  );

  expect(component.totalCompra()).toBe(127851.19);
  expect(component.cantidadProductos()).toBe(3);
});

it('debe actualizar la cantidad y el total después de editar un producto', () => {
  const compraActualizada: CompraDetalle = {
    ...compra,
    total: 160351.19,
    detalles: [
      {
        ...compra.detalles[0],
        cantidad: 3,
        subtotal: 157500,
      },
      compra.detalles[1],
    ],
  };

  compraServiceMock.getCompraPorId.mockReturnValueOnce(
    of(compraActualizada),
  );

  component.abrirFormularioEditar(compra.detalles[0]);

  component.onDetalleGuardado(
    'Producto actualizado correctamente.',
  );

  expect(component.totalCompra()).toBe(160351.19);
  expect(component.compra()?.detalles[0].cantidad).toBe(3);
});

it('debe ignorar una notificación de guardado sin formulario abierto', () => {
  const emitir = vi.spyOn(
    component.compraActualizada,
    'emit',
  );

  compraServiceMock.getCompraPorId.mockClear();

  component.onDetalleGuardado('Mensaje inesperado');

  expect(emitir).not.toHaveBeenCalled();

  expect(
    compraServiceMock.getCompraPorId,
  ).not.toHaveBeenCalled();
});

it('debe permitir cerrar el mensaje de éxito', () => {
  component.successMessage.set('Operación exitosa');

  component.cerrarMensajeExito();

  expect(component.successMessage()).toBe('');
});

it('debe mostrar el botón Agregar producto en una compra borrador', () => {
  const elemento: HTMLElement = fixture.nativeElement;

  expect(
    elemento.querySelector('.btn-add-product'),
  ).not.toBeNull();
});

it('debe ocultar el botón Agregar producto en una compra confirmada', () => {
  component.compra.set({
    ...compra,
    estado: 'Confirmada',
  });

  fixture.detectChanges();

  const elemento: HTMLElement = fixture.nativeElement;

  expect(
    elemento.querySelector('.btn-add-product'),
  ).toBeNull();
});

it('debe ocultar el botón Agregar producto en una compra anulada', () => {
  component.compra.set({
    ...compra,
    estado: 'Anulada',
  });

  fixture.detectChanges();

  const elemento: HTMLElement = fixture.nativeElement;

  expect(
    elemento.querySelector('.btn-add-product'),
  ).toBeNull();
});

it('debe mostrar un botón Editar por cada producto', () => {
  const elemento: HTMLElement = fixture.nativeElement;

  expect(
    elemento.querySelectorAll('.btn-edit').length,
  ).toBe(compra.detalles.length);
});

it('debe ocultar las acciones de edición en compras confirmadas', () => {
  component.compra.set({
    ...compra,
    estado: 'Confirmada',
  });

  fixture.detectChanges();

  const elemento: HTMLElement = fixture.nativeElement;

  expect(
    elemento.querySelectorAll('.btn-edit').length,
  ).toBe(0);
});

it('debe ocultar las acciones de edición en compras anuladas', () => {
  component.compra.set({
    ...compra,
    estado: 'Anulada',
  });

  fixture.detectChanges();

  const elemento: HTMLElement = fixture.nativeElement;

  expect(
    elemento.querySelectorAll('.btn-edit').length,
  ).toBe(0);
});

it('debe abrir el formulario mediante el botón Agregar producto', () => {
  const elemento: HTMLElement = fixture.nativeElement;

  elemento
    .querySelector<HTMLButtonElement>('.btn-add-product')
    ?.click();

  fixture.detectChanges();

  expect(component.mostrarFormulario()).toBe(true);

  expect(
    elemento.querySelector('app-compra-detalle-formulario'),
  ).not.toBeNull();
});

it('debe abrir el formulario mediante el botón Editar', () => {
  const elemento: HTMLElement = fixture.nativeElement;

  elemento
    .querySelector<HTMLButtonElement>('.btn-edit')
    ?.click();

  fixture.detectChanges();

  expect(component.mostrarFormulario()).toBe(true);
  expect(component.modoEdicion()).toBe(true);
  expect(component.detalleSeleccionado()?.id).toBe(1);
});

it('debe solicitar los productos del proveedor al abrir el formulario', () => {
  component.abrirFormularioAgregar();

  fixture.detectChanges();

  expect(
    compraServiceMock.getProductosCompra,
  ).toHaveBeenCalledWith(1);
});

it('debe regresar al detalle mediante el botón Cancelar', () => {
  component.abrirFormularioAgregar();

  fixture.detectChanges();

  const elemento: HTMLElement = fixture.nativeElement;

  elemento
    .querySelector<HTMLButtonElement>('.btn-cancel')
    ?.click();

  fixture.detectChanges();

  expect(component.mostrarFormulario()).toBe(false);

  expect(
    elemento.querySelector('.compra-detalle'),
  ).not.toBeNull();
});
it('debe enfocar el título al abrir el formulario de agregar producto', async () => {
  component.abrirFormularioAgregar();

  fixture.detectChanges();
  await fixture.whenStable();

  const elemento: HTMLElement = fixture.nativeElement;

  const titulo = elemento.querySelector(
    '#compra-detalle-formulario-titulo',
  );

  expect(titulo).not.toBeNull();
  expect(document.activeElement).toBe(titulo);
});

it('debe enfocar el título al abrir el formulario de edición', async () => {
  component.abrirFormularioEditar(compra.detalles[0]);

  fixture.detectChanges();
  await fixture.whenStable();

  const elemento: HTMLElement = fixture.nativeElement;

  const titulo = elemento.querySelector(
    '#compra-detalle-formulario-titulo',
  );

  expect(titulo).not.toBeNull();
  expect(document.activeElement).toBe(titulo);
});

it('debe devolver el foco al detalle después de cancelar', async () => {
  component.abrirFormularioAgregar();

  fixture.detectChanges();
  await fixture.whenStable();

  component.cerrarFormulario();

  fixture.detectChanges();
  await fixture.whenStable();

  const elemento: HTMLElement = fixture.nativeElement;

  const titulo = elemento.querySelector(
    '#compra-detalle-titulo',
  );

  expect(titulo).not.toBeNull();
  expect(document.activeElement).toBe(titulo);
});

it('debe impedir cerrar el formulario durante el guardado', () => {
  component.abrirFormularioAgregar();

  fixture.detectChanges();

  const formulario = fixture.debugElement.query(
    By.directive(CompraDetalleFormularioComponent),
  ).componentInstance as CompraDetalleFormularioComponent;

  formulario.isSaving.set(true);

  component.cerrarFormulario();

  expect(component.mostrarFormulario()).toBe(true);
});

it('debe impedir cerrar el detalle durante el guardado de un producto', () => {
  const emitir = vi.spyOn(component.cerrar, 'emit');

  component.abrirFormularioAgregar();

  fixture.detectChanges();

  const formulario = fixture.debugElement.query(
    By.directive(CompraDetalleFormularioComponent),
  ).componentInstance as CompraDetalleFormularioComponent;

  formulario.isSaving.set(true);

  component.cerrarDetalle();

  expect(component.mostrarFormulario()).toBe(true);
  expect(emitir).not.toHaveBeenCalled();
});

it('debe permitir cerrar el formulario cuando finaliza el guardado', () => {
  component.abrirFormularioAgregar();

  fixture.detectChanges();

  const formulario = fixture.debugElement.query(
    By.directive(CompraDetalleFormularioComponent),
  ).componentInstance as CompraDetalleFormularioComponent;

  formulario.isSaving.set(true);

  component.cerrarFormulario();

  expect(component.mostrarFormulario()).toBe(true);

  formulario.isSaving.set(false);

  component.cerrarFormulario();

  expect(component.mostrarFormulario()).toBe(false);
});

it('debe recuperar el foco después de guardar un producto', async () => {
  component.abrirFormularioAgregar();

  fixture.detectChanges();
  await fixture.whenStable();

  component.onDetalleGuardado(
    'Producto agregado correctamente.',
  );

  fixture.detectChanges();
  await fixture.whenStable();

  const elemento: HTMLElement = fixture.nativeElement;

  const titulo = elemento.querySelector(
    '#compra-detalle-titulo',
  );

  expect(titulo).not.toBeNull();
  expect(document.activeElement).toBe(titulo);
});
it('debe iniciar sin un detalle seleccionado para eliminar', () => {
  expect(component.detalleParaEliminar()).toBeNull();
});

it('debe iniciar sin una eliminación en curso', () => {
  expect(component.isDeleting()).toBe(false);
});

it('debe iniciar sin errores de eliminación', () => {
  expect(component.errorEliminacion()).toBe('');
});

it('debe solicitar la eliminación de un producto', () => {
  component.solicitarEliminarDetalle(compra.detalles[0]);

  expect(component.detalleParaEliminar()).toEqual(
    compra.detalles[0],
  );
});

it('debe utilizar el detalle original al solicitar la eliminación', () => {
  component.solicitarEliminarDetalle({
    ...compra.detalles[0],
    cantidad: 999,
  });

  expect(component.detalleParaEliminar()).toEqual(
    compra.detalles[0],
  );
});

it('debe rechazar la eliminación de un detalle inexistente', () => {
  component.solicitarEliminarDetalle({
    ...compra.detalles[0],
    id: 999,
  });

  expect(component.detalleParaEliminar()).toBeNull();
});

it('debe rechazar un ID de detalle inválido', () => {
  component.solicitarEliminarDetalle({
    ...compra.detalles[0],
    id: 0,
  });

  expect(component.detalleParaEliminar()).toBeNull();
});

it('no debe permitir eliminar productos de una compra confirmada', () => {
  component.compra.set({
    ...compra,
    estado: 'Confirmada',
  });

  component.solicitarEliminarDetalle(compra.detalles[0]);

  expect(component.detalleParaEliminar()).toBeNull();
});

it('no debe permitir eliminar productos de una compra anulada', () => {
  component.compra.set({
    ...compra,
    estado: 'Anulada',
  });

  component.solicitarEliminarDetalle(compra.detalles[0]);

  expect(component.detalleParaEliminar()).toBeNull();
});

it('no debe solicitar una eliminación mientras se carga la compra', () => {
  component.isLoading.set(true);

  component.solicitarEliminarDetalle(compra.detalles[0]);

  expect(component.detalleParaEliminar()).toBeNull();
});

it('no debe permitir eliminar mientras el formulario está abierto', () => {
  component.abrirFormularioAgregar();

  component.solicitarEliminarDetalle(compra.detalles[0]);

  expect(component.detalleParaEliminar()).toBeNull();
});

it('debe limpiar los mensajes al solicitar una eliminación', () => {
  component.successMessage.set('Mensaje anterior');
  component.errorEliminacion.set('Error anterior');

  component.solicitarEliminarDetalle(compra.detalles[0]);

  expect(component.successMessage()).toBe('');
  expect(component.errorEliminacion()).toBe('');
});

it('debe cancelar una eliminación', () => {
  component.solicitarEliminarDetalle(compra.detalles[0]);

  component.cancelarEliminacion();

  expect(component.detalleParaEliminar()).toBeNull();

  expect(
    compraServiceMock.eliminarDetalle,
  ).not.toHaveBeenCalled();
});

it('debe impedir cancelar mientras se está eliminando', () => {
  component.solicitarEliminarDetalle(compra.detalles[0]);

  component.isDeleting.set(true);

  component.cancelarEliminacion();

  expect(component.detalleParaEliminar()).not.toBeNull();
});

it('no debe eliminar si no se seleccionó un detalle', () => {
  component.confirmarEliminacion();

  expect(
    compraServiceMock.eliminarDetalle,
  ).not.toHaveBeenCalled();
});

it('debe enviar los identificadores correctos al eliminar', () => {
  compraServiceMock.eliminarDetalle.mockReturnValue(
    of({
      mensaje: 'Detalle eliminado correctamente.',
      compraId: 101,
      detalleId: 1,
      totalCompra: 2851.19,
    }),
  );

  component.solicitarEliminarDetalle(compra.detalles[0]);

  component.confirmarEliminacion();

  expect(
    compraServiceMock.eliminarDetalle,
  ).toHaveBeenCalledWith(101, 1);
});

it('debe actualizar el detalle después de eliminar un producto', () => {
  const compraActualizada: CompraDetalle = {
    ...compra,
    total: 2851.19,
    detalles: [compra.detalles[1]],
  };

  compraServiceMock.eliminarDetalle.mockReturnValue(
    of({
      mensaje: 'Detalle eliminado correctamente.',
      compraId: 101,
      detalleId: 1,
      totalCompra: 2851.19,
    }),
  );

  compraServiceMock.getCompraPorId.mockReturnValueOnce(
    of(compraActualizada),
  );

  component.solicitarEliminarDetalle(compra.detalles[0]);

  component.confirmarEliminacion();

  expect(component.detalleParaEliminar()).toBeNull();
  expect(component.cantidadProductos()).toBe(1);
  expect(component.totalCompra()).toBe(2851.19);
  expect(component.isDeleting()).toBe(false);

  expect(component.successMessage()).toBe(
    'Detalle eliminado correctamente.',
  );
});

it('debe notificar al componente principal después de eliminar', () => {
  const emitir = vi.spyOn(
    component.compraActualizada,
    'emit',
  );

  compraServiceMock.eliminarDetalle.mockReturnValue(
    of({
      mensaje: 'Detalle eliminado correctamente.',
      compraId: 101,
      detalleId: 1,
      totalCompra: 2851.19,
    }),
  );

  component.solicitarEliminarDetalle(compra.detalles[0]);

  component.confirmarEliminacion();

  expect(emitir).toHaveBeenCalledWith(
    'Detalle eliminado correctamente.',
  );
});

it('debe impedir solicitudes duplicadas de eliminación', () => {
  const respuestaPendiente = new Subject<{
    mensaje: string;
    compraId: number;
    detalleId: number;
    totalCompra: number;
  }>();

  compraServiceMock.eliminarDetalle.mockReturnValue(
    respuestaPendiente.asObservable(),
  );

  component.solicitarEliminarDetalle(compra.detalles[0]);

  component.confirmarEliminacion();
  component.confirmarEliminacion();

  expect(
    compraServiceMock.eliminarDetalle,
  ).toHaveBeenCalledTimes(1);

  expect(component.isDeleting()).toBe(true);

  respuestaPendiente.complete();

  expect(component.isDeleting()).toBe(false);
});

it('debe manejar errores durante la eliminación', () => {
  compraServiceMock.eliminarDetalle.mockReturnValue(
    throwError(
      () => new HttpErrorResponse({
        status: 409,
        error: 'No se puede eliminar el producto.',
      }),
    ),
  );

  component.solicitarEliminarDetalle(compra.detalles[0]);

  component.confirmarEliminacion();

  expect(component.errorEliminacion()).toBe(
    'No se puede eliminar el producto.',
  );

  expect(component.detalleParaEliminar()).not.toBeNull();
  expect(component.isDeleting()).toBe(false);
  expect(component.cantidadProductos()).toBe(2);
});

it('debe impedir cerrar el detalle durante la eliminación', () => {
  const emitir = vi.spyOn(component.cerrar, 'emit');

  component.solicitarEliminarDetalle(compra.detalles[0]);

  component.isDeleting.set(true);

  component.cerrarDetalle();

  expect(emitir).not.toHaveBeenCalled();
  expect(component.detalleParaEliminar()).not.toBeNull();
});

it('debe regresar al detalle al cerrar la confirmación', () => {
  const emitir = vi.spyOn(component.cerrar, 'emit');

  component.solicitarEliminarDetalle(compra.detalles[0]);

  component.cerrarDetalle();

  expect(component.detalleParaEliminar()).toBeNull();
  expect(emitir).not.toHaveBeenCalled();
});

it('debe mostrar un botón Eliminar por cada producto del borrador', () => {
  const elemento: HTMLElement = fixture.nativeElement;

  expect(
    elemento.querySelectorAll('.btn-delete').length,
  ).toBe(compra.detalles.length);
});

it('debe ocultar los botones Eliminar en compras confirmadas', () => {
  component.compra.set({
    ...compra,
    estado: 'Confirmada',
  });

  fixture.detectChanges();

  const elemento: HTMLElement = fixture.nativeElement;

  expect(
    elemento.querySelectorAll('.btn-delete').length,
  ).toBe(0);
});

it('debe mostrar la pantalla de confirmación al presionar Eliminar', () => {
  const elemento: HTMLElement = fixture.nativeElement;

  elemento
    .querySelector<HTMLButtonElement>('.btn-delete')
    ?.click();

  fixture.detectChanges();

  expect(
    elemento.querySelector('.delete-confirmation'),
  ).not.toBeNull();

  expect(
    elemento.querySelector('.delete-product')?.textContent,
  ).toContain(compra.detalles[0].producto);
});
it('debe iniciar con la confirmación de compra cerrada', () => {
  expect(component.mostrarConfirmacionCompra()).toBe(false);
});

it('debe iniciar sin una confirmación en curso', () => {
  expect(component.isConfirming()).toBe(false);
});

it('debe iniciar sin errores de confirmación', () => {
  expect(component.errorConfirmacion()).toBe('');
});

it('debe permitir confirmar una compra borrador con productos', () => {
  expect(component.puedeConfirmarCompra()).toBe(true);
});

it('no debe permitir confirmar una compra sin productos', () => {
  component.compra.set({
    ...compra,
    total: 0,
    detalles: [],
  });

  expect(component.puedeConfirmarCompra()).toBe(false);
});

it('no debe permitir confirmar una compra confirmada', () => {
  component.compra.set({
    ...compra,
    estado: 'Confirmada',
  });

  expect(component.puedeConfirmarCompra()).toBe(false);
});

it('no debe permitir confirmar una compra anulada', () => {
  component.compra.set({
    ...compra,
    estado: 'Anulada',
  });

  expect(component.puedeConfirmarCompra()).toBe(false);
});

it('no debe permitir confirmar mientras se carga la compra', () => {
  component.isLoading.set(true);

  expect(component.puedeConfirmarCompra()).toBe(false);
});

it('no debe permitir confirmar mientras se edita un producto', () => {
  component.abrirFormularioEditar(compra.detalles[0]);

  expect(component.puedeConfirmarCompra()).toBe(false);
});

it('no debe permitir confirmar mientras se elimina un producto', () => {
  component.solicitarEliminarDetalle(compra.detalles[0]);

  expect(component.puedeConfirmarCompra()).toBe(false);
});

it('debe abrir la pantalla de confirmación de compra', () => {
  component.solicitarConfirmacionCompra();

  expect(component.mostrarConfirmacionCompra()).toBe(true);
});

it('debe limpiar los mensajes anteriores al solicitar confirmación', () => {
  component.successMessage.set('Mensaje anterior');
  component.errorConfirmacion.set('Error anterior');

  component.solicitarConfirmacionCompra();

  expect(component.successMessage()).toBe('');
  expect(component.errorConfirmacion()).toBe('');
});

it('debe cancelar la confirmación sin modificar la compra', () => {
  component.solicitarConfirmacionCompra();

  component.cancelarConfirmacionCompra();

  expect(component.mostrarConfirmacionCompra()).toBe(false);
  expect(component.compra()?.estado).toBe('Borrador');

  expect(
    compraServiceMock.confirmarCompra,
  ).not.toHaveBeenCalled();
});

it('debe impedir cancelar durante la confirmación', () => {
  component.solicitarConfirmacionCompra();

  component.isConfirming.set(true);

  component.cancelarConfirmacionCompra();

  expect(component.mostrarConfirmacionCompra()).toBe(true);
});

it('no debe confirmar sin una confirmación previa', () => {
  component.confirmarCompra();

  expect(
    compraServiceMock.confirmarCompra,
  ).not.toHaveBeenCalled();
});

it('debe enviar el identificador correcto al confirmar', () => {
  compraServiceMock.confirmarCompra.mockReturnValue(
    of({
      mensaje: 'Compra confirmada correctamente.',
      compraId: 101,
      estado: 'Confirmada',
      movimientosRegistrados: 2,
    }),
  );

  component.solicitarConfirmacionCompra();

  component.confirmarCompra();

  expect(
    compraServiceMock.confirmarCompra,
  ).toHaveBeenCalledWith(101);
});

it('debe actualizar el estado después de confirmar la compra', () => {
  const compraConfirmada: CompraDetalle = {
    ...compra,
    estado: 'Confirmada',
  };

  compraServiceMock.confirmarCompra.mockReturnValue(
    of({
      mensaje: 'Compra confirmada correctamente.',
      compraId: 101,
      estado: 'Confirmada',
      movimientosRegistrados: 2,
    }),
  );

  compraServiceMock.getCompraPorId.mockReturnValueOnce(
    of(compraConfirmada),
  );

  component.solicitarConfirmacionCompra();

  component.confirmarCompra();

  expect(component.compra()?.estado).toBe('Confirmada');
  expect(component.esConfirmada()).toBe(true);
  expect(component.esBorrador()).toBe(false);
  expect(component.isConfirming()).toBe(false);
  expect(component.mostrarConfirmacionCompra()).toBe(false);

  expect(component.totalCompra()).toBe(compra.total);
  expect(component.cantidadProductos()).toBe(2);

  expect(component.successMessage()).toBe(
    'Compra confirmada correctamente.',
  );
});

it('debe notificar al componente principal después de confirmar', () => {
  const emitir = vi.spyOn(
    component.compraActualizada,
    'emit',
  );

  compraServiceMock.confirmarCompra.mockReturnValue(
    of({
      mensaje: 'Compra confirmada correctamente.',
      compraId: 101,
      estado: 'Confirmada',
      movimientosRegistrados: 2,
    }),
  );

  component.solicitarConfirmacionCompra();

  component.confirmarCompra();

  expect(emitir).toHaveBeenCalledWith(
    'Compra confirmada correctamente.',
  );
});

it('debe impedir solicitudes duplicadas de confirmación', () => {
  const respuestaPendiente = new Subject<{
    mensaje: string;
    compraId: number;
    estado: 'Confirmada';
    movimientosRegistrados: number;
  }>();

  compraServiceMock.confirmarCompra.mockReturnValue(
    respuestaPendiente.asObservable(),
  );

  component.solicitarConfirmacionCompra();

  component.confirmarCompra();
  component.confirmarCompra();

  expect(
    compraServiceMock.confirmarCompra,
  ).toHaveBeenCalledTimes(1);

  expect(component.isConfirming()).toBe(true);

  respuestaPendiente.complete();

  expect(component.isConfirming()).toBe(false);
});

it('debe manejar errores al confirmar una compra', () => {
  compraServiceMock.confirmarCompra.mockReturnValue(
    throwError(
      () => new HttpErrorResponse({
        status: 409,
        error: 'No se puede confirmar la compra.',
      }),
    ),
  );

  component.solicitarConfirmacionCompra();

  component.confirmarCompra();

  expect(component.errorConfirmacion()).toBe(
    'No se puede confirmar la compra.',
  );

  expect(component.isConfirming()).toBe(false);
  expect(component.mostrarConfirmacionCompra()).toBe(true);
  expect(component.compra()?.estado).toBe('Borrador');
});

it('debe impedir cerrar el modal durante la confirmación', () => {
  const emitir = vi.spyOn(component.cerrar, 'emit');

  component.solicitarConfirmacionCompra();

  component.isConfirming.set(true);

  component.cerrarDetalle();

  expect(emitir).not.toHaveBeenCalled();
  expect(component.mostrarConfirmacionCompra()).toBe(true);
});

it('debe regresar al detalle al cancelar mediante cerrarDetalle', () => {
  const emitir = vi.spyOn(component.cerrar, 'emit');

  component.solicitarConfirmacionCompra();

  component.cerrarDetalle();

  expect(component.mostrarConfirmacionCompra()).toBe(false);
  expect(emitir).not.toHaveBeenCalled();
});

it('debe mostrar el botón Confirmar compra en un borrador', () => {
  const elemento: HTMLElement = fixture.nativeElement;

  const boton = elemento.querySelector<HTMLButtonElement>(
    '.btn-confirm-purchase',
  );

  expect(boton).not.toBeNull();
  expect(boton?.disabled).toBe(false);
});

it('debe deshabilitar Confirmar compra cuando no hay productos', () => {
  component.compra.set({
    ...compra,
    detalles: [],
    total: 0,
  });

  fixture.detectChanges();

  const elemento: HTMLElement = fixture.nativeElement;

  const boton = elemento.querySelector<HTMLButtonElement>(
    '.btn-confirm-purchase',
  );

  expect(boton).not.toBeNull();
  expect(boton?.disabled).toBe(true);
});

it('debe mostrar la pantalla de confirmación al presionar Confirmar compra', () => {
  const elemento: HTMLElement = fixture.nativeElement;

  elemento
    .querySelector<HTMLButtonElement>('.btn-confirm-purchase')
    ?.click();

  fixture.detectChanges();

  expect(component.mostrarConfirmacionCompra()).toBe(true);

  expect(
    elemento.querySelector('.confirm-purchase'),
  ).not.toBeNull();

  expect(
    elemento.querySelector('.confirm-summary')?.textContent,
  ).toContain('Compra #101');
});
it('debe iniciar con la confirmación de anulación cerrada', () => {
  expect(component.mostrarAnulacionCompra()).toBe(false);
});

it('debe iniciar sin una anulación en curso', () => {
  expect(component.isCancelling()).toBe(false);
});

it('debe iniciar sin errores de anulación', () => {
  expect(component.errorAnulacion()).toBe('');
});

it('debe permitir anular una compra en borrador', () => {
  expect(component.puedeAnularCompra()).toBe(true);
});

it('debe permitir anular una compra sin productos', () => {
  component.compra.set({
    ...compra,
    detalles: [],
    total: 0,
  });

  expect(component.puedeAnularCompra()).toBe(true);
});

it('no debe permitir anular una compra confirmada', () => {
  component.compra.set({
    ...compra,
    estado: 'Confirmada',
  });

  expect(component.puedeAnularCompra()).toBe(false);
});

it('no debe permitir anular una compra ya anulada', () => {
  component.compra.set({
    ...compra,
    estado: 'Anulada',
  });

  expect(component.puedeAnularCompra()).toBe(false);
});

it('no debe permitir anular mientras se carga la compra', () => {
  component.isLoading.set(true);

  expect(component.puedeAnularCompra()).toBe(false);
});

it('no debe permitir anular cuando existe un error de carga', () => {
  component.errorMessage.set('Error de prueba');

  expect(component.puedeAnularCompra()).toBe(false);
});

it('no debe permitir anular mientras está abierto el formulario', () => {
  component.abrirFormularioAgregar();

  expect(component.puedeAnularCompra()).toBe(false);
});

it('no debe permitir anular durante una eliminación', () => {
  component.solicitarEliminarDetalle(compra.detalles[0]);

  expect(component.puedeAnularCompra()).toBe(false);
});

it('no debe permitir anular durante una confirmación', () => {
  component.solicitarConfirmacionCompra();

  expect(component.puedeAnularCompra()).toBe(false);
});

it('debe abrir la pantalla de anulación', () => {
  component.solicitarAnulacionCompra();

  expect(component.mostrarAnulacionCompra()).toBe(true);
});

it('debe limpiar los mensajes anteriores al solicitar la anulación', () => {
  component.successMessage.set('Mensaje anterior');
  component.errorAnulacion.set('Error anterior');

  component.solicitarAnulacionCompra();

  expect(component.successMessage()).toBe('');
  expect(component.errorAnulacion()).toBe('');
});

it('debe cancelar la anulación sin modificar la compra', () => {
  component.solicitarAnulacionCompra();

  component.cancelarAnulacionCompra();

  expect(component.mostrarAnulacionCompra()).toBe(false);
  expect(component.compra()?.estado).toBe('Borrador');

  expect(
    compraServiceMock.anularCompra,
  ).not.toHaveBeenCalled();
});

it('debe impedir cancelar mientras se está anulando', () => {
  component.solicitarAnulacionCompra();

  component.isCancelling.set(true);

  component.cancelarAnulacionCompra();

  expect(component.mostrarAnulacionCompra()).toBe(true);
});

it('no debe anular sin solicitar confirmación previamente', () => {
  component.anularCompra();

  expect(
    compraServiceMock.anularCompra,
  ).not.toHaveBeenCalled();
});

it('debe enviar el identificador correcto al anular', () => {
  compraServiceMock.anularCompra.mockReturnValue(
    of({
      mensaje: 'Compra anulada correctamente.',
      compraId: 101,
      estado: 'Anulada',
    }),
  );

  component.solicitarAnulacionCompra();

  component.anularCompra();

  expect(
    compraServiceMock.anularCompra,
  ).toHaveBeenCalledWith(101);
});

it('debe actualizar el estado después de anular la compra', () => {
  const compraAnulada: CompraDetalle = {
    ...compra,
    estado: 'Anulada',
  };

  compraServiceMock.anularCompra.mockReturnValue(
    of({
      mensaje: 'Compra anulada correctamente.',
      compraId: 101,
      estado: 'Anulada',
    }),
  );

  compraServiceMock.getCompraPorId.mockReturnValueOnce(
    of(compraAnulada),
  );

  component.solicitarAnulacionCompra();

  component.anularCompra();

  expect(component.compra()?.estado).toBe('Anulada');
  expect(component.esAnulada()).toBe(true);
  expect(component.esBorrador()).toBe(false);
  expect(component.esConfirmada()).toBe(false);
  expect(component.isCancelling()).toBe(false);
  expect(component.mostrarAnulacionCompra()).toBe(false);

  expect(component.successMessage()).toBe(
    'Compra anulada correctamente.',
  );
});

it('debe conservar los productos y el total de la compra anulada', () => {
  compraServiceMock.anularCompra.mockReturnValue(
    of({
      mensaje: 'Compra anulada correctamente.',
      compraId: 101,
      estado: 'Anulada',
    }),
  );

  compraServiceMock.getCompraPorId.mockReturnValueOnce(
    of({
      ...compra,
      estado: 'Anulada',
    }),
  );

  component.solicitarAnulacionCompra();

  component.anularCompra();

  expect(component.cantidadProductos()).toBe(2);
  expect(component.totalCompra()).toBe(compra.total);

  expect(component.compra()?.detalles).toEqual(
    compra.detalles,
  );
});

it('debe notificar al componente principal después de anular', () => {
  const emitir = vi.spyOn(
    component.compraActualizada,
    'emit',
  );

  compraServiceMock.anularCompra.mockReturnValue(
    of({
      mensaje: 'Compra anulada correctamente.',
      compraId: 101,
      estado: 'Anulada',
    }),
  );

  component.solicitarAnulacionCompra();

  component.anularCompra();

  expect(emitir).toHaveBeenCalledWith(
    'Compra anulada correctamente.',
  );
});

it('debe impedir solicitudes duplicadas de anulación', () => {
  const respuestaPendiente = new Subject<{
    mensaje: string;
    compraId: number;
    estado: 'Anulada';
  }>();

  compraServiceMock.anularCompra.mockReturnValue(
    respuestaPendiente.asObservable(),
  );

  component.solicitarAnulacionCompra();

  component.anularCompra();
  component.anularCompra();

  expect(
    compraServiceMock.anularCompra,
  ).toHaveBeenCalledTimes(1);

  expect(component.isCancelling()).toBe(true);

  respuestaPendiente.complete();

  expect(component.isCancelling()).toBe(false);
});

it('debe manejar errores durante la anulación', () => {
  compraServiceMock.anularCompra.mockReturnValue(
    throwError(
      () => new HttpErrorResponse({
        status: 409,
        error: 'No se puede anular la compra.',
      }),
    ),
  );

  component.solicitarAnulacionCompra();

  component.anularCompra();

  expect(component.errorAnulacion()).toBe(
    'No se puede anular la compra.',
  );

  expect(component.isCancelling()).toBe(false);
  expect(component.mostrarAnulacionCompra()).toBe(true);
  expect(component.compra()?.estado).toBe('Borrador');
});

it('debe impedir cerrar el modal durante la anulación', () => {
  const emitir = vi.spyOn(component.cerrar, 'emit');

  component.solicitarAnulacionCompra();

  component.isCancelling.set(true);

  component.cerrarDetalle();

  expect(emitir).not.toHaveBeenCalled();
  expect(component.mostrarAnulacionCompra()).toBe(true);
});

it('debe regresar al detalle al cerrar la confirmación de anulación', () => {
  const emitir = vi.spyOn(component.cerrar, 'emit');

  component.solicitarAnulacionCompra();

  component.cerrarDetalle();

  expect(component.mostrarAnulacionCompra()).toBe(false);
  expect(emitir).not.toHaveBeenCalled();
});

it('debe mostrar el botón Anular compra en un borrador', () => {
  const elemento: HTMLElement = fixture.nativeElement;

  const boton = elemento.querySelector<HTMLButtonElement>(
    '.btn-cancel-purchase',
  );

  expect(boton).not.toBeNull();
  expect(boton?.disabled).toBe(false);
});

it('debe ocultar el botón Anular compra en compras confirmadas', () => {
  component.compra.set({
    ...compra,
    estado: 'Confirmada',
  });

  fixture.detectChanges();

  const elemento: HTMLElement = fixture.nativeElement;

  expect(
    elemento.querySelector('.btn-cancel-purchase'),
  ).toBeNull();
});

it('debe ocultar el botón Anular compra en compras anuladas', () => {
  component.compra.set({
    ...compra,
    estado: 'Anulada',
  });

  fixture.detectChanges();

  const elemento: HTMLElement = fixture.nativeElement;

  expect(
    elemento.querySelector('.btn-cancel-purchase'),
  ).toBeNull();
});

it('debe mostrar la pantalla de confirmación al presionar Anular compra', () => {
  const elemento: HTMLElement = fixture.nativeElement;

  elemento
    .querySelector<HTMLButtonElement>('.btn-cancel-purchase')
    ?.click();

  fixture.detectChanges();

  expect(component.mostrarAnulacionCompra()).toBe(true);

  expect(
    elemento.querySelector('.cancel-purchase'),
  ).not.toBeNull();

  expect(
    elemento.querySelector('.cancel-status')?.textContent,
  ).toContain('Anulada');
});

it('debe deshabilitar los botones durante la anulación', () => {
  component.solicitarAnulacionCompra();

  component.isCancelling.set(true);

  fixture.detectChanges();

  const elemento: HTMLElement = fixture.nativeElement;

  const botones = Array.from(
    elemento.querySelectorAll<HTMLButtonElement>(
      '.cancel-purchase .delete-footer button',
    ),
  );

  expect(botones.length).toBe(2);

  expect(
    botones.every(boton => boton.disabled),
  ).toBe(true);
});
});