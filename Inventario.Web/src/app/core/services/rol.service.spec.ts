import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Observable } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import {
  ActualizarRolRequest,
  AsignarPermisoRespuesta,
  CrearRolRequest,
  EstadoRolRespuesta,
  Rol,
  RolPermisoRespuesta,
  RolPermisos,
  RolRespuesta,
} from '../../models/rol.model';
import { RolService } from './rol.service';

interface CasoServicio {
  nombre: string;
  ejecutar: (service: RolService) => Observable<unknown>;
  metodo: string;
  url: string;
  body: unknown;
  respuesta: unknown;
  estadoExitoso: number;
  errores: number[];
}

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

  const crearRolMock: CrearRolRequest = {
    nombre: 'Operador Comercial',
    descripcion: 'Permite gestionar operaciones comerciales.',
  };

  const actualizarRolMock: ActualizarRolRequest = {
    nombre: 'Operador Comercial Actualizado',
    descripcion: 'Descripción actualizada.',
  };

  const rolCreadoMock: RolRespuesta = {
    mensaje: 'Rol registrado correctamente.',
    id: 8,
    nombre: crearRolMock.nombre,
    descripcion: crearRolMock.descripcion,
    activo: true,
    fechaCreacion: '2026-12-15T14:00:00Z',
  };

  const rolActualizadoMock: RolRespuesta = {
    ...rolCreadoMock,
    mensaje: 'Rol actualizado correctamente.',
    nombre: actualizarRolMock.nombre,
    descripcion: actualizarRolMock.descripcion,
  };

  const rolActivadoMock: EstadoRolRespuesta = {
    mensaje: 'Rol activado correctamente.',
    id: 7,
    nombre: rolesMock[2].nombre,
    activo: true,
  };

  const rolDesactivadoMock: EstadoRolRespuesta = {
    mensaje: 'Rol desactivado correctamente.',
    id: 2,
    nombre: rolesMock[1].nombre,
    activo: false,
  };

  const rolPermisosMock: RolPermisos = {
    id: 2,
    nombre: 'Consulta Inventario',
    activo: true,
    cantidadPermisos: 1,
    permisos: [
      {
        id: 1,
        nombre: 'Ver productos',
        codigo: 'PRODUCTOS_VER',
        descripcion: 'Permite consultar productos.',
        activo: true,
        fechaAsignacion: '2026-12-15T14:00:00Z',
      },
    ],
  };

  const permisoAsignadoMock: AsignarPermisoRespuesta = {
    mensaje: 'Permiso asignado correctamente.',
    rolId: 2,
    rol: 'Consulta Inventario',
    permisoId: 1,
    permiso: 'Ver productos',
    codigo: 'PRODUCTOS_VER',
    fechaAsignacion: '2026-12-15T14:00:00Z',
  };

  const permisoQuitadoMock: RolPermisoRespuesta = {
    mensaje: 'Permiso quitado correctamente.',
    rolId: 2,
    rol: 'Consulta Inventario',
    permisoId: 1,
    permiso: 'Ver productos',
    codigo: 'PRODUCTOS_VER',
  };

  const estadosHttp: Record<number, string> = {
    200: 'OK',
    201: 'Created',
    400: 'Bad Request',
    401: 'Unauthorized',
    403: 'Forbidden',
    404: 'Not Found',
    409: 'Conflict',
    500: 'Internal Server Error',
  };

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

  const casos: CasoServicio[] = [
    {
      nombre: 'crearRol',
      ejecutar: (servicio) => servicio.crearRol(crearRolMock),
      metodo: 'POST',
      url: apiUrl,
      body: crearRolMock,
      respuesta: rolCreadoMock,
      estadoExitoso: 201,
      errores: [400, 401, 403, 409, 500],
    },
    {
      nombre: 'actualizarRol',
      ejecutar: (servicio) =>
        servicio.actualizarRol(8, actualizarRolMock),
      metodo: 'PUT',
      url: `${apiUrl}/8`,
      body: actualizarRolMock,
      respuesta: rolActualizadoMock,
      estadoExitoso: 200,
      errores: [400, 401, 403, 404, 409, 500],
    },
    {
      nombre: 'activarRol',
      ejecutar: (servicio) => servicio.activarRol(7),
      metodo: 'PATCH',
      url: `${apiUrl}/7/activar`,
      body: null,
      respuesta: rolActivadoMock,
      estadoExitoso: 200,
      errores: [400, 401, 403, 404, 409, 500],
    },
    {
      nombre: 'desactivarRol',
      ejecutar: (servicio) => servicio.desactivarRol(2),
      metodo: 'PATCH',
      url: `${apiUrl}/2/desactivar`,
      body: null,
      respuesta: rolDesactivadoMock,
      estadoExitoso: 200,
      errores: [400, 401, 403, 404, 409, 500],
    },
    {
      nombre: 'getPermisosDelRol',
      ejecutar: (servicio) => servicio.getPermisosDelRol(2),
      metodo: 'GET',
      url: `${apiUrl}/2/permisos`,
      body: null,
      respuesta: rolPermisosMock,
      estadoExitoso: 200,
      errores: [400, 401, 403, 404, 500],
    },
    {
      nombre: 'asignarPermiso',
      ejecutar: (servicio) => servicio.asignarPermiso(2, 1),
      metodo: 'POST',
      url: `${apiUrl}/2/permisos/1`,
      body: null,
      respuesta: permisoAsignadoMock,
      estadoExitoso: 201,
      errores: [400, 401, 403, 404, 409, 500],
    },
    {
      nombre: 'quitarPermiso',
      ejecutar: (servicio) => servicio.quitarPermiso(2, 1),
      metodo: 'DELETE',
      url: `${apiUrl}/2/permisos/1`,
      body: null,
      respuesta: permisoQuitadoMock,
      estadoExitoso: 200,
      errores: [400, 401, 403, 404, 409, 500],
    },
  ];

  describe.each(casos)('$nombre', (caso) => {
    it('debería ejecutar correctamente la solicitud HTTP', () => {
      let resultado: unknown;

      caso.ejecutar(service).subscribe((respuesta) => {
        resultado = respuesta;
      });

      const req = httpMock.expectOne(caso.url);

      expect(req.request.method).toBe(caso.metodo);
      expect(req.request.body).toEqual(caso.body);
      expect(req.request.params.keys()).toEqual([]);

      req.flush(caso.respuesta as object, {
        status: caso.estadoExitoso,
        statusText: estadosHttp[caso.estadoExitoso],
      });

      expect(resultado).toEqual(caso.respuesta);
    });

    it.each(caso.errores)(
      'debería propagar el error HTTP %i',
      (status) => {
        let errorRecibido = false;

        const mensaje = `Error HTTP ${status}`;

        caso.ejecutar(service).subscribe({
          next: () => {
            throw new Error(`Se esperaba un error ${status}`);
          },
          error: (error) => {
            errorRecibido = true;

            expect(error.status).toBe(status);
            expect(error.error).toBe(mensaje);
          },
        });

        const req = httpMock.expectOne(caso.url);

        expect(req.request.method).toBe(caso.metodo);
        expect(req.request.body).toEqual(caso.body);

        req.flush(mensaje, {
          status,
          statusText: estadosHttp[status],
        });

        expect(errorRecibido).toBe(true);
      },
    );
  });
});