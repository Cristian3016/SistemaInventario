import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { environment } from '../../../environments/environment';
import { VentaService } from './venta.service';

import {
  VentaListado,
  VentaDetalle,
  CrearVentaDto,
  CrearVentaResponse,
  AgregarDetalleVentaResponse,
  ActualizarDetalleVentaResponse,
  EliminarDetalleVentaResponse,
  ConfirmarVentaResponse,
  AnularVentaResponse,
  ClienteVenta,
  ProductoVenta,
} from '../../models/venta.model';

describe('VentaService', () => {
  let service: VentaService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiUrl}/ventas`;

  const venta: VentaListado = {
    id: 1,
    clienteId: 2,
    cliente: 'Cliente de prueba',
    fechaVenta: '2026-12-09T15:00:00Z',
    numeroComprobante: 'V-0001',
    estado: 'Borrador',
    total: 20000,
    cantidadProductos: 1,
  };

  const ventaDetalle: VentaDetalle = {
    id: 1,
    clienteId: 2,
    cliente: 'Cliente de prueba',
    fechaVenta: '2026-12-09T15:00:00Z',
    numeroComprobante: 'V-0001',
    estado: 'Borrador',
    total: 20000,
    detalles: [
      {
        id: 1,
        productoId: 10,
        producto: 'Martillo',
        cantidad: 2,
        precioUnitario: 10000,
        subtotal: 20000,
      },
    ],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        VentaService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(VentaService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('debe crear el servicio', () => {
    expect(service).toBeTruthy();
  });

  it('debe obtener todas las ventas', () => {
    service.getVentas().subscribe((response) => {
      expect(response).toEqual([venta]);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('GET');
    expect(req.request.params.keys()).toEqual([]);

    req.flush([venta]);
  });

  it('debe obtener una lista vacía de ventas', () => {
    service.getVentas().subscribe((response) => {
      expect(response).toEqual([]);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('GET');

    req.flush([]);
  });

  it('debe filtrar ventas por cliente', () => {
    service.getVentas({ clienteId: 2 }).subscribe();

    const req = httpMock.expectOne(
      (request) => request.url === apiUrl,
    );

    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('clienteId')).toBe('2');
    expect(req.request.params.has('estado')).toBe(false);

    req.flush([venta]);
  });

  it('debe filtrar ventas por estado', () => {
    service.getVentas({
      estado: 'Borrador',
    }).subscribe();

    const req = httpMock.expectOne(
      (request) => request.url === apiUrl,
    );

    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('estado')).toBe('Borrador');
    expect(req.request.params.has('clienteId')).toBe(false);

    req.flush([venta]);
  });

  it('debe combinar los filtros de cliente y estado', () => {
    service.getVentas({
      clienteId: 2,
      estado: 'Borrador',
    }).subscribe();

    const req = httpMock.expectOne(
      (request) => request.url === apiUrl,
    );

    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('clienteId')).toBe('2');
    expect(req.request.params.get('estado')).toBe('Borrador');

    req.flush([venta]);
  });

  it('debe obtener una venta por ID', () => {
    service.getVentaPorId(1).subscribe((response) => {
      expect(response).toEqual(ventaDetalle);
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('GET');

    req.flush(ventaDetalle);
  });

  it('debe crear una venta con cliente', () => {
    const datos: CrearVentaDto = {
      clienteId: 2,
      numeroComprobante: 'V-0001',
    };

    const respuesta: CrearVentaResponse = {
      mensaje: 'Venta registrada correctamente.',
      id: 1,
      clienteId: 2,
      cliente: 'Cliente de prueba',
      fechaVenta: '2026-12-09T15:00:00Z',
      numeroComprobante: 'V-0001',
      estado: 'Borrador',
      total: 0,
    };

    service.crearVenta(datos).subscribe((response) => {
      expect(response).toEqual(respuesta);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(datos);

    req.flush(respuesta, {
      status: 201,
      statusText: 'Created',
    });
  });

  it('debe crear una venta a consumidor final', () => {
    const datos: CrearVentaDto = {
      clienteId: null,
      numeroComprobante: null,
    };

    const respuesta: CrearVentaResponse = {
      mensaje: 'Venta registrada correctamente.',
      id: 2,
      clienteId: null,
      cliente: 'Consumidor final',
      fechaVenta: '2026-12-09T15:00:00Z',
      numeroComprobante: null,
      estado: 'Borrador',
      total: 0,
    };

    service.crearVenta(datos).subscribe((response) => {
      expect(response).toEqual(respuesta);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(datos);

    req.flush(respuesta, {
      status: 201,
      statusText: 'Created',
    });
  });

  it('debe agregar un detalle a una venta', () => {
    const datos = {
      productoId: 10,
      cantidad: 2,
      precioUnitario: 10000,
    };

    const respuesta: AgregarDetalleVentaResponse = {
      mensaje: 'Producto agregado correctamente a la venta.',
      id: 1,
      ventaId: 1,
      productoId: 10,
      nombre: 'Martillo',
      cantidad: 2,
      precioUnitario: 10000,
      subtotal: 20000,
      totalVenta: 20000,
    };

    service.agregarDetalle(1, datos).subscribe((response) => {
      expect(response).toEqual(respuesta);
    });

    const req = httpMock.expectOne(`${apiUrl}/1/detalles`);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(datos);

    req.flush(respuesta, {
      status: 201,
      statusText: 'Created',
    });
  });

  it('debe actualizar un detalle de venta', () => {
    const datos = {
      cantidad: 3,
      precioUnitario: 10000,
    };

    const respuesta: ActualizarDetalleVentaResponse = {
      mensaje: 'Detalle de venta actualizado correctamente.',
      id: 1,
      ventaId: 1,
      productoId: 10,
      cantidad: 3,
      precioUnitario: 10000,
      subtotal: 30000,
      totalVenta: 30000,
    };

    service.actualizarDetalle(1, 1, datos).subscribe((response) => {
      expect(response).toEqual(respuesta);
    });

    const req = httpMock.expectOne(
      `${apiUrl}/1/detalles/1`,
    );

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(datos);

    req.flush(respuesta);
  });

  it('debe eliminar un detalle de venta', () => {
    const respuesta: EliminarDetalleVentaResponse = {
      mensaje: 'Producto eliminado correctamente de la venta.',
      ventaId: 1,
      detalleId: 1,
      totalVenta: 0,
    };

    service.eliminarDetalle(1, 1).subscribe((response) => {
      expect(response).toEqual(respuesta);
    });

    const req = httpMock.expectOne(
      `${apiUrl}/1/detalles/1`,
    );

    expect(req.request.method).toBe('DELETE');

    req.flush(respuesta);
  });

  it('debe confirmar una venta', () => {
    const respuesta: ConfirmarVentaResponse = {
      mensaje: 'Venta confirmada correctamente.',
      ventaId: 1,
      estado: 'Confirmada',
      movimientosRegistrados: 1,
    };

    service.confirmarVenta(1).subscribe((response) => {
      expect(response).toEqual(respuesta);
    });

    const req = httpMock.expectOne(
      `${apiUrl}/1/confirmar`,
    );

    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toBeNull();

    req.flush(respuesta);
  });

  it('debe anular una venta', () => {
    const respuesta: AnularVentaResponse = {
      mensaje: 'Venta anulada correctamente.',
      ventaId: 1,
      estado: 'Anulada',
    };

    service.anularVenta(1).subscribe((response) => {
      expect(response).toEqual(respuesta);
    });

    const req = httpMock.expectOne(
      `${apiUrl}/1/anular`,
    );

    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toBeNull();

    req.flush(respuesta);
  });

  it('debe manejar un error 404 al consultar una venta', () => {
    service.getVentaPorId(999).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 404.');
      },
      error: (error) => {
        expect(error.status).toBe(404);
        expect(error.error).toBe('Venta no encontrada.');
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/999`);

    req.flush('Venta no encontrada.', {
      status: 404,
      statusText: 'Not Found',
    });
  });

  it('debe manejar un error 409 por stock insuficiente', () => {
    service.confirmarVenta(1).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 409.');
      },
      error: (error) => {
        expect(error.status).toBe(409);
        expect(error.error).toBe(
          'Stock insuficiente o producto no disponible: Martillo.',
        );
      },
    });

    const req = httpMock.expectOne(
      `${apiUrl}/1/confirmar`,
    );

    req.flush(
      'Stock insuficiente o producto no disponible: Martillo.',
      {
        status: 409,
        statusText: 'Conflict',
      },
    );
  });

  it('debe manejar un error 400 por cantidad inválida', () => {
    service.agregarDetalle(1, {
      productoId: 10,
      cantidad: 0,
      precioUnitario: 10000,
    }).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 400.');
      },
      error: (error) => {
        expect(error.status).toBe(400);
        expect(error.error).toBe(
          'La cantidad debe ser mayor que cero.',
        );
      },
    });

    const req = httpMock.expectOne(
      `${apiUrl}/1/detalles`,
    );

    req.flush('La cantidad debe ser mayor que cero.', {
      status: 400,
      statusText: 'Bad Request',
    });
  });

  it('debe manejar un error 403 por falta de permisos', () => {
    service.getVentas().subscribe({
      next: () => {
        throw new Error('Se esperaba un error 403.');
      },
      error: (error) => {
        expect(error.status).toBe(403);
      },
    });

    const req = httpMock.expectOne(apiUrl);

    req.flush(null, {
      status: 403,
      statusText: 'Forbidden',
    });
  });

  it('debe manejar un error 500 del servidor', () => {
    service.getVentas().subscribe({
      next: () => {
        throw new Error('Se esperaba un error 500.');
      },
      error: (error) => {
        expect(error.status).toBe(500);
      },
    });

    const req = httpMock.expectOne(apiUrl);

        req.flush(null, {
      status: 500,
      statusText: 'Internal Server Error',
    });
  });

  describe('Endpoints auxiliares de ventas', () => {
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
    ];

    const productosMock: ProductoVenta[] = [
      {
        id: 32,
        nombre: 'Amoladora angular Makita',
        codigoSku: 'HER-AMO-001',
        precio: 97000.50,
        stock: 12,
        unidadMedida: 'Unidad',
        permiteFracciones: false,
      },
      {
        id: 7,
        nombre: 'Cable unipolar 2,5 mm',
        codigoSku: 'ELE-CAB-F55',
        precio: 850.50,
        stock: 12.625,
        unidadMedida: 'Metro',
        permiteFracciones: true,
      },
      {
        id: 16,
        nombre: 'Cinta aisladora',
        codigoSku: 'ELE-CIN-001',
        precio: 2500,
        stock: 0,
        unidadMedida: null,
        permiteFracciones: false,
      },
    ];

    it('debe obtener los clientes disponibles para ventas', () => {
      service.getClientesVenta().subscribe(respuesta => {
        expect(respuesta).toEqual(clientesMock);
      });

      const req = httpMock.expectOne(
        `${apiUrl}/clientes`,
      );

      expect(req.request.method).toBe('GET');
      expect(req.request.params.keys()).toEqual([]);

      req.flush(clientesMock);
    });

    it('debe obtener una lista vacía de clientes', () => {
      service.getClientesVenta().subscribe(respuesta => {
        expect(respuesta).toEqual([]);
      });

      const req = httpMock.expectOne(
        `${apiUrl}/clientes`,
      );

      expect(req.request.method).toBe('GET');

      req.flush([]);
    });

    it('debe admitir clientes sin número de documento', () => {
      const clientes: ClienteVenta[] = [
        {
          id: 3,
          nombreRazonSocial: 'Cliente ocasional',
          numeroDocumento: null,
        },
      ];

      service.getClientesVenta().subscribe(respuesta => {
        expect(respuesta).toEqual(clientes);
        expect(respuesta[0].numeroDocumento).toBeNull();
      });

      const req = httpMock.expectOne(
        `${apiUrl}/clientes`,
      );

      req.flush(clientes);
    });

    it('debe obtener los productos disponibles para ventas', () => {
      service.getProductosVenta().subscribe(respuesta => {
        expect(respuesta).toEqual(productosMock);
      });

      const req = httpMock.expectOne(
        `${apiUrl}/productos`,
      );

      expect(req.request.method).toBe('GET');
      expect(req.request.params.keys()).toEqual([]);

      req.flush(productosMock);
    });

    it('debe obtener una lista vacía de productos', () => {
      service.getProductosVenta().subscribe(respuesta => {
        expect(respuesta).toEqual([]);
      });

      const req = httpMock.expectOne(
        `${apiUrl}/productos`,
      );

      expect(req.request.method).toBe('GET');

      req.flush([]);
    });

    it('debe conservar el código SKU del producto', () => {
      service.getProductosVenta().subscribe(respuesta => {
        expect(respuesta[0].codigoSku).toBe(
          'HER-AMO-001',
        );
      });

      const req = httpMock.expectOne(
        `${apiUrl}/productos`,
      );

      req.flush(productosMock);
    });

    it('debe conservar el precio con decimales', () => {
      service.getProductosVenta().subscribe(respuesta => {
        expect(respuesta[0].precio).toBe(97000.50);
      });

      const req = httpMock.expectOne(
        `${apiUrl}/productos`,
      );

      req.flush(productosMock);
    });

    it('debe conservar el stock fraccionado', () => {
      service.getProductosVenta().subscribe(respuesta => {
        expect(respuesta[1].stock).toBe(12.625);
        expect(respuesta[1].permiteFracciones).toBe(true);
        expect(respuesta[1].unidadMedida).toBe('Metro');
      });

      const req = httpMock.expectOne(
        `${apiUrl}/productos`,
      );

      req.flush(productosMock);
    });

    it('debe admitir productos que no permiten fracciones', () => {
      service.getProductosVenta().subscribe(respuesta => {
        expect(respuesta[0].permiteFracciones).toBe(false);
        expect(respuesta[0].unidadMedida).toBe('Unidad');
      });

      const req = httpMock.expectOne(
        `${apiUrl}/productos`,
      );

      req.flush(productosMock);
    });

    it('debe incluir productos sin stock', () => {
      service.getProductosVenta().subscribe(respuesta => {
        expect(respuesta[2].stock).toBe(0);
      });

      const req = httpMock.expectOne(
        `${apiUrl}/productos`,
      );

      req.flush(productosMock);
    });

    it('debe admitir productos sin unidad de medida', () => {
      service.getProductosVenta().subscribe(respuesta => {
        expect(respuesta[2].unidadMedida).toBeNull();
        expect(respuesta[2].permiteFracciones).toBe(false);
      });

      const req = httpMock.expectOne(
        `${apiUrl}/productos`,
      );

      req.flush(productosMock);
    });

    it.each([
      [401, 'Unauthorized'],
      [403, 'Forbidden'],
      [429, 'Too Many Requests'],
      [500, 'Internal Server Error'],
    ] as const)(
      'debe manejar el error %s al consultar clientes',
      (status, statusText) => {
        service.getClientesVenta().subscribe({
          next: () => {
            throw new Error(`Se esperaba un error ${status}.`);
          },
          error: error => {
            expect(error.status).toBe(status);
          },
        });

        const req = httpMock.expectOne(
          `${apiUrl}/clientes`,
        );

        req.flush(null, {
          status,
          statusText,
        });
      },
    );

    it.each([
      [401, 'Unauthorized'],
      [403, 'Forbidden'],
      [429, 'Too Many Requests'],
      [500, 'Internal Server Error'],
    ] as const)(
      'debe manejar el error %s al consultar productos',
      (status, statusText) => {
        service.getProductosVenta().subscribe({
          next: () => {
            throw new Error(`Se esperaba un error ${status}.`);
          },
          error: error => {
            expect(error.status).toBe(status);
          },
        });

        const req = httpMock.expectOne(
          `${apiUrl}/productos`,
        );

        req.flush(null, {
          status,
          statusText,
        });
      },
    );

    it('debe manejar un error de conexión al consultar clientes', () => {
      service.getClientesVenta().subscribe({
        next: () => {
          throw new Error('Se esperaba un error de conexión.');
        },
        error: error => {
          expect(error.status).toBe(0);
        },
      });

      const req = httpMock.expectOne(
        `${apiUrl}/clientes`,
      );

      req.error(new ProgressEvent('error'));
    });

    it('debe manejar un error de conexión al consultar productos', () => {
      service.getProductosVenta().subscribe({
        next: () => {
          throw new Error('Se esperaba un error de conexión.');
        },
        error: error => {
          expect(error.status).toBe(0);
        },
      });

      const req = httpMock.expectOne(
        `${apiUrl}/productos`,
      );

      req.error(new ProgressEvent('error'));
    });
  });
});