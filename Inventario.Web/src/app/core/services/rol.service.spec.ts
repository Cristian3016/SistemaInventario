import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import { Rol } from '../../models/rol.model';
import { RolService } from './rol.service';

describe('RolService', () => {
  let service: RolService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiUrl}/roles`;

  const rolesMock: Rol[] = [
    {
      id: 1,
      nombre: 'Administrador',
      descripcion: 'Administración completa del sistema.',
      activo: true,
      fechaCreacion: '2026-11-23T00:00:00Z',
    },
    {
      id: 2,
      nombre: 'Consulta Inventario',
      descripcion: 'Permite consultar el inventario.',
      activo: true,
      fechaCreacion: '2026-11-24T00:00:00Z',
    },
    {
      id: 7,
      nombre: 'Prueba Gestion Usuarios',
      descripcion: 'Rol temporal de prueba.',
      activo: false,
      fechaCreacion: '2026-12-14T14:13:50Z',
    },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        RolService,
      ],
    });

    service = TestBed.inject(RolService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('debería crear el servicio', () => {
    expect(service).toBeTruthy();
  });

  describe('getRoles', () => {
    it('debería obtener todos los roles', () => {
      service.getRoles().subscribe((respuesta) => {
        expect(respuesta).toEqual(rolesMock);
        expect(respuesta.length).toBe(3);
      });

      const req = httpMock.expectOne(apiUrl);

      expect(req.request.method).toBe('GET');
      expect(req.request.params.keys()).toEqual([]);

      req.flush(rolesMock);
    });

    it('debería obtener los roles con filtros vacíos', () => {
      service.getRoles({}).subscribe((respuesta) => {
        expect(respuesta).toEqual(rolesMock);
      });

      const req = httpMock.expectOne(apiUrl);

      expect(req.request.params.keys()).toEqual([]);

      req.flush(rolesMock);
    });

    it('debería obtener únicamente los roles activos', () => {
      const rolesActivos = rolesMock.filter((rol) => rol.activo);

      service.getRoles({ activo: true }).subscribe((respuesta) => {
        expect(respuesta).toEqual(rolesActivos);
      });

      const req = httpMock.expectOne(
        (request) => request.url === apiUrl,
      );

      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('activo')).toBe('true');

      req.flush(rolesActivos);
    });

    it('debería obtener únicamente los roles inactivos', () => {
      const rolesInactivos = rolesMock.filter((rol) => !rol.activo);

      service.getRoles({ activo: false }).subscribe((respuesta) => {
        expect(respuesta).toEqual(rolesInactivos);
      });

      const req = httpMock.expectOne(
        (request) => request.url === apiUrl,
      );

      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('activo')).toBe('false');

      req.flush(rolesInactivos);
    });

    it('debería buscar roles por nombre', () => {
      service.getRoles({ buscar: 'Administrador' }).subscribe(
        (respuesta) => {
          expect(respuesta).toEqual([rolesMock[0]]);
        },
      );

      const req = httpMock.expectOne(
        (request) => request.url === apiUrl,
      );

      expect(req.request.params.get('buscar')).toBe('Administrador');

      req.flush([rolesMock[0]]);
    });

    it('debería eliminar espacios alrededor de la búsqueda', () => {
      service.getRoles({ buscar: '  Inventario  ' }).subscribe();

      const req = httpMock.expectOne(
        (request) => request.url === apiUrl,
      );

      expect(req.request.params.get('buscar')).toBe('Inventario');

      req.flush([rolesMock[1]]);
    });

    it('debería omitir una búsqueda vacía', () => {
      service.getRoles({ buscar: '' }).subscribe();

      const req = httpMock.expectOne(apiUrl);

      expect(req.request.params.has('buscar')).toBe(false);

      req.flush(rolesMock);
    });

    it('debería omitir una búsqueda compuesta por espacios', () => {
      service.getRoles({ buscar: '   ' }).subscribe();

      const req = httpMock.expectOne(apiUrl);

      expect(req.request.params.has('buscar')).toBe(false);

      req.flush(rolesMock);
    });

    it('debería combinar los filtros de estado y búsqueda', () => {
      service
        .getRoles({
          activo: true,
          buscar: 'Inventario',
        })
        .subscribe((respuesta) => {
          expect(respuesta).toEqual([rolesMock[1]]);
        });

      const req = httpMock.expectOne(
        (request) => request.url === apiUrl,
      );

      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('activo')).toBe('true');
      expect(req.request.params.get('buscar')).toBe('Inventario');

      req.flush([rolesMock[1]]);
    });

    it('debería combinar una búsqueda con el estado inactivo', () => {
      service
        .getRoles({
          activo: false,
          buscar: 'Prueba',
        })
        .subscribe((respuesta) => {
          expect(respuesta).toEqual([rolesMock[2]]);
        });

      const req = httpMock.expectOne(
        (request) => request.url === apiUrl,
      );

      expect(req.request.params.get('activo')).toBe('false');
      expect(req.request.params.get('buscar')).toBe('Prueba');

      req.flush([rolesMock[2]]);
    });

    it('debería devolver una lista vacía', () => {
      service.getRoles().subscribe((respuesta) => {
        expect(respuesta).toEqual([]);
      });

      const req = httpMock.expectOne(apiUrl);

      req.flush([]);
    });

    it.each([
      { status: 401, statusText: 'Unauthorized' },
      { status: 403, statusText: 'Forbidden' },
      { status: 500, statusText: 'Internal Server Error' },
    ])(
      'debería propagar el error HTTP $status',
      ({ status, statusText }) => {
        service.getRoles().subscribe({
          next: () => {
            throw new Error(`Se esperaba un error ${status}`);
          },
          error: (error) => {
            expect(error.status).toBe(status);
          },
        });

        const req = httpMock.expectOne(apiUrl);

        req.flush(null, {
          status,
          statusText,
        });
      },
    );
  });

  describe('getRolPorId', () => {
    it('debería obtener un rol por su ID', () => {
      service.getRolPorId(1).subscribe((respuesta) => {
        expect(respuesta).toEqual(rolesMock[0]);
      });

      const req = httpMock.expectOne(`${apiUrl}/1`);

      expect(req.request.method).toBe('GET');

      req.flush(rolesMock[0]);
    });

    it('debería obtener un rol inactivo por su ID', () => {
      service.getRolPorId(7).subscribe((respuesta) => {
        expect(respuesta).toEqual(rolesMock[2]);
        expect(respuesta.activo).toBe(false);
      });

      const req = httpMock.expectOne(`${apiUrl}/7`);

      expect(req.request.method).toBe('GET');

      req.flush(rolesMock[2]);
    });

    it('debería propagar un error 400 para un ID inválido', () => {
      service.getRolPorId(0).subscribe({
        next: () => {
          throw new Error('Se esperaba un error 400');
        },
        error: (error) => {
          expect(error.status).toBe(400);
          expect(error.error).toBe(
            'El ID del rol debe ser mayor que cero.',
          );
        },
      });

      const req = httpMock.expectOne(`${apiUrl}/0`);

      req.flush('El ID del rol debe ser mayor que cero.', {
        status: 400,
        statusText: 'Bad Request',
      });
    });

    it('debería propagar un error 404 cuando el rol no existe', () => {
      service.getRolPorId(999).subscribe({
        next: () => {
          throw new Error('Se esperaba un error 404');
        },
        error: (error) => {
          expect(error.status).toBe(404);
          expect(error.error).toBe('Rol no encontrado.');
        },
      });

      const req = httpMock.expectOne(`${apiUrl}/999`);

      req.flush('Rol no encontrado.', {
        status: 404,
        statusText: 'Not Found',
      });
    });

    it('debería propagar un error 403', () => {
      service.getRolPorId(1).subscribe({
        next: () => {
          throw new Error('Se esperaba un error 403');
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
  });
});