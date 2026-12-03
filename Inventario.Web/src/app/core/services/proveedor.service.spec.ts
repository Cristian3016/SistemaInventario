import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach
} from 'vitest';
import { ProveedorService } from './proveedor.service';
import { environment } from '../../../environments/environment';
import {
  Proveedor,
  CrearProveedorRequest,
  ProductoProveedor
} from '../../models/proveedor.model';

describe('ProveedorService', () => {
  let service: ProveedorService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiUrl}/Proveedores`;

  const datosProveedor: CrearProveedorRequest = {
    razonSocial: 'Distribuidora de Prueba SRL',
    nombreFantasia: 'Distribuidora Prueba',
    cuit: '30712345671',
    email: 'ventas@example.com',
    telefono: '3511234567',
    direccion: 'Córdoba',
    contacto: 'Juan Pérez'
  };

  const proveedor: Proveedor = {
    id: 1,
    ...datosProveedor,
    activo: true,
    fechaCreacion: '2026-12-03T00:00:00Z'
  };

  const producto: ProductoProveedor = {
    id: 32,
    nombre: 'Amoladora angular Makita',
    descripcion: 'Producto de prueba',
    codigoSku: 'AMA-001',
    precio: 85000,
    stock: 10,
    stockMinimo: 2,
    activo: true
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(ProveedorService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('debería crear el servicio', () => {
    expect(service).toBeTruthy();
  });

  it('debería obtener todos los proveedores', () => {
    service.obtenerProveedores().subscribe(resultado => {
      expect(resultado).toEqual([proveedor]);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('GET');

    req.flush([proveedor]);
  });

  it('debería filtrar proveedores activos', () => {
    service.obtenerProveedores({
      activo: true
    }).subscribe();

    const req = httpMock.expectOne(
      `${apiUrl}?activo=true`
    );

    expect(req.request.method).toBe('GET');

    req.flush([proveedor]);
  });

  it('debería filtrar proveedores inactivos', () => {
    service.obtenerProveedores({
      activo: false
    }).subscribe();

    const req = httpMock.expectOne(
      `${apiUrl}?activo=false`
    );

    expect(req.request.method).toBe('GET');

    req.flush([]);
  });

  it('debería buscar proveedores', () => {
    service.obtenerProveedores({
      buscar: 'Makita'
    }).subscribe();

    const req = httpMock.expectOne(
      `${apiUrl}?buscar=Makita`
    );

    expect(req.request.method).toBe('GET');

    req.flush([]);
  });

  it('debería eliminar espacios de la búsqueda', () => {
    service.obtenerProveedores({
      buscar: '  Makita  '
    }).subscribe();

    const req = httpMock.expectOne(
      `${apiUrl}?buscar=Makita`
    );

    req.flush([]);
  });

  it('debería ignorar una búsqueda vacía', () => {
    service.obtenerProveedores({
      buscar: '   '
    }).subscribe();

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.params.has('buscar')).toBe(false);

    req.flush([]);
  });

  it('debería combinar filtros', () => {
    service.obtenerProveedores({
      activo: true,
      buscar: 'Industrial'
    }).subscribe();

    const req = httpMock.expectOne(
      solicitud => solicitud.url === apiUrl
    );

    expect(req.request.params.get('activo')).toBe('true');
    expect(req.request.params.get('buscar')).toBe('Industrial');

    req.flush([]);
  });

  it('debería obtener un proveedor por ID', () => {
    service.obtenerProveedorPorId(1).subscribe(resultado => {
      expect(resultado).toEqual(proveedor);
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('GET');

    req.flush(proveedor);
  });

  it('debería crear un proveedor', () => {
    service.crearProveedor(datosProveedor)
      .subscribe(resultado => {
        expect(resultado).toEqual(proveedor);
      });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(datosProveedor);

    req.flush(proveedor, {
      status: 201,
      statusText: 'Created'
    });
  });

  it('debería actualizar un proveedor', () => {
    service.actualizarProveedor(
      1,
      datosProveedor
    ).subscribe();

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(datosProveedor);

    req.flush(null, {
      status: 204,
      statusText: 'No Content'
    });
  });

  it('debería actualizar parcialmente un proveedor', () => {
    const cambios = {
      telefono: '3519876543'
    };

    service.actualizarParcialProveedor(
      1,
      cambios
    ).subscribe(resultado => {
      expect(resultado.telefono).toBe(cambios.telefono);
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual(cambios);

    req.flush({
      ...proveedor,
      ...cambios
    });
  });

  it('debería activar un proveedor', () => {
    const respuesta = {
      mensaje: 'Proveedor activado correctamente.',
      proveedorId: 1,
      razonSocial: proveedor.razonSocial,
      activo: true
    };

    service.activarProveedor(1).subscribe(resultado => {
      expect(resultado).toEqual(respuesta);
    });

    const req = httpMock.expectOne(
      `${apiUrl}/1/activar`
    );

    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toBeNull();

    req.flush(respuesta);
  });

  it('debería desactivar un proveedor', () => {
    const respuesta = {
      mensaje: 'Proveedor desactivado correctamente.',
      proveedorId: 1,
      razonSocial: proveedor.razonSocial,
      activo: false
    };

    service.desactivarProveedor(1).subscribe(resultado => {
      expect(resultado.activo).toBe(false);
    });

    const req = httpMock.expectOne(
      `${apiUrl}/1/desactivar`
    );

    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toBeNull();

    req.flush(respuesta);
  });

  it('debería obtener los productos de un proveedor', () => {
    service.obtenerProductosPorProveedor(1)
      .subscribe(resultado => {
        expect(resultado).toEqual([producto]);
      });

    const req = httpMock.expectOne(
      `${apiUrl}/1/productos`
    );

    expect(req.request.method).toBe('GET');

    req.flush([producto]);
  });

  it('debería obtener los proveedores de un producto', () => {
    const { fechaCreacion, ...proveedorPorProducto } = proveedor;

    service.obtenerProveedoresPorProducto(32)
      .subscribe(resultado => {
        expect(resultado).toEqual([proveedorPorProducto]);
      });

    const req = httpMock.expectOne(
      `${apiUrl}/producto/32`
    );

    expect(req.request.method).toBe('GET');

    req.flush([proveedorPorProducto]);
  });

  it('debería vincular un producto con un proveedor', () => {
    const datos = {
      productoId: 32,
      proveedorId: 1
    };

    const respuesta = {
      mensaje: 'Producto vinculado correctamente.',
      id: 1,
      ...datos
    };

    service.vincularProductoProveedor(datos)
      .subscribe(resultado => {
        expect(resultado).toEqual(respuesta);
      });

    const req = httpMock.expectOne(
      `${apiUrl}/vincular-producto`
    );

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(datos);

    req.flush(respuesta, {
      status: 201,
      statusText: 'Created'
    });
  });

  it('debería desvincular un producto', () => {
    const respuesta = {
      mensaje: 'Producto desvinculado correctamente.',
      proveedorId: 1,
      productoId: 32
    };

    service.desvincularProductoProveedor(1, 32)
      .subscribe(resultado => {
        expect(resultado).toEqual(respuesta);
      });

    const req = httpMock.expectOne(
      `${apiUrl}/1/productos/32`
    );

    expect(req.request.method).toBe('DELETE');

    req.flush(respuesta);
  });

  it('debería propagar un error 404', () => {
    service.obtenerProveedorPorId(999).subscribe({
      next: () => {
        throw new Error('Se esperaba un error HTTP');
      },
      error: error => {
        expect(error.status).toBe(404);
      }
    });

    const req = httpMock.expectOne(`${apiUrl}/999`);

    req.flush('Proveedor no encontrado.', {
      status: 404,
      statusText: 'Not Found'
    });
  });

  it('debería propagar un error 409 por CUIT duplicado', () => {
    service.crearProveedor(datosProveedor).subscribe({
      next: () => {
        throw new Error('Se esperaba un conflicto');
      },
      error: error => {
        expect(error.status).toBe(409);
      }
    });

    const req = httpMock.expectOne(apiUrl);

    req.flush('El CUIT ya está registrado.', {
      status: 409,
      statusText: 'Conflict'
    });
  });

  it('debería propagar un error 403 por falta de permisos', () => {
    service.obtenerProveedores().subscribe({
      next: () => {
        throw new Error('Se esperaba un error de permisos');
      },
      error: error => {
        expect(error.status).toBe(403);
      }
    });

    const req = httpMock.expectOne(apiUrl);

    req.flush(null, {
      status: 403,
      statusText: 'Forbidden'
    });
  });
});