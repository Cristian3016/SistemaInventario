import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { ProductoService } from './producto.service';
import { environment } from '../../../environments/environment';
import {
  Producto,
  CrearProducto,
  EstadoProductoResponse
} from '../../models/producto.model';

describe('ProductoService', () => {
  let service: ProductoService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiUrl}/Productos`;

  const datosProducto: CrearProducto = {
    nombre: 'Martillo',
    descripcion: 'Martillo de acero',
    codigoSku: 'MAR-001',
    precio: 15000,
    stock: 20,
    stockMinimo: 5,
    categoriaId: null,
    unidadMedidaId: null,
    marcaId: null
  };

  const producto: Producto = {
    ...datosProducto,
    id: 1,
    fechaCreacion: '2026-11-28T00:00:00Z',
    activo: true
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ProductoService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(ProductoService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('debe crear el servicio', () => {
    expect(service).toBeTruthy();
  });

  it('debe obtener todos los productos', () => {
    service.obtenerProductos().subscribe(resultado => {
      expect(resultado).toEqual([producto]);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('GET');

    req.flush([producto]);
  });

  it('debe obtener productos activos', () => {
    service.obtenerProductos(true).subscribe(resultado => {
      expect(resultado).toEqual([producto]);
    });

    const req = httpMock.expectOne(`${apiUrl}?activo=true`);

    expect(req.request.method).toBe('GET');

    req.flush([producto]);
  });

  it('debe obtener productos inactivos', () => {
    const inactivo = { ...producto, activo: false };

    service.obtenerProductos(false).subscribe(resultado => {
      expect(resultado).toEqual([inactivo]);
    });

    const req = httpMock.expectOne(`${apiUrl}?activo=false`);

    expect(req.request.method).toBe('GET');

    req.flush([inactivo]);
  });

  it('debe obtener un producto por ID', () => {
    service.obtenerProductoPorId(1).subscribe(resultado => {
      expect(resultado).toEqual(producto);
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('GET');

    req.flush(producto);
  });

  it('debe crear un producto', () => {
    service.crearProducto(datosProducto).subscribe(resultado => {
      expect(resultado).toEqual(producto);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(datosProducto);

    req.flush(producto, {
      status: 201,
      statusText: 'Created'
    });
  });

  it('debe actualizar un producto', () => {
    service.actualizarProducto(1, datosProducto).subscribe();

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(datosProducto);

    req.flush(null, {
      status: 204,
      statusText: 'No Content'
    });
  });

  it('debe activar un producto', () => {
    const respuesta: EstadoProductoResponse = {
      mensaje: 'Producto activado correctamente.',
      productoId: 1,
      nombre: 'Martillo',
      activo: true
    };

    service.activarProducto(1).subscribe(resultado => {
      expect(resultado).toEqual(respuesta);
    });

    const req = httpMock.expectOne(`${apiUrl}/1/activar`);

    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toBeNull();

    req.flush(respuesta);
  });

  it('debe desactivar un producto', () => {
    const respuesta: EstadoProductoResponse = {
      mensaje: 'Producto desactivado correctamente.',
      productoId: 1,
      nombre: 'Martillo',
      activo: false
    };

    service.desactivarProducto(1).subscribe(resultado => {
      expect(resultado).toEqual(respuesta);
    });

    const req = httpMock.expectOne(`${apiUrl}/1/desactivar`);

    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toBeNull();

    req.flush(respuesta);
  });

  it('debe eliminar un producto', () => {
    service.eliminarProducto(1).subscribe();

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('DELETE');

    req.flush(null, {
      status: 204,
      statusText: 'No Content'
    });
  });

  it('debe manejar un producto inexistente', () => {
    service.obtenerProductoPorId(999).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 404');
      },
      error: error => {
        expect(error.status).toBe(404);
      }
    });

    const req = httpMock.expectOne(`${apiUrl}/999`);

    req.flush('Producto no encontrado.', {
      status: 404,
      statusText: 'Not Found'
    });
  });

  it('debe manejar un SKU duplicado', () => {
    service.crearProducto(datosProducto).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 409');
      },
      error: error => {
        expect(error.status).toBe(409);
      }
    });

    const req = httpMock.expectOne(apiUrl);

    req.flush('Ya existe un producto con ese código SKU.', {
      status: 409,
      statusText: 'Conflict'
    });
  });
});