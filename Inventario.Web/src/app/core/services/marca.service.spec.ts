import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it
} from 'vitest';

import { MarcaService } from './marca.service';
import { environment } from '../../../environments/environment';

import {
  Marca,
  CrearMarcaRequest,
  ActualizarMarcaRequest
} from '../../models/marca.model';

describe('MarcaService', () => {
  let service: MarcaService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiUrl}/Marcas`;

  const marcas: Marca[] = [
    {
      id: 1,
      nombre: 'Bosch',
      descripcion: 'Herramientas eléctricas'
    },
    {
      id: 2,
      nombre: 'Makita',
      descripcion: 'Herramientas profesionales'
    }
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        MarcaService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(MarcaService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('debería crear el servicio', () => {
    expect(service).toBeTruthy();
  });

  it('debería obtener todas las marcas', () => {
    service.obtenerMarcas().subscribe(resultado => {
      expect(resultado).toEqual(marcas);
      expect(resultado.length).toBe(2);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('GET');

    req.flush(marcas);
  });

  it('debería obtener una marca por ID', () => {
    service.obtenerMarcaPorId(1).subscribe(resultado => {
      expect(resultado).toEqual(marcas[0]);
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('GET');

    req.flush(marcas[0]);
  });

  it('debería obtener un listado vacío', () => {
    service.obtenerMarcas().subscribe(resultado => {
      expect(resultado).toEqual([]);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('GET');

    req.flush([]);
  });

  it('debería crear una marca', () => {
    const datos: CrearMarcaRequest = {
      nombre: 'DeWalt',
      descripcion: 'Herramientas industriales'
    };

    const marcaCreada: Marca = {
      id: 3,
      ...datos
    };

    service.crearMarca(datos).subscribe(resultado => {
      expect(resultado).toEqual(marcaCreada);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(datos);

    req.flush(marcaCreada, {
      status: 201,
      statusText: 'Created'
    });
  });

  it('debería actualizar una marca', () => {
    const datos: ActualizarMarcaRequest = {
      nombre: 'Bosch Professional',
      descripcion: 'Herramientas profesionales Bosch'
    };

    service.actualizarMarca(1, datos).subscribe({
      next: resultado => {
        expect(resultado).toBeNull();
      }
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(datos);

    req.flush(null, {
      status: 204,
      statusText: 'No Content'
    });
  });

  it('debería eliminar una marca', () => {
    service.eliminarMarca(1).subscribe({
      next: resultado => {
        expect(resultado).toBeNull();
      }
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('DELETE');

    req.flush(null, {
      status: 204,
      statusText: 'No Content'
    });
  });

  it('debería manejar una marca inexistente', () => {
    service.obtenerMarcaPorId(999).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 404.');
      },
      error: error => {
        expect(error.status).toBe(404);
        expect(error.error).toBe('Marca no encontrada.');
      }
    });

    const req = httpMock.expectOne(`${apiUrl}/999`);

    req.flush('Marca no encontrada.', {
      status: 404,
      statusText: 'Not Found'
    });
  });

  it('debería manejar nombres obligatorios', () => {
    const datos: CrearMarcaRequest = {
      nombre: '',
      descripcion: ''
    };

    service.crearMarca(datos).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 400.');
      },
      error: error => {
        expect(error.status).toBe(400);
        expect(error.error).toBe(
          'El nombre de la marca es obligatorio.'
        );
      }
    });

    const req = httpMock.expectOne(apiUrl);

    req.flush('El nombre de la marca es obligatorio.', {
      status: 400,
      statusText: 'Bad Request'
    });
  });

  it('debería manejar marcas duplicadas al crear', () => {
    const datos: CrearMarcaRequest = {
      nombre: 'Bosch',
      descripcion: ''
    };

    service.crearMarca(datos).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 409.');
      },
      error: error => {
        expect(error.status).toBe(409);
        expect(error.error).toBe(
          'Ya existe una marca con ese nombre.'
        );
      }
    });

    const req = httpMock.expectOne(apiUrl);

    req.flush('Ya existe una marca con ese nombre.', {
      status: 409,
      statusText: 'Conflict'
    });
  });

  it('debería manejar marcas duplicadas al actualizar', () => {
    const datos: ActualizarMarcaRequest = {
      nombre: 'Makita',
      descripcion: ''
    };

    service.actualizarMarca(1, datos).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 409.');
      },
      error: error => {
        expect(error.status).toBe(409);
        expect(error.error).toBe(
          'Ya existe otra marca con ese nombre.'
        );
      }
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    req.flush('Ya existe otra marca con ese nombre.', {
      status: 409,
      statusText: 'Conflict'
    });
  });

  it('debería manejar conflictos al eliminar marcas con productos', () => {
    service.eliminarMarca(1).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 409.');
      },
      error: error => {
        expect(error.status).toBe(409);
        expect(error.error).toBe(
          'No se puede eliminar una marca que tiene productos asociados.'
        );
      }
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    req.flush(
      'No se puede eliminar una marca que tiene productos asociados.',
      {
        status: 409,
        statusText: 'Conflict'
      }
    );
  });

  it('debería manejar errores de permisos', () => {
    service.obtenerMarcas().subscribe({
      next: () => {
        throw new Error('Se esperaba un error 403.');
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