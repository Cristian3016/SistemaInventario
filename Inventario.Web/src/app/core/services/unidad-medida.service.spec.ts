import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { UnidadMedidaService } from './unidad-medida.service';
import { environment } from '../../../environments/environment';
import { UnidadMedida } from '../../models/unidad-medida.model';

describe('UnidadMedidaService', () => {
  let service: UnidadMedidaService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiUrl}/UnidadesMedida`;

  const unidad: UnidadMedida = {
    id: 1,
    nombre: 'Kilogramo',
    abreviatura: 'kg',
    permiteFracciones: true
  };

  const datos = {
    nombre: 'Kilogramo',
    abreviatura: 'kg',
    permiteFracciones: true
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        UnidadMedidaService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(UnidadMedidaService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('debe crear el servicio', () => {
    expect(service).toBeTruthy();
  });

  it('debe obtener todas las unidades de medida', () => {
    service.obtenerUnidadesMedida().subscribe(resultado => {
      expect(resultado).toEqual([unidad]);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('GET');

    req.flush([unidad]);
  });

  it('debe devolver un listado vacío', () => {
    service.obtenerUnidadesMedida().subscribe(resultado => {
      expect(resultado).toEqual([]);
    });

    const req = httpMock.expectOne(apiUrl);

    req.flush([]);
  });

  it('debe obtener una unidad por ID', () => {
    service.obtenerUnidadMedidaPorId(1).subscribe(resultado => {
      expect(resultado).toEqual(unidad);
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('GET');

    req.flush(unidad);
  });

  it('debe crear una unidad de medida', () => {
    service.crearUnidadMedida(datos).subscribe(resultado => {
      expect(resultado).toEqual(unidad);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(datos);

    req.flush(unidad, {
      status: 201,
      statusText: 'Created'
    });
  });

  it('debe actualizar una unidad de medida', () => {
    service.actualizarUnidadMedida(1, datos).subscribe();

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(datos);

    req.flush(null, {
      status: 204,
      statusText: 'No Content'
    });
  });

  it('debe eliminar una unidad de medida', () => {
    service.eliminarUnidadMedida(1).subscribe();

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('DELETE');

    req.flush(null, {
      status: 204,
      statusText: 'No Content'
    });
  });

  it('debe manejar un error 400 al crear una unidad', () => {
    service.crearUnidadMedida(datos).subscribe({
      next: () => {
        throw new Error('Se esperaba un error HTTP 400');
      },
      error: error => {
        expect(error.status).toBe(400);
      }
    });

    const req = httpMock.expectOne(apiUrl);

    req.flush('Datos inválidos', {
      status: 400,
      statusText: 'Bad Request'
    });
  });

  it('debe manejar un error 401', () => {
    service.obtenerUnidadesMedida().subscribe({
      next: () => {
        throw new Error('Se esperaba un error HTTP 401');
      },
      error: error => {
        expect(error.status).toBe(401);
      }
    });

    const req = httpMock.expectOne(apiUrl);

    req.flush(null, {
      status: 401,
      statusText: 'Unauthorized'
    });
  });

  it('debe manejar un error 403', () => {
    service.obtenerUnidadesMedida().subscribe({
      next: () => {
        throw new Error('Se esperaba un error HTTP 403');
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

  it('debe manejar un error 404', () => {
    service.obtenerUnidadMedidaPorId(999).subscribe({
      next: () => {
        throw new Error('Se esperaba un error HTTP 404');
      },
      error: error => {
        expect(error.status).toBe(404);
      }
    });

    const req = httpMock.expectOne(`${apiUrl}/999`);

    req.flush('Unidad no encontrada', {
      status: 404,
      statusText: 'Not Found'
    });
  });

  it('debe manejar un conflicto por datos duplicados', () => {
    service.crearUnidadMedida(datos).subscribe({
      next: () => {
        throw new Error('Se esperaba un error HTTP 409');
      },
      error: error => {
        expect(error.status).toBe(409);
      }
    });

    const req = httpMock.expectOne(apiUrl);

    req.flush('La unidad ya existe', {
      status: 409,
      statusText: 'Conflict'
    });
  });

  it('debe manejar un conflicto al eliminar una unidad asociada', () => {
    service.eliminarUnidadMedida(1).subscribe({
      next: () => {
        throw new Error('Se esperaba un error HTTP 409');
      },
      error: error => {
        expect(error.status).toBe(409);
      }
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    req.flush('La unidad tiene productos asociados', {
      status: 409,
      statusText: 'Conflict'
    });
  });

  it('debe manejar un conflicto al deshabilitar fracciones', () => {
    service.actualizarUnidadMedida(1, {
      ...datos,
      permiteFracciones: false
    }).subscribe({
      next: () => {
        throw new Error('Se esperaba un error HTTP 409');
      },
      error: error => {
        expect(error.status).toBe(409);
      }
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    req.flush('La unidad tiene productos asociados', {
      status: 409,
      statusText: 'Conflict'
    });
  });
});