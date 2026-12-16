import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import {
  Permiso,
  PermisoFiltros,
} from '../../models/permiso.model';
import { PermisoService } from './permiso.service';

interface CasoFiltro {
  nombre: string;
  filtros?: PermisoFiltros;
  parametros: Record<string, string>;
  respuesta: Permiso[];
}

describe('PermisoService', () => {
  let service: PermisoService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiUrl}/permisos`;

  const permisosMock: Permiso[] = [
    {
      id: 1,
      nombre: 'Ver productos',
      codigo: 'PRODUCTOS_VER',
      descripcion: 'Permite consultar productos.',
      activo: true,
      fechaCreacion: '2026-11-23T00:00:00Z',
    },
    {
      id: 15,
      nombre: 'Gestionar usuarios',
      codigo: 'USUARIOS_GESTIONAR',
      descripcion: 'Permite administrar usuarios.',
      activo: true,
      fechaCreacion: '2026-11-23T00:00:00Z',
    },
    {
      id: 20,
      nombre: 'Permiso de prueba',
      codigo: 'PERMISO_PRUEBA',
      descripcion: 'Permiso temporal inactivo.',
      activo: false,
      fechaCreacion: '2026-12-15T14:00:00Z',
    },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        PermisoService,
      ],
    });

    service = TestBed.inject(PermisoService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('debería crear el servicio', () => {
    expect(service).toBeTruthy();
  });

  describe('getPermisos', () => {
    const casos: CasoFiltro[] = [
      {
        nombre: 'obtener todos los permisos',
        parametros: {},
        respuesta: permisosMock,
      },
      {
        nombre: 'obtener permisos con filtros vacíos',
        filtros: {},
        parametros: {},
        respuesta: permisosMock,
      },
      {
        nombre: 'obtener únicamente los permisos activos',
        filtros: {
          activo: true,
        },
        parametros: {
          activo: 'true',
        },
        respuesta: permisosMock.filter((permiso) => permiso.activo),
      },
      {
        nombre: 'obtener únicamente los permisos inactivos',
        filtros: {
          activo: false,
        },
        parametros: {
          activo: 'false',
        },
        respuesta: permisosMock.filter((permiso) => !permiso.activo),
      },
      {
        nombre: 'buscar permisos por nombre',
        filtros: {
          buscar: 'Productos',
        },
        parametros: {
          buscar: 'Productos',
        },
        respuesta: [permisosMock[0]],
      },
      {
        nombre: 'buscar permisos por código',
        filtros: {
          buscar: 'USUARIOS_GESTIONAR',
        },
        parametros: {
          buscar: 'USUARIOS_GESTIONAR',
        },
        respuesta: [permisosMock[1]],
      },
      {
        nombre: 'buscar permisos por descripción',
        filtros: {
          buscar: 'temporal',
        },
        parametros: {
          buscar: 'temporal',
        },
        respuesta: [permisosMock[2]],
      },
      {
        nombre: 'eliminar espacios alrededor de la búsqueda',
        filtros: {
          buscar: '  Productos  ',
        },
        parametros: {
          buscar: 'Productos',
        },
        respuesta: [permisosMock[0]],
      },
      {
        nombre: 'omitir una búsqueda vacía',
        filtros: {
          buscar: '',
        },
        parametros: {},
        respuesta: permisosMock,
      },
      {
        nombre: 'omitir una búsqueda compuesta por espacios',
        filtros: {
          buscar: '   ',
        },
        parametros: {},
        respuesta: permisosMock,
      },
      {
        nombre: 'combinar el estado activo con la búsqueda',
        filtros: {
          activo: true,
          buscar: 'Usuarios',
        },
        parametros: {
          activo: 'true',
          buscar: 'Usuarios',
        },
        respuesta: [permisosMock[1]],
      },
      {
        nombre: 'combinar el estado inactivo con la búsqueda',
        filtros: {
          activo: false,
          buscar: 'Prueba',
        },
        parametros: {
          activo: 'false',
          buscar: 'Prueba',
        },
        respuesta: [permisosMock[2]],
      },
      {
        nombre: 'devolver una lista vacía',
        filtros: {
          buscar: 'Inexistente',
        },
        parametros: {
          buscar: 'Inexistente',
        },
        respuesta: [],
      },
    ];

    it.each(casos)('debería $nombre', (caso) => {
      let resultado: Permiso[] | undefined;

      const solicitud =
        caso.filtros === undefined
          ? service.getPermisos()
          : service.getPermisos(caso.filtros);

      solicitud.subscribe((respuesta) => {
        resultado = respuesta;
      });

      const req = httpMock.expectOne(
        (request) => request.url === apiUrl,
      );

      expect(req.request.method).toBe('GET');
      expect(req.request.body).toBeNull();

      expect(req.request.params.keys().sort()).toEqual(
        Object.keys(caso.parametros).sort(),
      );

      for (const [clave, valor] of Object.entries(caso.parametros)) {
        expect(req.request.params.get(clave)).toBe(valor);
      }

      req.flush(caso.respuesta);

      expect(resultado).toEqual(caso.respuesta);
    });

    it.each([
      {
        status: 401,
        statusText: 'Unauthorized',
      },
      {
        status: 403,
        statusText: 'Forbidden',
      },
      {
        status: 500,
        statusText: 'Internal Server Error',
      },
    ])(
      'debería propagar el error HTTP $status',
      ({ status, statusText }) => {
        let errorRecibido = false;

        service.getPermisos().subscribe({
          next: () => {
            throw new Error(`Se esperaba un error ${status}`);
          },
          error: (error) => {
            errorRecibido = true;

            expect(error.status).toBe(status);
          },
        });

        const req = httpMock.expectOne(apiUrl);

        expect(req.request.method).toBe('GET');

        req.flush(null, {
          status,
          statusText,
        });

        expect(errorRecibido).toBe(true);
      },
    );
  });

  describe('getPermisoPorId', () => {
    it.each(permisosMock)(
      'debería obtener el permiso $codigo por su ID',
      (permiso) => {
        let resultado: Permiso | undefined;

        service.getPermisoPorId(permiso.id).subscribe((respuesta) => {
          resultado = respuesta;
        });

        const req = httpMock.expectOne(`${apiUrl}/${permiso.id}`);

        expect(req.request.method).toBe('GET');
        expect(req.request.body).toBeNull();
        expect(req.request.params.keys()).toEqual([]);

        req.flush(permiso);

        expect(resultado).toEqual(permiso);
      },
    );

    it.each([
      {
        id: 0,
        status: 400,
        statusText: 'Bad Request',
        mensaje: 'El ID del permiso debe ser mayor que cero.',
      },
      {
        id: 1,
        status: 401,
        statusText: 'Unauthorized',
        mensaje: null,
      },
      {
        id: 1,
        status: 403,
        statusText: 'Forbidden',
        mensaje: null,
      },
      {
        id: 999,
        status: 404,
        statusText: 'Not Found',
        mensaje: 'Permiso no encontrado.',
      },
      {
        id: 1,
        status: 500,
        statusText: 'Internal Server Error',
        mensaje: null,
      },
    ])(
      'debería propagar el error HTTP $status',
      ({ id, status, statusText, mensaje }) => {
        let errorRecibido = false;

        service.getPermisoPorId(id).subscribe({
          next: () => {
            throw new Error(`Se esperaba un error ${status}`);
          },
          error: (error) => {
            errorRecibido = true;

            expect(error.status).toBe(status);
            expect(error.error).toBe(mensaje);
          },
        });

        const req = httpMock.expectOne(`${apiUrl}/${id}`);

        expect(req.request.method).toBe('GET');

        req.flush(mensaje, {
          status,
          statusText,
        });

        expect(errorRecibido).toBe(true);
      },
    );
  });
});