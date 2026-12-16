import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { MovimientoStockService } from './movimiento-stock.service';
import { environment } from '../../../environments/environment';
import {
  MovimientoStock,
  MovimientoStockRespuesta,
  RegistrarMovimientoStockDto,
  TipoMovimiento,
  ProductoMovimientoStock,
} from '../../models/movimiento-stock.model';

describe('MovimientoStockService', () => {
  let service: MovimientoStockService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiUrl}/MovimientosStock`;
  const productosUrl = `${apiUrl}/productos`;

  const movimientos: MovimientoStock[] = [
    {
      id: 1,
      productoId: 32,
      nombreProducto: 'Amoladora angular Makita',
      tipo: TipoMovimiento.Entrada,
      cantidad: 10,
      observacion: 'Registro de stock inicial del producto.',
      fechaMovimiento: '2026-12-04T15:00:00Z',
    },
    {
      id: 2,
      productoId: 32,
      nombreProducto: 'Amoladora angular Makita',
      tipo: TipoMovimiento.Salida,
      cantidad: 2,
      observacion: 'Salida de stock.',
      fechaMovimiento: '2026-12-04T16:00:00Z',
    },
  ];

  const productos: ProductoMovimientoStock[] = [
    {
      id: 32,
      nombre: 'Amoladora angular Makita',
      stock: 10,
      activo: true,
      unidadMedida: 'Unidad',
      permiteFracciones: false,
    },
    {
      id: 7,
      nombre: 'Cable unipolar 2,5 mm',
      stock: 10.25,
      activo: true,
      unidadMedida: 'Metro',
      permiteFracciones: true,
    },
    {
      id: 16,
      nombre: 'Cinta aisladora',
      stock: 0,
      activo: true,
      unidadMedida: null,
      permiteFracciones: false,
    },
    {
      id: 21,
      nombre: 'Cable unipolar 4 mm',
      stock: 1,
      activo: true,
      unidadMedida: null,
      permiteFracciones: false,
    },
  ];

  const entrada: RegistrarMovimientoStockDto = {
    productoId: 32,
    tipo: TipoMovimiento.Entrada,
    cantidad: 10,
    observacion: 'Entrada de mercadería.',
  };

  const salida: RegistrarMovimientoStockDto = {
    productoId: 32,
    tipo: TipoMovimiento.Salida,
    cantidad: 2,
    observacion: 'Salida de mercadería.',
  };

  const respuestaEntrada: MovimientoStockRespuesta = {
    mensaje: 'Movimiento registrado correctamente.',
    movimientoId: 3,
    productoId: 32,
    tipo: TipoMovimiento.Entrada,
    cantidad: 10,
    stockActual: 18,
  };

  const respuestaSalida: MovimientoStockRespuesta = {
    mensaje: 'Movimiento registrado correctamente.',
    movimientoId: 4,
    productoId: 32,
    tipo: TipoMovimiento.Salida,
    cantidad: 2,
    stockActual: 6,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        MovimientoStockService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(MovimientoStockService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('debe crear el servicio', () => {
    expect(service).toBeTruthy();
  });

  it('debe obtener el listado de movimientos', () => {
    service.getMovimientos().subscribe((resultado) => {
      expect(resultado).toEqual(movimientos);
    });

    const request = httpMock.expectOne(apiUrl);

    expect(request.request.method).toBe('GET');

    request.flush(movimientos);
  });

  it('debe devolver un listado vacío cuando no existen movimientos', () => {
    service.getMovimientos().subscribe((resultado) => {
      expect(resultado).toEqual([]);
    });

    const request = httpMock.expectOne(apiUrl);

    expect(request.request.method).toBe('GET');

    request.flush([]);
  });

  it('debe registrar una entrada de stock', () => {
    service.registrarMovimiento(entrada).subscribe((resultado) => {
      expect(resultado).toEqual(respuestaEntrada);
    });

    const request = httpMock.expectOne(apiUrl);

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(entrada);

    request.flush(respuestaEntrada, {
      status: 201,
      statusText: 'Created',
    });
  });

  it('debe registrar una salida de stock', () => {
    service.registrarMovimiento(salida).subscribe((resultado) => {
      expect(resultado).toEqual(respuestaSalida);
    });

    const request = httpMock.expectOne(apiUrl);

    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(salida);

    request.flush(respuestaSalida, {
      status: 201,
      statusText: 'Created',
    });
  });

  it('debe enviar cantidades con tres decimales', () => {
    const datos: RegistrarMovimientoStockDto = {
      ...entrada,
      cantidad: 2.375,
    };

    service.registrarMovimiento(datos).subscribe((resultado) => {
      expect(resultado.cantidad).toBe(2.375);
    });

    const request = httpMock.expectOne(apiUrl);

    expect(request.request.body.cantidad).toBe(2.375);

    request.flush(
      {
        ...respuestaEntrada,
        cantidad: 2.375,
        stockActual: 10.375,
      },
      {
        status: 201,
        statusText: 'Created',
      },
    );
  });

  it('debe permitir enviar una observación vacía', () => {
    const datos: RegistrarMovimientoStockDto = {
      ...entrada,
      observacion: '',
    };

    service.registrarMovimiento(datos).subscribe();

    const request = httpMock.expectOne(apiUrl);

    expect(request.request.body.observacion).toBe('');

    request.flush(respuestaEntrada, {
      status: 201,
      statusText: 'Created',
    });
  });

  it('debe devolver el stock actualizado después de registrar un movimiento', () => {
    service.registrarMovimiento(entrada).subscribe((resultado) => {
      expect(resultado.stockActual).toBe(18);
      expect(resultado.movimientoId).toBe(3);
      expect(resultado.productoId).toBe(32);
    });

    const request = httpMock.expectOne(apiUrl);

    request.flush(respuestaEntrada, {
      status: 201,
      statusText: 'Created',
    });
  });

  it('debe propagar errores de conexión al obtener movimientos', () => {
    service.getMovimientos().subscribe({
      next: () => {
        throw new Error('Se esperaba un error de conexión.');
      },
      error: (error) => {
        expect(error.status).toBe(0);
      },
    });

    const request = httpMock.expectOne(apiUrl);

    request.error(new ProgressEvent('error'));
  });

  it('debe propagar el error 401 al obtener movimientos', () => {
    service.getMovimientos().subscribe({
      next: () => {
        throw new Error('Se esperaba un error 401.');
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

  it('debe propagar el error 403 al obtener movimientos', () => {
    service.getMovimientos().subscribe({
      next: () => {
        throw new Error('Se esperaba un error 403.');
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

  it('debe propagar el error 500 al obtener movimientos', () => {
    service.getMovimientos().subscribe({
      next: () => {
        throw new Error('Se esperaba un error 500.');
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

  it('debe propagar el error 400 por una cantidad inválida', () => {
    const datos: RegistrarMovimientoStockDto = {
      ...entrada,
      cantidad: 0,
    };

    const mensaje = 'La cantidad debe ser mayor que cero.';

    service.registrarMovimiento(datos).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 400.');
      },
      error: (error) => {
        expect(error.status).toBe(400);
        expect(error.error).toBe(mensaje);
      },
    });

    const request = httpMock.expectOne(apiUrl);

    request.flush(mensaje, {
      status: 400,
      statusText: 'Bad Request',
    });
  });

  it('debe propagar el error 404 cuando el producto no existe', () => {
    const mensaje = 'Producto no encontrado.';

    service.registrarMovimiento(entrada).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 404.');
      },
      error: (error) => {
        expect(error.status).toBe(404);
        expect(error.error).toBe(mensaje);
      },
    });

    const request = httpMock.expectOne(apiUrl);

    request.flush(mensaje, {
      status: 404,
      statusText: 'Not Found',
    });
  });

  it('debe propagar el error 409 por stock insuficiente', () => {
    const mensaje = 'Stock insuficiente para registrar la salida.';

    service.registrarMovimiento(salida).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 409.');
      },
      error: (error) => {
        expect(error.status).toBe(409);
        expect(error.error).toBe(mensaje);
      },
    });

    const request = httpMock.expectOne(apiUrl);

    request.flush(mensaje, {
      status: 409,
      statusText: 'Conflict',
    });
  });

  it('debe propagar el error 409 cuando el producto está inactivo', () => {
    const mensaje =
      'No se pueden registrar movimientos de stock en productos inactivos.';

    service.registrarMovimiento(entrada).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 409.');
      },
      error: (error) => {
        expect(error.status).toBe(409);
        expect(error.error).toBe(mensaje);
      },
    });

    const request = httpMock.expectOne(apiUrl);

    request.flush(mensaje, {
      status: 409,
      statusText: 'Conflict',
    });
  });

  it('debe propagar el error 409 por una operación simultánea', () => {
    const mensaje =
      'Existe una operación simultánea. Intente nuevamente.';

    service.registrarMovimiento(entrada).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 409.');
      },
      error: (error) => {
        expect(error.status).toBe(409);
        expect(error.error).toBe(mensaje);
      },
    });

    const request = httpMock.expectOne(apiUrl);

    request.flush(mensaje, {
      status: 409,
      statusText: 'Conflict',
    });
  });

  it('debe propagar el error 429 al registrar un movimiento', () => {
    service.registrarMovimiento(entrada).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 429.');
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

  it('debe utilizar el endpoint específico de productos mediante GET', () => {
    service.obtenerProductosParaMovimiento().subscribe();

    const request = httpMock.expectOne(productosUrl);

    expect(request.request.method).toBe('GET');
    expect(request.request.url).toBe(productosUrl);
    expect(request.request.body).toBeNull();

    request.flush(productos);
  });

  it('debe obtener el listado de productos para movimientos de stock', () => {
    service.obtenerProductosParaMovimiento().subscribe((resultado) => {
      expect(resultado).toEqual(productos);
      expect(resultado.length).toBe(4);
      expect(resultado.every((producto) => producto.activo)).toBe(true);
    });

    const request = httpMock.expectOne(productosUrl);

    request.flush(productos);
  });

  it('debe devolver productos activos sin stock disponible', () => {
    service.obtenerProductosParaMovimiento().subscribe((resultado) => {
      const producto = resultado.find((item) => item.id === 16);

      expect(producto).toBeDefined();
      expect(producto?.stock).toBe(0);
      expect(producto?.activo).toBe(true);
    });

    const request = httpMock.expectOne(productosUrl);

    request.flush(productos);
  });

  it('debe devolver productos con stock decimal y permitir fracciones', () => {
    service.obtenerProductosParaMovimiento().subscribe((resultado) => {
      const producto = resultado.find((item) => item.id === 7);

      expect(producto).toBeDefined();
      expect(producto?.stock).toBe(10.25);
      expect(producto?.unidadMedida).toBe('Metro');
      expect(producto?.permiteFracciones).toBe(true);
    });

    const request = httpMock.expectOne(productosUrl);

    request.flush(productos);
  });

  it('debe devolver productos sin unidad de medida asignada', () => {
    service.obtenerProductosParaMovimiento().subscribe((resultado) => {
      const producto = resultado.find((item) => item.id === 21);

      expect(producto).toBeDefined();
      expect(producto?.unidadMedida).toBeNull();
      expect(producto?.permiteFracciones).toBe(false);
    });

    const request = httpMock.expectOne(productosUrl);

    request.flush(productos);
  });

  it('debe devolver un listado vacío cuando no hay productos disponibles', () => {
    service.obtenerProductosParaMovimiento().subscribe((resultado) => {
      expect(resultado).toEqual([]);
    });

    const request = httpMock.expectOne(productosUrl);

    expect(request.request.method).toBe('GET');

    request.flush([]);
  });

  it('debe propagar errores de conexión al obtener productos', () => {
    service.obtenerProductosParaMovimiento().subscribe({
      next: () => {
        throw new Error('Se esperaba un error de conexión.');
      },
      error: (error) => {
        expect(error.status).toBe(0);
      },
    });

    const request = httpMock.expectOne(productosUrl);

    request.error(new ProgressEvent('error'));
  });

  it('debe propagar el error 401 al obtener productos', () => {
    service.obtenerProductosParaMovimiento().subscribe({
      next: () => {
        throw new Error('Se esperaba un error 401.');
      },
      error: (error) => {
        expect(error.status).toBe(401);
      },
    });

    const request = httpMock.expectOne(productosUrl);

    request.flush(null, {
      status: 401,
      statusText: 'Unauthorized',
    });
  });

  it('debe propagar el error 403 al obtener productos', () => {
    service.obtenerProductosParaMovimiento().subscribe({
      next: () => {
        throw new Error('Se esperaba un error 403.');
      },
      error: (error) => {
        expect(error.status).toBe(403);
      },
    });

    const request = httpMock.expectOne(productosUrl);

    request.flush(null, {
      status: 403,
      statusText: 'Forbidden',
    });
  });

  it('debe propagar el error 500 al obtener productos', () => {
    service.obtenerProductosParaMovimiento().subscribe({
      next: () => {
        throw new Error('Se esperaba un error 500.');
      },
      error: (error) => {
        expect(error.status).toBe(500);
      },
    });

    const request = httpMock.expectOne(productosUrl);

    request.flush(null, {
      status: 500,
      statusText: 'Internal Server Error',
    });
  });
});