import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { CompraService } from './compra.service';
import { environment } from '../../../environments/environment';

import {
  Compra,
  CompraDetalle,
  CrearCompraDto,
  AgregarDetalleCompraDto,
  ActualizarDetalleCompraDto,
  CrearCompraRespuesta,
  AgregarDetalleCompraRespuesta,
  ActualizarDetalleCompraRespuesta,
  EliminarDetalleCompraRespuesta,
  ConfirmarCompraRespuesta,
  AnularCompraRespuesta,
  ProveedorCompra,
  ProductoCompra,
} from '../../models/compra.model';

describe('CompraService', () => {
  let service: CompraService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiUrl}/compras`;

  const compra: Compra = {
    id: 1,
    proveedorId: 2,
    proveedor: 'Distribuidora Ferretera',
    fechaCompra: '2026-12-07T15:30:00Z',
    numeroComprobante: 'FC-0001',
    estado: 'Borrador',
    total: 25000,
    cantidadProductos: 1,
  };

  const compraDetalle: CompraDetalle = {
    id: 1,
    proveedorId: 2,
    proveedor: 'Distribuidora Ferretera',
    fechaCompra: '2026-12-07T15:30:00Z',
    numeroComprobante: 'FC-0001',
    estado: 'Borrador',
    total: 25000,
    detalles: [
      {
        id: 10,
        productoId: 32,
        producto: 'Amoladora angular Makita',
        cantidad: 2,
        precioUnitario: 12500,
        subtotal: 25000,
      },
    ],
  };

  const proveedores: ProveedorCompra[] = [
    {
      id: 1,
      razonSocial: 'Distribuidora de Herramientas Demo SRL',
      cuit: null,
      activo: true,
    },
    {
      id: 3,
      razonSocial: 'Distribuidora de Materiales de Prueba SRL',
      cuit: '20123456786',
      activo: true,
    },
    {
      id: 4,
      razonSocial: 'Distribuidora Industrial de Prueba S.A.',
      cuit: '30712345671',
      activo: true,
    },
  ];

  const productos: ProductoCompra[] = [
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
      codigoSku: 'ELE-CAB-001',
      stock: 10.25,
      activo: true,
      unidadMedida: 'Metro',
      abreviatura: 'm',
      permiteFracciones: true,
    },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        CompraService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(CompraService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('debe crear el servicio', () => {
    expect(service).toBeTruthy();
  });

  it('debe obtener todas las compras', () => {
    service.getCompras().subscribe((compras) => {
      expect(compras).toEqual([compra]);
    });

    const request = httpMock.expectOne(apiUrl);

    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys()).toEqual([]);

    request.flush([compra]);
  });

  it('debe devolver un listado vacío de compras', () => {
    service.getCompras().subscribe((compras) => {
      expect(compras).toEqual([]);
    });

    const request = httpMock.expectOne(apiUrl);

    expect(request.request.method).toBe('GET');

    request.flush([]);
  });

  it('debe filtrar compras por proveedor', () => {
    service
      .getCompras({ proveedorId: 2 })
      .subscribe((compras) => {
        expect(compras).toEqual([compra]);
      });

    const request = httpMock.expectOne(
      (req) => req.url === apiUrl,
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('proveedorId')).toBe('2');
    expect(request.request.params.has('estado')).toBe(false);

    request.flush([compra]);
  });

  it('debe filtrar compras por estado Borrador', () => {
    service
      .getCompras({ estado: 'Borrador' })
      .subscribe((compras) => {
        expect(compras).toEqual([compra]);
      });

    const request = httpMock.expectOne(
      (req) => req.url === apiUrl,
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('estado')).toBe('Borrador');
    expect(request.request.params.has('proveedorId')).toBe(false);

    request.flush([compra]);
  });

  it('debe filtrar compras por estado Confirmada', () => {
    const compraConfirmada: Compra = {
      ...compra,
      estado: 'Confirmada',
    };

    service
      .getCompras({ estado: 'Confirmada' })
      .subscribe((compras) => {
        expect(compras).toEqual([compraConfirmada]);
      });

    const request = httpMock.expectOne(
      (req) => req.url === apiUrl,
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('estado')).toBe('Confirmada');

    request.flush([compraConfirmada]);
  });

  it('debe filtrar compras por estado Anulada', () => {
    const compraAnulada: Compra = {
      ...compra,
      estado: 'Anulada',
    };

    service
      .getCompras({ estado: 'Anulada' })
      .subscribe((compras) => {
        expect(compras).toEqual([compraAnulada]);
      });

    const request = httpMock.expectOne(
      (req) => req.url === apiUrl,
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('estado')).toBe('Anulada');

    request.flush([compraAnulada]);
  });

  it('debe combinar los filtros de proveedor y estado', () => {
    service
      .getCompras({
        proveedorId: 2,
        estado: 'Borrador',
      })
      .subscribe((compras) => {
        expect(compras).toEqual([compra]);
      });

    const request = httpMock.expectOne(
      (req) => req.url === apiUrl,
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('proveedorId')).toBe('2');
    expect(request.request.params.get('estado')).toBe('Borrador');

    request.flush([compra]);
  });

  it('debe obtener una compra por ID', () => {
    service.getCompraPorId(1).subscribe((respuesta) => {
      expect(respuesta).toEqual(compraDetalle);
    });

    const request = httpMock.expectOne(`${apiUrl}/1`);

    expect(request.request.method).toBe('GET');

    request.flush(compraDetalle);
  });

  it('debe obtener una compra sin productos', () => {
    const compraVacia: CompraDetalle = {
      ...compraDetalle,
      total: 0,
      detalles: [],
    };

    service.getCompraPorId(1).subscribe((respuesta) => {
      expect(respuesta.detalles).toEqual([]);
      expect(respuesta.total).toBe(0);
    });

    const request = httpMock.expectOne(`${apiUrl}/1`);

    expect(request.request.method).toBe('GET');

    request.flush(compraVacia);
  });

  it('debe crear una compra en estado Borrador', () => {
    const datos: CrearCompraDto = {
      proveedorId: 2,
      numeroComprobante: 'FC-0001',
    };

    const respuesta: CrearCompraRespuesta = {
      mensaje: 'Compra registrada correctamente.',
      id: 1,
      proveedorId: 2,
      razonSocial: 'Distribuidora Ferretera',
      fechaCompra: '2026-12-07T15:30:00Z',
      numeroComprobante: 'FC-0001',
      estado: 'Borrador',
      total: 0,
    };

    service.crearCompra(datos).subscribe((resultado) => {
      expect(resultado).toEqual(respuesta);
    });

    const request = httpMock.expectOne(apiUrl);

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(datos);

    request.flush(respuesta, {
      status: 201,
      statusText: 'Created',
    });
  });

  it('debe crear una compra sin número de comprobante', () => {
    const datos: CrearCompraDto = {
      proveedorId: 2,
      numeroComprobante: null,
    };

    const respuesta: CrearCompraRespuesta = {
      mensaje: 'Compra registrada correctamente.',
      id: 2,
      proveedorId: 2,
      razonSocial: 'Distribuidora Ferretera',
      fechaCompra: '2026-12-07T15:30:00Z',
      numeroComprobante: null,
      estado: 'Borrador',
      total: 0,
    };

    service.crearCompra(datos).subscribe((resultado) => {
      expect(resultado).toEqual(respuesta);
    });

    const request = httpMock.expectOne(apiUrl);

    expect(request.request.method).toBe('POST');
    expect(request.request.body.numeroComprobante).toBeNull();

    request.flush(respuesta, {
      status: 201,
      statusText: 'Created',
    });
  });

  it('debe agregar un producto a una compra', () => {
    const datos: AgregarDetalleCompraDto = {
      productoId: 32,
      cantidad: 2,
      precioUnitario: 12500,
    };

    const respuesta: AgregarDetalleCompraRespuesta = {
      mensaje: 'Producto agregado correctamente a la compra.',
      id: 10,
      compraId: 1,
      productoId: 32,
      nombre: 'Amoladora angular Makita',
      cantidad: 2,
      precioUnitario: 12500,
      subtotal: 25000,
      totalCompra: 25000,
    };

    service
      .agregarDetalle(1, datos)
      .subscribe((resultado) => {
        expect(resultado).toEqual(respuesta);
      });

    const request = httpMock.expectOne(
      `${apiUrl}/1/detalles`,
    );

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(datos);

    request.flush(respuesta, {
      status: 201,
      statusText: 'Created',
    });
  });

  it('debe enviar correctamente cantidades fraccionadas', () => {
    const datos: AgregarDetalleCompraDto = {
      productoId: 7,
      cantidad: 2.375,
      precioUnitario: 1200.5,
    };

    const respuesta: AgregarDetalleCompraRespuesta = {
      mensaje: 'Producto agregado correctamente a la compra.',
      id: 11,
      compraId: 1,
      productoId: 7,
      nombre: 'Cable unipolar 2,5 mm',
      cantidad: 2.375,
      precioUnitario: 1200.5,
      subtotal: 2851.19,
      totalCompra: 2851.19,
    };

    service
      .agregarDetalle(1, datos)
      .subscribe((resultado) => {
        expect(resultado).toEqual(respuesta);
      });

    const request = httpMock.expectOne(
      `${apiUrl}/1/detalles`,
    );

    expect(request.request.method).toBe('POST');
    expect(request.request.body.cantidad).toBe(2.375);
    expect(request.request.body.precioUnitario).toBe(1200.5);

    request.flush(respuesta, {
      status: 201,
      statusText: 'Created',
    });
  });

  it('debe actualizar el detalle de una compra', () => {
    const datos: ActualizarDetalleCompraDto = {
      cantidad: 3,
      precioUnitario: 13000,
    };

    const respuesta: ActualizarDetalleCompraRespuesta = {
      mensaje: 'Detalle de compra actualizado correctamente.',
      id: 10,
      compraId: 1,
      productoId: 32,
      cantidad: 3,
      precioUnitario: 13000,
      subtotal: 39000,
      totalCompra: 39000,
    };

    service
      .actualizarDetalle(1, 10, datos)
      .subscribe((resultado) => {
        expect(resultado).toEqual(respuesta);
      });

    const request = httpMock.expectOne(
      `${apiUrl}/1/detalles/10`,
    );

    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(datos);

    request.flush(respuesta);
  });

  it('debe eliminar un detalle de una compra', () => {
    const respuesta: EliminarDetalleCompraRespuesta = {
      mensaje: 'Producto eliminado correctamente de la compra.',
      compraId: 1,
      detalleId: 10,
      totalCompra: 0,
    };

    service
      .eliminarDetalle(1, 10)
      .subscribe((resultado) => {
        expect(resultado).toEqual(respuesta);
      });

    const request = httpMock.expectOne(
      `${apiUrl}/1/detalles/10`,
    );

    expect(request.request.method).toBe('DELETE');
    expect(request.request.body).toBeNull();

    request.flush(respuesta);
  });

  it('debe confirmar una compra', () => {
    const respuesta: ConfirmarCompraRespuesta = {
      mensaje: 'Compra confirmada correctamente.',
      compraId: 1,
      estado: 'Confirmada',
      movimientosRegistrados: 1,
    };

    service.confirmarCompra(1).subscribe((resultado) => {
      expect(resultado).toEqual(respuesta);
    });

    const request = httpMock.expectOne(
      `${apiUrl}/1/confirmar`,
    );

    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toBeNull();

    request.flush(respuesta);
  });

  it('debe anular una compra', () => {
    const respuesta: AnularCompraRespuesta = {
      mensaje: 'Compra anulada correctamente.',
      compraId: 1,
      estado: 'Anulada',
    };

    service.anularCompra(1).subscribe((resultado) => {
      expect(resultado).toEqual(respuesta);
    });

    const request = httpMock.expectOne(
      `${apiUrl}/1/anular`,
    );

    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toBeNull();

    request.flush(respuesta);
  });

  it('debe propagar el error 400 al consultar compras', () => {
    service.getCompras({ proveedorId: 0 }).subscribe({
      next: () => {
        throw new Error('Se esperaba un error HTTP');
      },
      error: (error) => {
        expect(error.status).toBe(400);
        expect(error.error).toBe(
          'El ID del proveedor debe ser mayor que cero.',
        );
      },
    });

    const request = httpMock.expectOne(
      (req) => req.url === apiUrl,
    );

    request.flush(
      'El ID del proveedor debe ser mayor que cero.',
      {
        status: 400,
        statusText: 'Bad Request',
      },
    );
  });

  it('debe propagar el error 401 cuando la sesión expiró', () => {
    service.getCompras().subscribe({
      next: () => {
        throw new Error('Se esperaba un error HTTP');
      },
      error: (error) => {
        expect(error.status).toBe(401);
      },
    });

    const request = httpMock.expectOne(apiUrl);

    request.flush(null, {
      status: 401,
      statusText: 'Unauthorized',
    });
  });

  it('debe propagar el error 403 por falta de permisos', () => {
    service.getCompras().subscribe({
      next: () => {
        throw new Error('Se esperaba un error HTTP');
      },
      error: (error) => {
        expect(error.status).toBe(403);
      },
    });

    const request = httpMock.expectOne(apiUrl);

    request.flush(null, {
      status: 403,
      statusText: 'Forbidden',
    });
  });

  it('debe propagar el error 404 cuando la compra no existe', () => {
    service.getCompraPorId(999).subscribe({
      next: () => {
        throw new Error('Se esperaba un error HTTP');
      },
      error: (error) => {
        expect(error.status).toBe(404);
        expect(error.error).toBe('Compra no encontrada.');
      },
    });

    const request = httpMock.expectOne(`${apiUrl}/999`);

    request.flush('Compra no encontrada.', {
      status: 404,
      statusText: 'Not Found',
    });
  });

  it('debe propagar el error 409 al crear una compra con proveedor inactivo', () => {
    service
      .crearCompra({
        proveedorId: 2,
        numeroComprobante: null,
      })
      .subscribe({
        next: () => {
          throw new Error('Se esperaba un error HTTP');
        },
        error: (error) => {
          expect(error.status).toBe(409);
          expect(error.error).toBe(
            'No se pueden registrar compras a un proveedor inactivo.',
          );
        },
      });

    const request = httpMock.expectOne(apiUrl);

    request.flush(
      'No se pueden registrar compras a un proveedor inactivo.',
      {
        status: 409,
        statusText: 'Conflict',
      },
    );
  });

  it('debe propagar el conflicto por producto duplicado', () => {
    service
      .agregarDetalle(1, {
        productoId: 32,
        cantidad: 2,
        precioUnitario: 12500,
      })
      .subscribe({
        next: () => {
          throw new Error('Se esperaba un error HTTP');
        },
        error: (error) => {
          expect(error.status).toBe(409);
          expect(error.error).toBe(
            'El producto ya está agregado a esta compra.',
          );
        },
      });

    const request = httpMock.expectOne(
      `${apiUrl}/1/detalles`,
    );

    request.flush(
      'El producto ya está agregado a esta compra.',
      {
        status: 409,
        statusText: 'Conflict',
      },
    );
  });

  it('debe propagar el conflicto por producto no vinculado al proveedor', () => {
    service
      .agregarDetalle(1, {
        productoId: 32,
        cantidad: 1,
        precioUnitario: 12500,
      })
      .subscribe({
        next: () => {
          throw new Error('Se esperaba un error HTTP');
        },
        error: (error) => {
          expect(error.status).toBe(409);
          expect(error.error).toBe(
            'El producto no está vinculado con el proveedor de esta compra.',
          );
        },
      });

    const request = httpMock.expectOne(
      `${apiUrl}/1/detalles`,
    );

    request.flush(
      'El producto no está vinculado con el proveedor de esta compra.',
      {
        status: 409,
        statusText: 'Conflict',
      },
    );
  });

  it('debe propagar el conflicto al confirmar una compra vacía', () => {
    service.confirmarCompra(1).subscribe({
      next: () => {
        throw new Error('Se esperaba un error HTTP');
      },
      error: (error) => {
        expect(error.status).toBe(409);
        expect(error.error).toBe(
          'No se puede confirmar una compra sin productos.',
        );
      },
    });

    const request = httpMock.expectOne(
      `${apiUrl}/1/confirmar`,
    );

    request.flush(
      'No se puede confirmar una compra sin productos.',
      {
        status: 409,
        statusText: 'Conflict',
      },
    );
  });

  it('debe propagar el conflicto al anular una compra confirmada', () => {
    service.anularCompra(1).subscribe({
      next: () => {
        throw new Error('Se esperaba un error HTTP');
      },
      error: (error) => {
        expect(error.status).toBe(409);
        expect(error.error).toBe(
          'No se puede anular una compra confirmada.',
        );
      },
    });

    const request = httpMock.expectOne(
      `${apiUrl}/1/anular`,
    );

    request.flush(
      'No se puede anular una compra confirmada.',
      {
        status: 409,
        statusText: 'Conflict',
      },
    );
  });

  it('debe propagar el error 429 por exceso de solicitudes', () => {
    service.getCompras().subscribe({
      next: () => {
        throw new Error('Se esperaba un error HTTP');
      },
      error: (error) => {
        expect(error.status).toBe(429);
      },
    });

    const request = httpMock.expectOne(apiUrl);

    request.flush(null, {
      status: 429,
      statusText: 'Too Many Requests',
    });
  });

  it('debe propagar el error interno del servidor', () => {
    service.getCompras().subscribe({
      next: () => {
        throw new Error('Se esperaba un error HTTP');
      },
      error: (error) => {
        expect(error.status).toBe(500);
      },
    });

    const request = httpMock.expectOne(apiUrl);

    request.flush(null, {
      status: 500,
      statusText: 'Internal Server Error',
    });
  });

  it('debe propagar los errores de conexión', () => {
    service.getCompras().subscribe({
      next: () => {
        throw new Error('Se esperaba un error HTTP');
      },
      error: (error) => {
        expect(error.status).toBe(0);
      },
    });

    const request = httpMock.expectOne(apiUrl);

    request.error(new ProgressEvent('error'));
  });

  it('debe obtener los proveedores activos para compras', () => {
    service.getProveedoresCompra().subscribe((resultado) => {
      expect(resultado).toEqual(proveedores);
    });

    const request = httpMock.expectOne(
      `${apiUrl}/proveedores`,
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys()).toEqual([]);
    expect(request.request.body).toBeNull();

    request.flush(proveedores);
  });

  it('debe devolver un listado vacío de proveedores', () => {
    service.getProveedoresCompra().subscribe((resultado) => {
      expect(resultado).toEqual([]);
    });

    const request = httpMock.expectOne(
      `${apiUrl}/proveedores`,
    );

    expect(request.request.method).toBe('GET');

    request.flush([]);
  });

  it.each([
    [401, 'Unauthorized'],
    [403, 'Forbidden'],
    [500, 'Internal Server Error'],
  ])(
    'debe propagar el error HTTP %i al obtener proveedores para compras',
    (status, statusText) => {
      const manejadorError = vi.fn();

      service.getProveedoresCompra().subscribe({
        next: () => {
          throw new Error('Se esperaba un error HTTP');
        },
        error: manejadorError,
      });

      const request = httpMock.expectOne(
        `${apiUrl}/proveedores`,
      );

      expect(request.request.method).toBe('GET');

      request.flush(null, {
        status,
        statusText,
      });

      expect(manejadorError).toHaveBeenCalledTimes(1);

      expect(manejadorError).toHaveBeenCalledWith(
        expect.objectContaining({ status }),
      );
    },
  );

  it('debe obtener los productos vinculados con el proveedor', () => {
    service.getProductosCompra(1).subscribe((resultado) => {
      expect(resultado).toEqual(productos);

      expect(resultado[0].permiteFracciones).toBe(false);
      expect(resultado[1].permiteFracciones).toBe(true);
      expect(resultado[1].stock).toBe(10.25);
    });

    const request = httpMock.expectOne(
      `${apiUrl}/proveedores/1/productos`,
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.params.keys()).toEqual([]);
    expect(request.request.body).toBeNull();

    request.flush(productos);
  });

  it('debe devolver un listado vacío cuando el proveedor no tiene productos', () => {
    service.getProductosCompra(3).subscribe((resultado) => {
      expect(resultado).toEqual([]);
    });

    const request = httpMock.expectOne(
      `${apiUrl}/proveedores/3/productos`,
    );

    expect(request.request.method).toBe('GET');

    request.flush([]);
  });

  it.each([
    [401, 'Unauthorized'],
    [403, 'Forbidden'],
    [500, 'Internal Server Error'],
  ])(
    'debe propagar el error HTTP %i al obtener productos del proveedor',
    (status, statusText) => {
      const manejadorError = vi.fn();

      service.getProductosCompra(1).subscribe({
        next: () => {
          throw new Error('Se esperaba un error HTTP');
        },
        error: manejadorError,
      });

      const request = httpMock.expectOne(
        `${apiUrl}/proveedores/1/productos`,
      );

      expect(request.request.method).toBe('GET');

      request.flush(null, {
        status,
        statusText,
      });

      expect(manejadorError).toHaveBeenCalledTimes(1);

      expect(manejadorError).toHaveBeenCalledWith(
        expect.objectContaining({ status }),
      );
    },
  );

  it('debe propagar el error 404 cuando el proveedor no existe', () => {
    const manejadorError = vi.fn();

    service.getProductosCompra(999).subscribe({
      next: () => {
        throw new Error('Se esperaba un error HTTP');
      },
      error: manejadorError,
    });

    const request = httpMock.expectOne(
      `${apiUrl}/proveedores/999/productos`,
    );

    expect(request.request.method).toBe('GET');

    request.flush('Proveedor no encontrado.', {
      status: 404,
      statusText: 'Not Found',
    });

    expect(manejadorError).toHaveBeenCalledTimes(1);

    expect(manejadorError).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 404,
        error: 'Proveedor no encontrado.',
      }),
    );
  });

  it('debe propagar el error 409 cuando el proveedor está inactivo', () => {
    const manejadorError = vi.fn();

    service.getProductosCompra(2).subscribe({
      next: () => {
        throw new Error('Se esperaba un error HTTP');
      },
      error: manejadorError,
    });

    const request = httpMock.expectOne(
      `${apiUrl}/proveedores/2/productos`,
    );

    expect(request.request.method).toBe('GET');

    request.flush('El proveedor está inactivo.', {
      status: 409,
      statusText: 'Conflict',
    });

    expect(manejadorError).toHaveBeenCalledTimes(1);

    expect(manejadorError).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 409,
        error: 'El proveedor está inactivo.',
      }),
    );
  });
});