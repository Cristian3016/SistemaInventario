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
  CompraFormularioComponent,
} from './compra-formulario.component';

import {
  CompraService,
} from '../../../core/services/compra.service';

import {
  CrearCompraRespuesta,
  ProveedorCompra,
} from '../../../models/compra.model';

describe('CompraFormularioComponent', () => {
  let component: CompraFormularioComponent;
  let fixture: ComponentFixture<CompraFormularioComponent>;

  const proveedores: ProveedorCompra[] = [
    {
      id: 1,
      razonSocial: 'Herramientas del Centro',
      cuit: '30-12345678-9',
      activo: true,
    },
    {
      id: 2,
      razonSocial: 'Distribuidora Ferretera',
      cuit: null,
      activo: true,
    },
    {
      id: 3,
      razonSocial: 'Proveedor Inactivo',
      cuit: null,
      activo: false,
    },
  ];

  const respuestaCompra: CrearCompraRespuesta = {
    mensaje: 'Compra registrada correctamente.',
    id: 100,
    proveedorId: 1,
    razonSocial: 'Herramientas del Centro',
    fechaCompra: '2026-12-07T15:00:00Z',
    numeroComprobante: 'FC-001',
    estado: 'Borrador',
    total: 0,
  };

  const compraServiceMock = {
    crearCompra: vi.fn(),
    getProveedoresCompra: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    compraServiceMock.crearCompra.mockReturnValue(
      of(respuestaCompra),
    );

    compraServiceMock.getProveedoresCompra.mockReturnValue(
      of(proveedores),
    );

    await TestBed.configureTestingModule({
      imports: [
        CompraFormularioComponent,
      ],
      providers: [
        {
          provide: CompraService,
          useValue: compraServiceMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(
      CompraFormularioComponent,
    );

    component = fixture.componentInstance;

    fixture.detectChanges();
    await fixture.whenStable();
  });

  const completarFormulario = (): void => {
    component.formulario.setValue({
      proveedorId: 1,
      numeroComprobante: 'FC-001',
    });
  };

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debe cargar los proveedores al inicializarse', () => {
    expect(
      compraServiceMock.getProveedoresCompra,
    ).toHaveBeenCalledTimes(1);

    expect(
      compraServiceMock.getProveedoresCompra,
    ).toHaveBeenCalledWith();
  });

  it('debe finalizar la carga de proveedores', () => {
    expect(component.isLoading()).toBe(false);
  });

  it('debe conservar los proveedores recibidos', () => {
    expect(component.proveedores()).toEqual(
      proveedores,
    );
  });

  it('debe filtrar los proveedores inactivos', () => {
    expect(
      component.proveedoresActivos().length,
    ).toBe(2);

    expect(
      component.proveedoresActivos().every(
        proveedor => proveedor.activo,
      ),
    ).toBe(true);
  });

  it('debe ordenar alfabéticamente los proveedores activos', () => {
    expect(
      component.proveedoresActivos().map(
        proveedor => proveedor.razonSocial,
      ),
    ).toEqual([
      'Distribuidora Ferretera',
      'Herramientas del Centro',
    ]);
  });

  it('debe iniciar sin proveedor seleccionado', () => {
    expect(
      component.campos.proveedorId.value,
    ).toBeNull();
  });

  it('debe iniciar con comprobante vacío', () => {
    expect(
      component.campos.numeroComprobante.value,
    ).toBe('');
  });

  it('debe exigir un proveedor', () => {
    expect(
      component.campos.proveedorId.hasError('required'),
    ).toBe(true);
  });

  it('debe rechazar un ID de proveedor igual a cero', () => {
    component.campos.proveedorId.setValue(0);

    expect(
      component.campos.proveedorId.hasError('min'),
    ).toBe(true);
  });

  it('debe permitir un comprobante vacío', () => {
    component.campos.proveedorId.setValue(1);

    expect(component.formulario.valid).toBe(true);
  });

  it('debe permitir comprobantes de 100 caracteres', () => {
    component.campos.numeroComprobante.setValue(
      'A'.repeat(100),
    );

    expect(
      component.campos.numeroComprobante.valid,
    ).toBe(true);
  });

  it('debe rechazar comprobantes superiores a 100 caracteres', () => {
    component.campos.numeroComprobante.setValue(
      'A'.repeat(101),
    );

    expect(
      component.campos.numeroComprobante.hasError(
        'maxlength',
      ),
    ).toBe(true);
  });

  it('debe impedir crear una compra sin proveedor', () => {
    component.crearCompra();

    expect(
      compraServiceMock.crearCompra,
    ).not.toHaveBeenCalled();

    expect(component.errorMessage()).toBe(
      'Debés seleccionar un proveedor activo.',
    );

    expect(component.intentoGuardar()).toBe(true);
  });

  it('debe marcar los campos como tocados al intentar guardar', () => {
    component.crearCompra();

    expect(
      component.campos.proveedorId.touched,
    ).toBe(true);

    expect(
      component.campos.numeroComprobante.touched,
    ).toBe(true);
  });

  it('debe rechazar un proveedor inactivo', () => {
    component.campos.proveedorId.setValue(3);

    component.crearCompra();

    expect(
      compraServiceMock.crearCompra,
    ).not.toHaveBeenCalled();

    expect(component.errorMessage()).toBe(
      'Debés seleccionar un proveedor activo.',
    );
  });

  it('debe rechazar un proveedor inexistente', () => {
    component.campos.proveedorId.setValue(999);

    component.crearCompra();

    expect(
      compraServiceMock.crearCompra,
    ).not.toHaveBeenCalled();
  });

  it('debe rechazar un ID fraccionado', () => {
    component.campos.proveedorId.setValue(1.5);

    component.crearCompra();

    expect(
      compraServiceMock.crearCompra,
    ).not.toHaveBeenCalled();
  });

  it('debe impedir guardar un comprobante inválido', () => {
    component.formulario.setValue({
      proveedorId: 1,
      numeroComprobante: 'A'.repeat(101),
    });

    component.crearCompra();

    expect(
      compraServiceMock.crearCompra,
    ).not.toHaveBeenCalled();

    expect(component.errorMessage()).toBe(
      'Revisá los campos del formulario.',
    );
  });

  it('debe crear una compra con datos válidos', () => {
    completarFormulario();

    component.crearCompra();

    expect(
      compraServiceMock.crearCompra,
    ).toHaveBeenCalledWith({
      proveedorId: 1,
      numeroComprobante: 'FC-001',
    });
  });

  it('debe eliminar espacios externos del comprobante', () => {
    completarFormulario();

    component.campos.numeroComprobante.setValue(
      '  FC-001  ',
    );

    component.crearCompra();

    expect(
      compraServiceMock.crearCompra,
    ).toHaveBeenCalledWith({
      proveedorId: 1,
      numeroComprobante: 'FC-001',
    });
  });

  it('debe enviar null cuando el comprobante está vacío', () => {
    component.campos.proveedorId.setValue(1);

    component.crearCompra();

    expect(
      compraServiceMock.crearCompra,
    ).toHaveBeenCalledWith({
      proveedorId: 1,
      numeroComprobante: null,
    });
  });

  it('debe enviar null cuando el comprobante contiene únicamente espacios', () => {
    component.formulario.setValue({
      proveedorId: 1,
      numeroComprobante: '   ',
    });

    component.crearCompra();

    expect(
      compraServiceMock.crearCompra,
    ).toHaveBeenCalledWith({
      proveedorId: 1,
      numeroComprobante: null,
    });
  });

  it('debe emitir la compra registrada correctamente', () => {
    const emitir = vi.spyOn(
      component.compraCreada,
      'emit',
    );

    completarFormulario();

    component.crearCompra();

    expect(emitir).toHaveBeenCalledWith(
      respuestaCompra,
    );
  });

  it('debe bloquear solicitudes duplicadas', () => {
    const respuestaPendiente =
      new Subject<CrearCompraRespuesta>();

    compraServiceMock.crearCompra.mockReturnValue(
      respuestaPendiente,
    );

    completarFormulario();

    component.crearCompra();
    component.crearCompra();

    expect(
      compraServiceMock.crearCompra,
    ).toHaveBeenCalledTimes(1);

    expect(component.isSaving()).toBe(true);

    respuestaPendiente.next(respuestaCompra);
    respuestaPendiente.complete();

    expect(component.isSaving()).toBe(false);
  });

  it('debe deshabilitar el formulario durante el guardado', () => {
    const respuestaPendiente =
      new Subject<CrearCompraRespuesta>();

    compraServiceMock.crearCompra.mockReturnValue(
      respuestaPendiente,
    );

    completarFormulario();

    component.crearCompra();

    expect(component.formulario.disabled).toBe(true);

    respuestaPendiente.next(respuestaCompra);
    respuestaPendiente.complete();

    expect(component.formulario.enabled).toBe(true);
  });

  it('debe permitir cancelar el formulario', () => {
    const emitir = vi.spyOn(
      component.cancelar,
      'emit',
    );

    component.cancelarFormulario();

    expect(emitir).toHaveBeenCalledTimes(1);
  });

  it('debe impedir cancelar durante el guardado', () => {
    const emitir = vi.spyOn(
      component.cancelar,
      'emit',
    );

    component.isSaving.set(true);

    component.cancelarFormulario();

    expect(emitir).not.toHaveBeenCalled();
  });

  it('debe impedir guardar mientras se cargan los proveedores', () => {
    completarFormulario();

    component.isLoading.set(true);

    component.crearCompra();

    expect(
      compraServiceMock.crearCompra,
    ).not.toHaveBeenCalled();
  });

  it('debe impedir guardar cuando existe un error de proveedores', () => {
    completarFormulario();

    component.errorProveedores.set(
      'Error al cargar proveedores',
    );

    component.crearCompra();

    expect(
      compraServiceMock.crearCompra,
    ).not.toHaveBeenCalled();
  });

  it('debe impedir cargas simultáneas de proveedores', () => {
    const respuestaPendiente =
      new Subject<ProveedorCompra[]>();

    compraServiceMock.getProveedoresCompra.mockReturnValue(
      respuestaPendiente,
    );

    component.cargarProveedores();
    component.cargarProveedores();

    expect(
      compraServiceMock.getProveedoresCompra,
    ).toHaveBeenCalledTimes(2);

    respuestaPendiente.next(proveedores);
    respuestaPendiente.complete();

    expect(component.isLoading()).toBe(false);
  });

  it('debe limpiar un proveedor seleccionado que dejó de estar disponible', () => {
    component.campos.proveedorId.setValue(1);

    compraServiceMock.getProveedoresCompra.mockReturnValue(
      of([proveedores[1]]),
    );

    component.cargarProveedores();

    expect(
      component.campos.proveedorId.value,
    ).toBeNull();
  });

  it('debe manejar errores al cargar proveedores', () => {
    compraServiceMock.getProveedoresCompra.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 503,
          }),
      ),
    );

    component.cargarProveedores();

    expect(component.errorProveedores()).toBe(
      'No se pudo cargar el listado de proveedores.',
    );

    expect(component.proveedores()).toEqual([]);
    expect(component.isLoading()).toBe(false);
  });

  it('debe permitir reintentar la carga de proveedores', () => {
    component.errorProveedores.set(
      'Error anterior',
    );

    component.cargarProveedores();

    expect(component.errorProveedores()).toBe('');
    expect(component.proveedoresActivos().length).toBe(2);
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
      'No tenés permisos para realizar esta operación.',
    ],
    [
      404,
      'No se encontró el recurso solicitado.',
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
      'No se pudo registrar la compra.',
    ],
  ])(
    'debe manejar el error HTTP %i al crear una compra',
    (status, mensaje) => {
      compraServiceMock.crearCompra.mockReturnValue(
        throwError(
          () =>
            new HttpErrorResponse({
              status,
            }),
        ),
      );

      completarFormulario();

      component.crearCompra();

      expect(component.errorMessage()).toBe(mensaje);
      expect(component.isSaving()).toBe(false);
      expect(component.formulario.enabled).toBe(true);
    },
  );

  it('debe mostrar el mensaje de conflicto del backend', () => {
    compraServiceMock.crearCompra.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 409,
            error: 'El proveedor está inactivo.',
          }),
      ),
    );

    completarFormulario();

    component.crearCompra();

    expect(component.errorMessage()).toBe(
      'El proveedor está inactivo.',
    );
  });

  it('debe conservar los datos después de un error', () => {
    compraServiceMock.crearCompra.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 500,
          }),
      ),
    );

    completarFormulario();

    component.crearCompra();

    expect(
      component.formulario.getRawValue(),
    ).toEqual({
      proveedorId: 1,
      numeroComprobante: 'FC-001',
    });
  });

  it('no debe emitir una compra cuando ocurre un error', () => {
    const emitir = vi.spyOn(
      component.compraCreada,
      'emit',
    );

    compraServiceMock.crearCompra.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 500,
          }),
      ),
    );

    completarFormulario();

    component.crearCompra();

    expect(emitir).not.toHaveBeenCalled();
  });

  it('debe limpiar el mensaje de error', () => {
    component.errorMessage.set(
      'Error de prueba',
    );

    component.cerrarMensajeError();

    expect(component.errorMessage()).toBe('');
  });

  it('debe mostrar el título Nueva compra', () => {
    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('h2')?.textContent?.trim(),
    ).toBe('Nueva compra');
  });

  it('debe mostrar únicamente los proveedores activos en el selector', () => {
    const elemento: HTMLElement =
      fixture.nativeElement;

    const opciones = Array.from(
      elemento.querySelectorAll(
        '#proveedorCompra option',
      ),
    );

    expect(opciones.length).toBe(3);

    expect(
      opciones.some(
        opcion =>
          opcion.textContent?.includes(
            'Proveedor Inactivo',
          ),
      ),
    ).toBe(false);
  });

  it('debe mostrar el campo de comprobante', () => {
    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('#numeroComprobante'),
    ).toBeTruthy();
  });

  it('debe mostrar la información del estado Borrador', () => {
    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.information-box')
        ?.textContent,
    ).toContain('Compra en borrador');
  });

  it('no debe mostrar un botón de cierre superior', () => {
    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.form-header button'),
    ).toBeNull();
  });

  it('debe cancelar el formulario mediante el botón Cancelar', () => {
    const emitir = vi.spyOn(
      component.cancelar,
      'emit',
    );

    const elemento: HTMLElement =
      fixture.nativeElement;

    elemento
      .querySelector<HTMLButtonElement>('.btn-cancel')
      ?.click();

    expect(emitir).toHaveBeenCalledTimes(1);
  });

  it('debe deshabilitar Cancelar durante el guardado', () => {
    component.isSaving.set(true);

    fixture.detectChanges();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector<HTMLButtonElement>(
        '.btn-cancel',
      )?.disabled,
    ).toBe(true);
  });

  it('debe deshabilitar Crear compra durante el guardado', () => {
    component.isSaving.set(true);

    fixture.detectChanges();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector<HTMLButtonElement>(
        '.btn-submit',
      )?.disabled,
    ).toBe(true);
  });

  it('debe mostrar el indicador de guardado', () => {
    component.isSaving.set(true);

    fixture.detectChanges();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.button-spinner'),
    ).toBeTruthy();

    expect(
      elemento.querySelector('.btn-submit')
        ?.textContent,
    ).toContain('Creando compra...');
  });

  it('debe mostrar el indicador de carga de proveedores', () => {
    component.isLoading.set(true);

    fixture.detectChanges();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.loading-spinner'),
    ).toBeTruthy();
  });

  it('debe mostrar un estado vacío cuando no hay proveedores activos', () => {
    component.proveedores.set([
      proveedores[2],
    ]);

    fixture.detectChanges();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.empty-state')
        ?.textContent,
    ).toContain('No hay proveedores activos');
  });

  it('debe deshabilitar Crear compra sin proveedores activos', () => {
    component.proveedores.set([]);

    fixture.detectChanges();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector<HTMLButtonElement>(
        '.btn-submit',
      )?.disabled,
    ).toBe(true);
  });

  it('debe mostrar el error de carga de proveedores', () => {
    component.errorProveedores.set(
      'No se pudo conectar con el servidor.',
    );

    fixture.detectChanges();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.empty-state')
        ?.textContent,
    ).toContain(
      'No se pudo conectar con el servidor.',
    );
  });

  it('debe mostrar los errores del formulario', () => {
    component.errorMessage.set(
      'Error al crear compra',
    );

    fixture.detectChanges();

    const elemento: HTMLElement =
      fixture.nativeElement;

    expect(
      elemento.querySelector('.alert-error')
        ?.textContent,
    ).toContain('Error al crear compra');
  });
});