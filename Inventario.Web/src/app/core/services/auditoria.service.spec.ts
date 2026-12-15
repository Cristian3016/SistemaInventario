import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { environment } from '../../../environments/environment';
import {
  Auditoria,
  AuditoriaFiltros,
  AuditoriaRespuesta,
} from '../../models/auditoria.model';
import { AuditoriaService } from './auditoria.service';

interface CasoFiltro {
  nombre: string;
  filtros: AuditoriaFiltros;
  parametros: Record<string, string>;
}

describe('AuditoriaService', () => {
  let service: AuditoriaService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiUrl}/auditoria`;

  const auditoria: Auditoria = {
    id: 1,
    usuarioId: 2,
    accion: 'CREAR',
    entidad: 'Producto',
    entidadId: '32',
    descripcion: 'Producto creado correctamente.',
    fechaUtc: '2026-12-15T18:00:00Z',
  };

  const auditoriaSinUsuario: Auditoria = {
    id: 2,
    usuarioId: null,
    accion: 'SISTEMA',
    entidad: 'Sistema',
    entidadId: null,
    descripcion: null,
    fechaUtc: '2026-12-15T18:05:00Z',
  };

  const respuesta: AuditoriaRespuesta = {
    pagina: 1,
    tamanoPagina: 20,
    totalRegistros: 1,
    totalPaginas: 1,
    tienePaginaAnterior: false,
    tienePaginaSiguiente: false,
    registros: [auditoria],
  };

  const respuestaVacia: AuditoriaRespuesta = {
    pagina: 1,
    tamanoPagina: 20,
    totalRegistros: 0,
    totalPaginas: 0,
    tienePaginaAnterior: false,
    tienePaginaSiguiente: false,
    registros: [],
  };

  const casosFiltros: CasoFiltro[] = [
    {
      nombre: 'sin filtros',
      filtros: {},
      parametros: {},
    },
    {
      nombre: 'por usuario',
      filtros: { usuarioId: 2 },
      parametros: { usuarioId: '2' },
    },
    {
      nombre: 'por acción',
      filtros: { accion: 'CREAR' },
      parametros: { accion: 'CREAR' },
    },
    {
      nombre: 'por entidad',
      filtros: { entidad: 'Producto' },
      parametros: { entidad: 'Producto' },
    },
    {
      nombre: 'por identificador de entidad',
      filtros: { entidadId: '32' },
      parametros: { entidadId: '32' },
    },
    {
      nombre: 'por identificador alfanumérico',
      filtros: { entidadId: 'ABC-123' },
      parametros: { entidadId: 'ABC-123' },
    },
    {
      nombre: 'por fecha desde',
      filtros: { desde: '2026-12-01T00:00:00Z' },
      parametros: { desde: '2026-12-01T00:00:00Z' },
    },
    {
      nombre: 'por fecha hasta',
      filtros: { hasta: '2026-12-16T00:00:00Z' },
      parametros: { hasta: '2026-12-16T00:00:00Z' },
    },
    {
      nombre: 'por intervalo de fechas',
      filtros: {
        desde: '2026-12-01T00:00:00Z',
        hasta: '2026-12-16T00:00:00Z',
      },
      parametros: {
        desde: '2026-12-01T00:00:00Z',
        hasta: '2026-12-16T00:00:00Z',
      },
    },
    {
      nombre: 'con acción en minúsculas',
      filtros: { accion: 'crear' },
      parametros: { accion: 'CREAR' },
    },
    {
      nombre: 'con espacios en la acción',
      filtros: { accion: '  actualizar  ' },
      parametros: { accion: 'ACTUALIZAR' },
    },
    {
      nombre: 'con espacios en la entidad',
      filtros: { entidad: '  Producto  ' },
      parametros: { entidad: 'Producto' },
    },
    {
      nombre: 'con espacios en el identificador',
      filtros: { entidadId: '  32  ' },
      parametros: { entidadId: '32' },
    },
    {
      nombre: 'con espacios en la fecha desde',
      filtros: { desde: '  2026-12-01T00:00:00Z  ' },
      parametros: { desde: '2026-12-01T00:00:00Z' },
    },
    {
      nombre: 'con espacios en la fecha hasta',
      filtros: { hasta: '  2026-12-16T00:00:00Z  ' },
      parametros: { hasta: '2026-12-16T00:00:00Z' },
    },
    {
      nombre: 'con cadenas vacías',
      filtros: {
        accion: '',
        entidad: '',
        entidadId: '',
        desde: '',
        hasta: '',
      },
      parametros: {},
    },
    {
      nombre: 'con cadenas compuestas solamente por espacios',
      filtros: {
        accion: '   ',
        entidad: '   ',
        entidadId: '   ',
        desde: '   ',
        hasta: '   ',
      },
      parametros: {},
    },
    {
      nombre: 'con página personalizada',
      filtros: { pagina: 3 },
      parametros: { pagina: '3' },
    },
    {
      nombre: 'con tamaño de página personalizado',
      filtros: { tamanoPagina: 50 },
      parametros: { tamanoPagina: '50' },
    },
    {
      nombre: 'con tamaño máximo de página',
      filtros: { tamanoPagina: 100 },
      parametros: { tamanoPagina: '100' },
    },
    {
      nombre: 'con tamaño mínimo de página',
      filtros: { tamanoPagina: 1 },
      parametros: { tamanoPagina: '1' },
    },
    {
      nombre: 'con paginación personalizada',
      filtros: {
        pagina: 4,
        tamanoPagina: 25,
      },
      parametros: {
        pagina: '4',
        tamanoPagina: '25',
      },
    },
    {
      nombre: 'con todos los filtros',
      filtros: {
        usuarioId: 2,
        accion: 'crear',
        entidad: 'Producto',
        entidadId: '32',
        desde: '2026-12-01T00:00:00Z',
        hasta: '2026-12-16T00:00:00Z',
        pagina: 2,
        tamanoPagina: 50,
      },
      parametros: {
        usuarioId: '2',
        accion: 'CREAR',
        entidad: 'Producto',
        entidadId: '32',
        desde: '2026-12-01T00:00:00Z',
        hasta: '2026-12-16T00:00:00Z',
        pagina: '2',
        tamanoPagina: '50',
      },
    },
    {
      nombre: 'con usuario igual a cero',
      filtros: { usuarioId: 0 },
      parametros: { usuarioId: '0' },
    },
    {
      nombre: 'con página igual a cero',
      filtros: { pagina: 0 },
      parametros: { pagina: '0' },
    },
    {
      nombre: 'con tamaño de página igual a cero',
      filtros: { tamanoPagina: 0 },
      parametros: { tamanoPagina: '0' },
    },
    {
      nombre: 'con identificador que contiene caracteres especiales',
      filtros: { entidadId: 'ABC/123 & XYZ' },
      parametros: { entidadId: 'ABC/123 & XYZ' },
    },
    {
      nombre: 'con fecha que contiene desplazamiento horario',
      filtros: {
        desde: '2026-12-15T00:00:00-03:00',
      },
      parametros: {
        desde: '2026-12-15T00:00:00-03:00',
      },
    },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(AuditoriaService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('debería crear el servicio', () => {
    expect(service).toBeTruthy();
  });

  it('debería consultar las auditorías sin proporcionar filtros', () => {
    const next = vi.fn();

    service.getAuditorias().subscribe(next);

    const request = httpMock.expectOne(
      req => req.url === apiUrl,
    );

    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('pagina')).toBe('1');
    expect(request.request.params.get('tamanoPagina')).toBe('20');
    expect(request.request.body).toBeNull();

    request.flush(respuesta);

    expect(next).toHaveBeenCalledOnce();
    expect(next).toHaveBeenCalledWith(respuesta);
  });

  for (const caso of casosFiltros) {
    it(`debería consultar auditorías ${caso.nombre}`, () => {
      const next = vi.fn();

      service.getAuditorias(caso.filtros).subscribe(next);

      const request = httpMock.expectOne(
        req => req.url === apiUrl,
      );

      const parametrosEsperados = {
        pagina: '1',
        tamanoPagina: '20',
        ...caso.parametros,
      };

      expect(request.request.method).toBe('GET');
      expect(request.request.body).toBeNull();

      expect(request.request.params.keys().sort()).toEqual(
        Object.keys(parametrosEsperados).sort(),
      );

      for (const [clave, valor] of Object.entries(
        parametrosEsperados,
      )) {
        expect(request.request.params.getAll(clave)).toEqual([
          valor,
        ]);
      }

      request.flush(respuesta);

      expect(next).toHaveBeenCalledOnce();
      expect(next).toHaveBeenCalledWith(respuesta);
    });
  }

  it('debería devolver una respuesta sin registros', () => {
    const next = vi.fn();

    service.getAuditorias().subscribe(next);

    const request = httpMock.expectOne(
      req => req.url === apiUrl,
    );

    request.flush(respuestaVacia);

    expect(next).toHaveBeenCalledWith(respuestaVacia);
  });

  it('debería admitir registros con campos nulos', () => {
    const respuestaConNulos: AuditoriaRespuesta = {
      ...respuesta,
      registros: [auditoriaSinUsuario],
    };

    const next = vi.fn();

    service.getAuditorias().subscribe(next);

    const request = httpMock.expectOne(
      req => req.url === apiUrl,
    );

    request.flush(respuestaConNulos);

    expect(next).toHaveBeenCalledWith(respuestaConNulos);
  });

  it('debería devolver múltiples registros', () => {
    const respuestaMultiple: AuditoriaRespuesta = {
      ...respuesta,
      totalRegistros: 2,
      registros: [auditoriaSinUsuario, auditoria],
    };

    const next = vi.fn();

    service.getAuditorias().subscribe(next);

    const request = httpMock.expectOne(
      req => req.url === apiUrl,
    );

    request.flush(respuestaMultiple);

    expect(next).toHaveBeenCalledWith(respuestaMultiple);
  });

  it('debería conservar el orden recibido desde el backend', () => {
    const registros = [auditoriaSinUsuario, auditoria];

    service.getAuditorias().subscribe(resultado => {
      expect(resultado.registros).toEqual(registros);
    });

    const request = httpMock.expectOne(
      req => req.url === apiUrl,
    );

    request.flush({
      ...respuesta,
      totalRegistros: 2,
      registros,
    });
  });

  it('debería conservar la información de paginación', () => {
    const respuestaPaginada: AuditoriaRespuesta = {
      pagina: 2,
      tamanoPagina: 20,
      totalRegistros: 65,
      totalPaginas: 4,
      tienePaginaAnterior: true,
      tienePaginaSiguiente: true,
      registros: [auditoria],
    };

    const next = vi.fn();

    service.getAuditorias({ pagina: 2 }).subscribe(next);

    const request = httpMock.expectOne(
      req => req.url === apiUrl,
    );

    request.flush(respuestaPaginada);

    expect(next).toHaveBeenCalledWith(respuestaPaginada);
  });

  it('debería admitir una página posterior a la última', () => {
    const respuestaFueraDeRango: AuditoriaRespuesta = {
      pagina: 5,
      tamanoPagina: 20,
      totalRegistros: 21,
      totalPaginas: 2,
      tienePaginaAnterior: true,
      tienePaginaSiguiente: false,
      registros: [],
    };

    const next = vi.fn();

    service.getAuditorias({ pagina: 5 }).subscribe(next);

    const request = httpMock.expectOne(
      req => req.url === apiUrl,
    );

    request.flush(respuestaFueraDeRango);

    expect(next).toHaveBeenCalledWith(respuestaFueraDeRango);
  });

  it('no debería modificar los filtros originales', () => {
    const filtros: AuditoriaFiltros = {
      accion: '  crear  ',
      entidad: '  Producto  ',
      entidadId: '  32  ',
      pagina: 2,
      tamanoPagina: 50,
    };

    const filtrosOriginales = { ...filtros };

    service.getAuditorias(filtros).subscribe();

    const request = httpMock.expectOne(
      req => req.url === apiUrl,
    );

    request.flush(respuesta);

    expect(filtros).toEqual(filtrosOriginales);
  });

  it('debería mantener independientes las consultas consecutivas', () => {
    service.getAuditorias({
      usuarioId: 2,
      accion: 'CREAR',
    }).subscribe();

    const primeraSolicitud = httpMock.expectOne(
      req => req.url === apiUrl,
    );

    expect(
      primeraSolicitud.request.params.get('usuarioId'),
    ).toBe('2');

    expect(
      primeraSolicitud.request.params.get('accion'),
    ).toBe('CREAR');

    primeraSolicitud.flush(respuesta);

    service.getAuditorias().subscribe();

    const segundaSolicitud = httpMock.expectOne(
      req => req.url === apiUrl,
    );

    expect(
      segundaSolicitud.request.params.has('usuarioId'),
    ).toBe(false);

    expect(
      segundaSolicitud.request.params.has('accion'),
    ).toBe(false);

    segundaSolicitud.flush(respuesta);
  });

  const casosErrores = [
    {
      status: 400,
      statusText: 'Bad Request',
      mensaje: 'Filtros inválidos.',
    },
    {
      status: 401,
      statusText: 'Unauthorized',
      mensaje: 'Sesión no autorizada.',
    },
    {
      status: 403,
      statusText: 'Forbidden',
      mensaje: 'Acceso denegado.',
    },
    {
      status: 404,
      statusText: 'Not Found',
      mensaje: 'Recurso no encontrado.',
    },
    {
      status: 429,
      statusText: 'Too Many Requests',
      mensaje: 'Demasiadas solicitudes.',
    },
    {
      status: 500,
      statusText: 'Internal Server Error',
      mensaje: 'Error interno del servidor.',
    },
    {
      status: 503,
      statusText: 'Service Unavailable',
      mensaje: 'Servicio no disponible.',
    },
  ];

  for (const caso of casosErrores) {
    it(`debería propagar el error HTTP ${caso.status}`, () => {
      const next = vi.fn();
      const error = vi.fn();

      service.getAuditorias().subscribe({
        next,
        error,
      });

      const request = httpMock.expectOne(
        req => req.url === apiUrl,
      );

      request.flush(caso.mensaje, {
        status: caso.status,
        statusText: caso.statusText,
      });

      expect(next).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledOnce();

      expect(error).toHaveBeenCalledWith(
        expect.objectContaining({
          status: caso.status,
          error: caso.mensaje,
        }),
      );
    });
  }

  it('debería propagar un error de conexión', () => {
    const next = vi.fn();
    const error = vi.fn();

    service.getAuditorias().subscribe({
      next,
      error,
    });

    const request = httpMock.expectOne(
      req => req.url === apiUrl,
    );

    request.error(new ProgressEvent('error'));

    expect(next).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledOnce();

    expect(error).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 0,
      }),
    );
  });
});