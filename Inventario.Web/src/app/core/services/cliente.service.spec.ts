import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ClienteService } from './cliente.service';
import { environment } from '../../../environments/environment';
import {
  Cliente,
  CrearClienteDto,
  ClienteRespuesta,
  ClienteEstadoRespuesta,
} from '../../models/cliente.model';

describe('ClienteService', () => {
  let service: ClienteService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiUrl}/clientes`;

  const cliente: Cliente = {
    id: 1,
    nombreRazonSocial: 'Juan Pérez',
    tipoDocumento: 'DNI',
    numeroDocumento: '30123456',
    email: 'juan@example.com',
    telefono: '3511234567',
    direccion: 'Córdoba, Argentina',
    activo: true,
    fechaCreacion: '2026-12-03T12:00:00Z',
  };

  const datos: CrearClienteDto = {
    nombreRazonSocial: cliente.nombreRazonSocial,
    tipoDocumento: cliente.tipoDocumento,
    numeroDocumento: cliente.numeroDocumento,
    email: cliente.email,
    telefono: cliente.telefono,
    direccion: cliente.direccion,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(ClienteService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('debe crear el servicio', () => {
    expect(service).toBeTruthy();
  });

  it('debe obtener todos los clientes', () => {
    service.getClientes().subscribe((respuesta) => {
      expect(respuesta).toEqual([cliente]);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('GET');

    req.flush([cliente]);
  });

  it('debe filtrar clientes activos', () => {
    service.getClientes({ activo: true }).subscribe((respuesta) => {
      expect(respuesta).toEqual([cliente]);
    });

    const req = httpMock.expectOne(
      (request) =>
        request.url === apiUrl &&
        request.params.get('activo') === 'true',
    );

    expect(req.request.method).toBe('GET');

    req.flush([cliente]);
  });

  it('debe filtrar clientes inactivos', () => {
    const clienteInactivo: Cliente = {
      ...cliente,
      activo: false,
    };

    service.getClientes({ activo: false }).subscribe((respuesta) => {
      expect(respuesta).toEqual([clienteInactivo]);
    });

    const req = httpMock.expectOne(
      (request) =>
        request.url === apiUrl &&
        request.params.get('activo') === 'false',
    );

    expect(req.request.method).toBe('GET');

    req.flush([clienteInactivo]);
  });

  it('debe buscar clientes por nombre o documento', () => {
    service.getClientes({ buscar: 'Juan' }).subscribe((respuesta) => {
      expect(respuesta).toEqual([cliente]);
    });

    const req = httpMock.expectOne(
      (request) =>
        request.url === apiUrl &&
        request.params.get('buscar') === 'Juan',
    );

    expect(req.request.method).toBe('GET');

    req.flush([cliente]);
  });

  it('debe combinar los filtros de estado y búsqueda', () => {
    service
      .getClientes({
        activo: true,
        buscar: 'Juan',
      })
      .subscribe((respuesta) => {
        expect(respuesta).toEqual([cliente]);
      });

    const req = httpMock.expectOne(
      (request) =>
        request.url === apiUrl &&
        request.params.get('activo') === 'true' &&
        request.params.get('buscar') === 'Juan',
    );

    expect(req.request.method).toBe('GET');

    req.flush([cliente]);
  });

  it('debe eliminar espacios de la búsqueda', () => {
    service
      .getClientes({ buscar: '  Juan  ' })
      .subscribe((respuesta) => {
        expect(respuesta).toEqual([cliente]);
      });

    const req = httpMock.expectOne(
      (request) =>
        request.url === apiUrl &&
        request.params.get('buscar') === 'Juan',
    );

    req.flush([cliente]);
  });

  it('debe ignorar una búsqueda vacía', () => {
    service.getClientes({ buscar: '   ' }).subscribe((respuesta) => {
      expect(respuesta).toEqual([cliente]);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.params.has('buscar')).toBe(false);

    req.flush([cliente]);
  });

  it('debe obtener un cliente por ID', () => {
    service.getClientePorId(1).subscribe((respuesta) => {
      expect(respuesta).toEqual(cliente);
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('GET');

    req.flush(cliente);
  });

  it('debe registrar un cliente', () => {
    const respuestaEsperada: ClienteRespuesta = {
      ...cliente,
      mensaje: 'Cliente registrado correctamente.',
    };

    service.crearCliente(datos).subscribe((respuesta) => {
      expect(respuesta).toEqual(respuestaEsperada);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(datos);

    req.flush(respuestaEsperada, {
      status: 201,
      statusText: 'Created',
    });
  });

  it('debe actualizar un cliente', () => {
    const datosActualizados: CrearClienteDto = {
      ...datos,
      nombreRazonSocial: 'Juan Pérez Actualizado',
    };

    const respuestaEsperada: ClienteRespuesta = {
      ...cliente,
      ...datosActualizados,
      mensaje: 'Cliente actualizado correctamente.',
    };

    service
      .actualizarCliente(1, datosActualizados)
      .subscribe((respuesta) => {
        expect(respuesta).toEqual(respuestaEsperada);
      });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(datosActualizados);

    req.flush(respuestaEsperada);
  });

  it('debe activar un cliente', () => {
    const respuestaEsperada: ClienteEstadoRespuesta = {
      mensaje: 'Cliente activado correctamente.',
      clienteId: 1,
      activo: true,
    };

    service.activarCliente(1).subscribe((respuesta) => {
      expect(respuesta).toEqual(respuestaEsperada);
    });

    const req = httpMock.expectOne(`${apiUrl}/1/activar`);

    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toBeNull();

    req.flush(respuestaEsperada);
  });

  it('debe desactivar un cliente', () => {
    const respuestaEsperada: ClienteEstadoRespuesta = {
      mensaje: 'Cliente desactivado correctamente.',
      clienteId: 1,
      activo: false,
    };

    service.desactivarCliente(1).subscribe((respuesta) => {
      expect(respuesta).toEqual(respuestaEsperada);
    });

    const req = httpMock.expectOne(`${apiUrl}/1/desactivar`);

    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toBeNull();

    req.flush(respuestaEsperada);
  });

  it('debe manejar el error 400 por datos inválidos', () => {
    const mensaje = 'El nombre o razón social es obligatorio.';

    service.crearCliente({
      ...datos,
      nombreRazonSocial: '',
    }).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 400');
      },
      error: (error) => {
        expect(error.status).toBe(400);
        expect(error.error).toBe(mensaje);
      },
    });

    const req = httpMock.expectOne(apiUrl);

    req.flush(mensaje, {
      status: 400,
      statusText: 'Bad Request',
    });
  });

  it('debe manejar el error 403 por falta de permisos', () => {
    service.getClientes().subscribe({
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

  it('debe manejar el error 404 cuando el cliente no existe', () => {
    service.getClientePorId(999).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 404');
      },
      error: (error) => {
        expect(error.status).toBe(404);
        expect(error.error).toBe('Cliente no encontrado.');
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/999`);

    req.flush('Cliente no encontrado.', {
      status: 404,
      statusText: 'Not Found',
    });
  });

  it('debe manejar el error 409 por documento duplicado', () => {
    const mensaje =
      'Ya existe un cliente registrado con ese documento.';

    service.crearCliente(datos).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 409');
      },
      error: (error) => {
        expect(error.status).toBe(409);
        expect(error.error).toBe(mensaje);
      },
    });

    const req = httpMock.expectOne(apiUrl);

    req.flush(mensaje, {
      status: 409,
      statusText: 'Conflict',
    });
  });

  it('debe manejar el error 500 del servidor', () => {
    service.getClientes().subscribe({
      next: () => {
        throw new Error('Se esperaba un error 500');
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
});