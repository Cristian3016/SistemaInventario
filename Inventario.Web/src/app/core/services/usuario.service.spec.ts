import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { environment } from '../../../environments/environment';
import {
  ActualizarUsuarioDto,
  AsignarRolUsuarioResponse,
  CambiarPasswordDto,
  CambiarPasswordResponse,
  CrearUsuarioDto,
  QuitarRolUsuarioResponse,
  Usuario,
  UsuarioEstadoResponse,
  UsuarioPermisosResponse,
  UsuarioResponse,
  UsuarioRolesResponse,
} from '../../models/usuario.model';
import { UsuarioService } from './usuario.service';

describe('UsuarioService', () => {
  let service: UsuarioService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiUrl}/usuarios`;

  const usuarioMock: Usuario = {
    id: 4,
    nombre: 'Empleado',
    apellido: 'Prueba',
    nombreUsuario: 'empleado.prueba',
    email: 'empleado.prueba@example.com',
    activo: true,
    fechaCreacion: '2026-12-14T14:07:30Z',
    ultimoAcceso: null,
  };

  const usuarioInactivoMock: Usuario = {
    id: 5,
    nombre: 'Usuario',
    apellido: 'Inactivo',
    nombreUsuario: 'usuario.inactivo',
    email: 'inactivo@example.com',
    activo: false,
    fechaCreacion: '2026-12-14T15:00:00Z',
    ultimoAcceso: null,
  };

  const crearUsuarioDto: CrearUsuarioDto = {
    nombre: 'Empleado',
    apellido: 'Prueba',
    nombreUsuario: 'empleado.prueba',
    email: 'empleado.prueba@example.com',
    password: 'EmpleadoPrueba2026!',
  };

  const actualizarUsuarioDto: ActualizarUsuarioDto = {
    nombre: 'Empleado Actualizado',
    apellido: 'Prueba',
    nombreUsuario: 'empleado.prueba',
    email: 'empleado.actualizado@example.com',
  };

  const cambiarPasswordDto: CambiarPasswordDto = {
    passwordActual: 'EmpleadoPrueba2026!',
    passwordNueva: 'NuevaPassword2026!',
    confirmarPassword: 'NuevaPassword2026!',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        UsuarioService,
      ],
    });

    service = TestBed.inject(UsuarioService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('debería crear el servicio', () => {
    expect(service).toBeTruthy();
  });

  describe('getUsuarios', () => {
    it('debería obtener todos los usuarios', () => {
      const usuarios = [usuarioMock, usuarioInactivoMock];

      service.getUsuarios().subscribe((respuesta) => {
        expect(respuesta).toEqual(usuarios);
        expect(respuesta.length).toBe(2);
      });

      const req = httpMock.expectOne(apiUrl);

      expect(req.request.method).toBe('GET');
      expect(req.request.params.keys()).toEqual([]);

      req.flush(usuarios);
    });

    it('debería obtener usuarios activos', () => {
      service.getUsuarios({ activo: true }).subscribe((respuesta) => {
        expect(respuesta).toEqual([usuarioMock]);
      });

      const req = httpMock.expectOne(
        (request) => request.url === apiUrl,
      );

      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('activo')).toBe('true');

      req.flush([usuarioMock]);
    });

    it('debería obtener usuarios inactivos', () => {
      service.getUsuarios({ activo: false }).subscribe((respuesta) => {
        expect(respuesta).toEqual([usuarioInactivoMock]);
      });

      const req = httpMock.expectOne(
        (request) => request.url === apiUrl,
      );

      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('activo')).toBe('false');

      req.flush([usuarioInactivoMock]);
    });

    it('debería buscar usuarios por término', () => {
      service.getUsuarios({ buscar: 'empleado' }).subscribe((respuesta) => {
        expect(respuesta).toEqual([usuarioMock]);
      });

      const req = httpMock.expectOne(
        (request) => request.url === apiUrl,
      );

      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('buscar')).toBe('empleado');

      req.flush([usuarioMock]);
    });

    it('debería eliminar espacios alrededor del término de búsqueda', () => {
      service.getUsuarios({ buscar: '  empleado  ' }).subscribe();

      const req = httpMock.expectOne(
        (request) => request.url === apiUrl,
      );

      expect(req.request.params.get('buscar')).toBe('empleado');

      req.flush([usuarioMock]);
    });

    it('debería omitir una búsqueda vacía', () => {
      service.getUsuarios({ buscar: '   ' }).subscribe();

      const req = httpMock.expectOne(apiUrl);

      expect(req.request.params.has('buscar')).toBe(false);

      req.flush([]);
    });

    it('debería combinar filtros de estado y búsqueda', () => {
      service
        .getUsuarios({
          activo: true,
          buscar: 'empleado',
        })
        .subscribe((respuesta) => {
          expect(respuesta).toEqual([usuarioMock]);
        });

      const req = httpMock.expectOne(
        (request) => request.url === apiUrl,
      );

      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('activo')).toBe('true');
      expect(req.request.params.get('buscar')).toBe('empleado');

      req.flush([usuarioMock]);
    });

    it('debería devolver una lista vacía', () => {
      service.getUsuarios().subscribe((respuesta) => {
        expect(respuesta).toEqual([]);
      });

      const req = httpMock.expectOne(apiUrl);

      req.flush([]);
    });

    it('debería propagar un error 403', () => {
      service.getUsuarios().subscribe({
        next: () => {
          throw new Error('Se esperaba un error 403');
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
  });

  describe('getUsuarioPorId', () => {
    it('debería obtener un usuario por su ID', () => {
      service.getUsuarioPorId(4).subscribe((respuesta) => {
        expect(respuesta).toEqual(usuarioMock);
      });

      const req = httpMock.expectOne(`${apiUrl}/4`);

      expect(req.request.method).toBe('GET');

      req.flush(usuarioMock);
    });

    it('debería propagar un error 404', () => {
      service.getUsuarioPorId(999).subscribe({
        next: () => {
          throw new Error('Se esperaba un error 404');
        },
        error: (error) => {
          expect(error.status).toBe(404);
          expect(error.error).toBe('Usuario no encontrado.');
        },
      });

      const req = httpMock.expectOne(`${apiUrl}/999`);

      req.flush('Usuario no encontrado.', {
        status: 404,
        statusText: 'Not Found',
      });
    });
  });

  describe('crearUsuario', () => {
    it('debería crear un usuario correctamente', () => {
      const respuestaMock: UsuarioResponse = {
        mensaje: 'Usuario registrado correctamente.',
        ...usuarioMock,
      };

      service.crearUsuario(crearUsuarioDto).subscribe((respuesta) => {
        expect(respuesta).toEqual(respuestaMock);
      });

      const req = httpMock.expectOne(apiUrl);

      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(crearUsuarioDto);

      req.flush(respuestaMock, {
        status: 201,
        statusText: 'Created',
      });
    });

    it('debería propagar un error 400', () => {
      service.crearUsuario(crearUsuarioDto).subscribe({
        next: () => {
          throw new Error('Se esperaba un error 400');
        },
        error: (error) => {
          expect(error.status).toBe(400);
        },
      });

      const req = httpMock.expectOne(apiUrl);

      req.flush('Los datos del usuario no son válidos.', {
        status: 400,
        statusText: 'Bad Request',
      });
    });

    it('debería propagar un error 403 para usuarios no autorizados', () => {
      service.crearUsuario(crearUsuarioDto).subscribe({
        next: () => {
          throw new Error('Se esperaba un error 403');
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

    it('debería propagar un error 409 por nombre de usuario duplicado', () => {
      service.crearUsuario(crearUsuarioDto).subscribe({
        next: () => {
          throw new Error('Se esperaba un error 409');
        },
        error: (error) => {
          expect(error.status).toBe(409);
          expect(error.error).toBe(
            'El nombre de usuario ya está registrado.',
          );
        },
      });

      const req = httpMock.expectOne(apiUrl);

      req.flush('El nombre de usuario ya está registrado.', {
        status: 409,
        statusText: 'Conflict',
      });
    });

    it('debería propagar un error 409 por correo duplicado', () => {
      service.crearUsuario(crearUsuarioDto).subscribe({
        next: () => {
          throw new Error('Se esperaba un error 409');
        },
        error: (error) => {
          expect(error.status).toBe(409);
          expect(error.error).toBe(
            'El correo electrónico ya está registrado.',
          );
        },
      });

      const req = httpMock.expectOne(apiUrl);

      req.flush('El correo electrónico ya está registrado.', {
        status: 409,
        statusText: 'Conflict',
      });
    });
  });

  describe('actualizarUsuario', () => {
    it('debería actualizar un usuario correctamente', () => {
      const respuestaMock: UsuarioResponse = {
        ...usuarioMock,
        ...actualizarUsuarioDto,
        mensaje: 'Usuario actualizado correctamente.',
      };

      service
        .actualizarUsuario(4, actualizarUsuarioDto)
        .subscribe((respuesta) => {
          expect(respuesta).toEqual(respuestaMock);
        });

      const req = httpMock.expectOne(`${apiUrl}/4`);

      expect(req.request.method).toBe('PUT');
      expect(req.request.body).toEqual(actualizarUsuarioDto);

      req.flush(respuestaMock);
    });

    it('debería propagar un error al actualizar un usuario inactivo', () => {
      service.actualizarUsuario(5, actualizarUsuarioDto).subscribe({
        next: () => {
          throw new Error('Se esperaba un error 409');
        },
        error: (error) => {
          expect(error.status).toBe(409);
          expect(error.error).toBe(
            'No se puede modificar un usuario inactivo.',
          );
        },
      });

      const req = httpMock.expectOne(`${apiUrl}/5`);

      req.flush('No se puede modificar un usuario inactivo.', {
        status: 409,
        statusText: 'Conflict',
      });
    });
  });

  describe('activarUsuario', () => {
    it('debería activar un usuario correctamente', () => {
      const respuestaMock: UsuarioEstadoResponse = {
        mensaje: 'Usuario activado correctamente.',
        id: 5,
        nombreUsuario: 'usuario.inactivo',
        activo: true,
      };

      service.activarUsuario(5).subscribe((respuesta) => {
        expect(respuesta).toEqual(respuestaMock);
        expect(respuesta.activo).toBe(true);
      });

      const req = httpMock.expectOne(`${apiUrl}/5/activar`);

      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toBeNull();

      req.flush(respuestaMock);
    });

    it('debería propagar un error si el usuario ya está activo', () => {
      service.activarUsuario(4).subscribe({
        next: () => {
          throw new Error('Se esperaba un error 409');
        },
        error: (error) => {
          expect(error.status).toBe(409);
        },
      });

      const req = httpMock.expectOne(`${apiUrl}/4/activar`);

      req.flush('El usuario ya se encuentra activado.', {
        status: 409,
        statusText: 'Conflict',
      });
    });
  });

  describe('desactivarUsuario', () => {
    it('debería desactivar un usuario correctamente', () => {
      const respuestaMock: UsuarioEstadoResponse = {
        mensaje: 'Usuario desactivado correctamente.',
        id: 4,
        nombreUsuario: 'empleado.prueba',
        activo: false,
      };

      service.desactivarUsuario(4).subscribe((respuesta) => {
        expect(respuesta).toEqual(respuestaMock);
        expect(respuesta.activo).toBe(false);
      });

      const req = httpMock.expectOne(`${apiUrl}/4/desactivar`);

      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toBeNull();

      req.flush(respuestaMock);
    });

    it('debería propagar un error al desactivar al último administrador', () => {
      service.desactivarUsuario(2).subscribe({
        next: () => {
          throw new Error('Se esperaba un error 409');
        },
        error: (error) => {
          expect(error.status).toBe(409);
          expect(error.error).toBe(
            'No se puede desactivar al último administrador activo.',
          );
        },
      });

      const req = httpMock.expectOne(`${apiUrl}/2/desactivar`);

      req.flush('No se puede desactivar al último administrador activo.', {
        status: 409,
        statusText: 'Conflict',
      });
    });
  });

  describe('cambiarPassword', () => {
    it('debería cambiar la contraseña correctamente', () => {
      const respuestaMock: CambiarPasswordResponse = {
        mensaje:
          'Contraseña actualizada correctamente. Inicie sesión nuevamente.',
        id: 4,
        nombreUsuario: 'empleado.prueba',
      };

      service
        .cambiarPassword(4, cambiarPasswordDto)
        .subscribe((respuesta) => {
          expect(respuesta).toEqual(respuestaMock);
        });

      const req = httpMock.expectOne(`${apiUrl}/4/cambiar-password`);

      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual(cambiarPasswordDto);

      req.flush(respuestaMock);
    });

    it('debería propagar un error por contraseña actual incorrecta', () => {
      service.cambiarPassword(4, cambiarPasswordDto).subscribe({
        next: () => {
          throw new Error('Se esperaba un error 400');
        },
        error: (error) => {
          expect(error.status).toBe(400);
          expect(error.error).toBe('La contraseña actual es incorrecta.');
        },
      });

      const req = httpMock.expectOne(`${apiUrl}/4/cambiar-password`);

      req.flush('La contraseña actual es incorrecta.', {
        status: 400,
        statusText: 'Bad Request',
      });
    });

    it('debería propagar un error al intentar cambiar otra contraseña', () => {
      service.cambiarPassword(2, cambiarPasswordDto).subscribe({
        next: () => {
          throw new Error('Se esperaba un error 403');
        },
        error: (error) => {
          expect(error.status).toBe(403);
        },
      });

      const req = httpMock.expectOne(`${apiUrl}/2/cambiar-password`);

      req.flush(null, {
        status: 403,
        statusText: 'Forbidden',
      });
    });
  });

  describe('getRolesDelUsuario', () => {
    it('debería obtener los roles asignados', () => {
      const respuestaMock: UsuarioRolesResponse = {
        id: 4,
        nombre: 'Empleado',
        apellido: 'Prueba',
        nombreUsuario: 'empleado.prueba',
        activo: true,
        cantidadRoles: 1,
        roles: [
          {
            id: 2,
            nombre: 'Consulta Inventario',
            descripcion: 'Permite consultar el inventario.',
            activo: true,
            fechaAsignacion: '2026-12-14T15:00:00Z',
          },
        ],
      };

      service.getRolesDelUsuario(4).subscribe((respuesta) => {
        expect(respuesta).toEqual(respuestaMock);
        expect(respuesta.cantidadRoles).toBe(1);
      });

      const req = httpMock.expectOne(`${apiUrl}/4/roles`);

      expect(req.request.method).toBe('GET');

      req.flush(respuestaMock);
    });

    it('debería obtener un usuario sin roles asignados', () => {
      const respuestaMock: UsuarioRolesResponse = {
        id: 4,
        nombre: 'Empleado',
        apellido: 'Prueba',
        nombreUsuario: 'empleado.prueba',
        activo: true,
        cantidadRoles: 0,
        roles: [],
      };

      service.getRolesDelUsuario(4).subscribe((respuesta) => {
        expect(respuesta.cantidadRoles).toBe(0);
        expect(respuesta.roles).toEqual([]);
      });

      const req = httpMock.expectOne(`${apiUrl}/4/roles`);

      req.flush(respuestaMock);
    });
  });

  describe('asignarRol', () => {
    it('debería asignar un rol correctamente', () => {
      const respuestaMock: AsignarRolUsuarioResponse = {
        mensaje: 'Rol asignado correctamente.',
        usuarioId: 4,
        nombreUsuario: 'empleado.prueba',
        rolId: 2,
        rol: 'Consulta Inventario',
        fechaAsignacion: '2026-12-14T15:00:00Z',
      };

      service.asignarRol(4, 2).subscribe((respuesta) => {
        expect(respuesta).toEqual(respuestaMock);
      });

      const req = httpMock.expectOne(`${apiUrl}/4/roles/2`);

      expect(req.request.method).toBe('POST');
      expect(req.request.body).toBeNull();

      req.flush(respuestaMock, {
        status: 201,
        statusText: 'Created',
      });
    });

    it('debería propagar un error si el rol ya está asignado', () => {
      service.asignarRol(4, 2).subscribe({
        next: () => {
          throw new Error('Se esperaba un error 409');
        },
        error: (error) => {
          expect(error.status).toBe(409);
        },
      });

      const req = httpMock.expectOne(`${apiUrl}/4/roles/2`);

      req.flush('El usuario ya tiene asignado este rol.', {
        status: 409,
        statusText: 'Conflict',
      });
    });
  });

  describe('quitarRol', () => {
    it('debería quitar un rol correctamente', () => {
      const respuestaMock: QuitarRolUsuarioResponse = {
        mensaje: 'Rol quitado correctamente.',
        usuarioId: 4,
        nombreUsuario: 'empleado.prueba',
        rolId: 2,
        rol: 'Consulta Inventario',
      };

      service.quitarRol(4, 2).subscribe((respuesta) => {
        expect(respuesta).toEqual(respuestaMock);
      });

      const req = httpMock.expectOne(`${apiUrl}/4/roles/2`);

      expect(req.request.method).toBe('DELETE');

      req.flush(respuestaMock);
    });

    it('debería propagar un error al quitar el rol al último administrador', () => {
      service.quitarRol(2, 1).subscribe({
        next: () => {
          throw new Error('Se esperaba un error 409');
        },
        error: (error) => {
          expect(error.status).toBe(409);
          expect(error.error).toBe(
            'No se puede quitar el rol al último administrador activo.',
          );
        },
      });

      const req = httpMock.expectOne(`${apiUrl}/2/roles/1`);

      req.flush(
        'No se puede quitar el rol al último administrador activo.',
        {
          status: 409,
          statusText: 'Conflict',
        },
      );
    });
  });

  describe('getPermisosDelUsuario', () => {
    it('debería obtener los permisos efectivos del usuario', () => {
      const respuestaMock: UsuarioPermisosResponse = {
        id: 4,
        nombre: 'Empleado',
        apellido: 'Prueba',
        nombreUsuario: 'empleado.prueba',
        activo: true,
        cantidadPermisos: 1,
        permisos: [
          {
            id: 1,
            nombre: 'Consultar productos',
            codigo: 'PRODUCTOS_VER',
            descripcion: 'Permite consultar los productos del sistema.',
          },
        ],
      };

      service.getPermisosDelUsuario(4).subscribe((respuesta) => {
        expect(respuesta).toEqual(respuestaMock);
        expect(respuesta.cantidadPermisos).toBe(1);
      });

      const req = httpMock.expectOne(`${apiUrl}/4/permisos`);

      expect(req.request.method).toBe('GET');

      req.flush(respuestaMock);
    });

    it('debería obtener un usuario sin permisos efectivos', () => {
      const respuestaMock: UsuarioPermisosResponse = {
        id: 4,
        nombre: 'Empleado',
        apellido: 'Prueba',
        nombreUsuario: 'empleado.prueba',
        activo: true,
        cantidadPermisos: 0,
        permisos: [],
      };

      service.getPermisosDelUsuario(4).subscribe((respuesta) => {
        expect(respuesta.cantidadPermisos).toBe(0);
        expect(respuesta.permisos).toEqual([]);
      });

      const req = httpMock.expectOne(`${apiUrl}/4/permisos`);

      req.flush(respuestaMock);
    });

    it('debería propagar un error 403', () => {
      service.getPermisosDelUsuario(4).subscribe({
        next: () => {
          throw new Error('Se esperaba un error 403');
        },
        error: (error) => {
          expect(error.status).toBe(403);
        },
      });

      const req = httpMock.expectOne(`${apiUrl}/4/permisos`);

      req.flush(null, {
        status: 403,
        statusText: 'Forbidden',
      });
    });
  });
});