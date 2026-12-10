import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { environment } from '../../../environments/environment';
import { MetodoPagoService } from './metodo-pago.service';
import { MetodoPago } from '../../models/metodo-pago.model';

describe('MetodoPagoService', () => {
  let service: MetodoPagoService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiUrl}/metodospago`;

  const efectivo: MetodoPago = {
    id: 1,
    nombre: 'Efectivo',
    descripcion: 'Pago en efectivo',
    esEfectivo: true,
    activo: true,
    fechaCreacion: '2026-12-09T15:00:00Z',
  };

  const transferencia: MetodoPago = {
    id: 2,
    nombre: 'Transferencia',
    descripcion: 'Transferencia bancaria',
    esEfectivo: false,
    activo: true,
    fechaCreacion: '2026-12-09T15:00:00Z',
  };

  const metodoInactivo: MetodoPago = {
    id: 3,
    nombre: 'Cheque',
    descripcion: null,
    esEfectivo: false,
    activo: false,
    fechaCreacion: '2026-12-09T15:00:00Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        MetodoPagoService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(MetodoPagoService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('debe crear el servicio', () => {
    expect(service).toBeTruthy();
  });

  it('debe obtener todos los métodos de pago', () => {
    const respuesta = [
      efectivo,
      transferencia,
      metodoInactivo,
    ];

    service.getMetodosPago().subscribe((response) => {
      expect(response).toEqual(respuesta);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('GET');
    expect(req.request.params.keys()).toEqual([]);

    req.flush(respuesta);
  });

  it('debe obtener únicamente los métodos de pago activos', () => {
    const respuesta = [
      efectivo,
      transferencia,
    ];

    service.getMetodosPago(true).subscribe((response) => {
      expect(response).toEqual(respuesta);
      expect(response.every((metodo) => metodo.activo)).toBe(true);
    });

    const req = httpMock.expectOne(
      (request) => request.url === apiUrl,
    );

    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('activo')).toBe('true');

    req.flush(respuesta);
  });

  it('debe obtener únicamente los métodos de pago inactivos', () => {
    const respuesta = [metodoInactivo];

    service.getMetodosPago(false).subscribe((response) => {
      expect(response).toEqual(respuesta);
      expect(response.every((metodo) => !metodo.activo)).toBe(true);
    });

    const req = httpMock.expectOne(
      (request) => request.url === apiUrl,
    );

    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('activo')).toBe('false');

    req.flush(respuesta);
  });

  it('debe obtener una lista vacía de métodos de pago', () => {
    service.getMetodosPago().subscribe((response) => {
      expect(response).toEqual([]);
      expect(response).toHaveLength(0);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('GET');

    req.flush([]);
  });

  it('debe obtener una lista vacía de métodos de pago activos', () => {
    service.getMetodosPago(true).subscribe((response) => {
      expect(response).toEqual([]);
    });

    const req = httpMock.expectOne(
      (request) => request.url === apiUrl,
    );

    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('activo')).toBe('true');

    req.flush([]);
  });

  it('debe obtener un método de pago en efectivo por ID', () => {
    service.getMetodoPagoPorId(1).subscribe((response) => {
      expect(response).toEqual(efectivo);
      expect(response.esEfectivo).toBe(true);
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('GET');

    req.flush(efectivo);
  });

  it('debe obtener un método de pago no efectivo por ID', () => {
    service.getMetodoPagoPorId(2).subscribe((response) => {
      expect(response).toEqual(transferencia);
      expect(response.esEfectivo).toBe(false);
    });

    const req = httpMock.expectOne(`${apiUrl}/2`);

    expect(req.request.method).toBe('GET');

    req.flush(transferencia);
  });

  it('debe obtener un método de pago inactivo por ID', () => {
    service.getMetodoPagoPorId(3).subscribe((response) => {
      expect(response).toEqual(metodoInactivo);
      expect(response.activo).toBe(false);
      expect(response.descripcion).toBeNull();
    });

    const req = httpMock.expectOne(`${apiUrl}/3`);

    expect(req.request.method).toBe('GET');

    req.flush(metodoInactivo);
  });

  it.each([0, -1])(
    'debe manejar un error 400 para el ID inválido %s',
    (id) => {
      service.getMetodoPagoPorId(id).subscribe({
        next: () => {
          throw new Error('Se esperaba un error 400.');
        },
        error: (error) => {
          expect(error.status).toBe(400);
          expect(error.error).toBe(
            'El ID debe ser mayor que cero.',
          );
        },
      });

      const req = httpMock.expectOne(`${apiUrl}/${id}`);

      req.flush('El ID debe ser mayor que cero.', {
        status: 400,
        statusText: 'Bad Request',
      });
    },
  );

  it('debe manejar un error 404 para un método de pago inexistente', () => {
    service.getMetodoPagoPorId(999).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 404.');
      },
      error: (error) => {
        expect(error.status).toBe(404);
        expect(error.error).toBe(
          'Método de pago no encontrado.',
        );
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/999`);

    req.flush('Método de pago no encontrado.', {
      status: 404,
      statusText: 'Not Found',
    });
  });

  it('debe manejar un error 401 al consultar métodos de pago', () => {
    service.getMetodosPago().subscribe({
      next: () => {
        throw new Error('Se esperaba un error 401.');
      },
      error: (error) => {
        expect(error.status).toBe(401);
      },
    });

    const req = httpMock.expectOne(apiUrl);

    req.flush(null, {
      status: 401,
      statusText: 'Unauthorized',
    });
  });

  it('debe manejar un error 403 al consultar métodos de pago', () => {
    service.getMetodosPago().subscribe({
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

  it('debe manejar un error 403 al consultar un método de pago por ID', () => {
    service.getMetodoPagoPorId(1).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 403.');
      },
      error: (error) => {
        expect(error.status).toBe(403);
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    req.flush(null, {
      status: 403,
      statusText: 'Forbidden',
    });
  });

  it('debe manejar un error 500 del servidor', () => {
    service.getMetodosPago().subscribe({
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

  it('debe manejar un error de conexión', () => {
    service.getMetodosPago().subscribe({
      next: () => {
        throw new Error('Se esperaba un error de conexión.');
      },
      error: (error) => {
        expect(error.status).toBe(0);
      },
    });

    const req = httpMock.expectOne(apiUrl);

    req.error(new ProgressEvent('error'));
  });
});