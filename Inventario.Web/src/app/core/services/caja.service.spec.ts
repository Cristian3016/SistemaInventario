import { TestBed } from '@angular/core/testing';
import {
  HttpErrorResponse,
  provideHttpClient,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { environment } from '../../../environments/environment';
import { CajaService } from './caja.service';

import {
  Caja,
  ResumenCaja,
  AbrirCajaDto,
  AbrirCajaResponse,
  CerrarCajaDto,
  CerrarCajaResponse,
} from '../../models/caja.model';

describe('CajaService', () => {
  let service: CajaService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiUrl}/cajas`;

  const cajaAbierta: Caja = {
    id: 3,
    fechaApertura: '2026-12-10T16:07:47.016291Z',
    fechaCierre: null,
    montoInicial: 50000,
    montoEsperado: null,
    montoReal: null,
    diferencia: null,
    estado: 'Abierta',
    observaciones: 'Apertura de caja',
  };

  const cajaCerrada: Caja = {
    id: 2,
    fechaApertura: '2026-12-09T12:00:00Z',
    fechaCierre: '2026-12-09T21:00:00Z',
    montoInicial: 30000,
    montoEsperado: 45000,
    montoReal: 45000,
    diferencia: 0,
    estado: 'Cerrada',
    observaciones: null,
  };

  const resumenCaja: ResumenCaja = {
    cajaId: 3,
    estado: 'Abierta',
    fechaApertura: cajaAbierta.fechaApertura,
    fechaCierre: null,
    montoInicial: 50000,
    totalCobros: 28400,
    cobrosEfectivo: 10000,
    cobrosElectronicos: 18400,
    totalIngresos: 0,
    totalEgresos: 0,
    efectivoDisponible: 60000,
    montoEsperado: 60000,
    montoReal: null,
    diferencia: null,
    cobrosPorMetodo: [
      {
        metodoPagoId: 1,
        metodoPago: 'Efectivo',
        esEfectivo: true,
        cantidadPagos: 1,
        total: 10000,
      },
      {
        metodoPagoId: 5,
        metodoPago: 'Transferencia bancaria',
        esEfectivo: false,
        cantidadPagos: 1,
        total: 18400,
      },
    ],
  };

  const datosApertura: AbrirCajaDto = {
    montoInicial: 50000,
    observaciones: 'Apertura de caja',
  };

  const respuestaApertura: AbrirCajaResponse = {
    mensaje: 'Caja abierta correctamente.',
    id: 3,
    fechaApertura: cajaAbierta.fechaApertura,
    montoInicial: 50000,
    estado: 'Abierta',
    observaciones: 'Apertura de caja',
  };

  const datosCierre: CerrarCajaDto = {
    montoReal: 60000,
    observaciones: 'Cierre de caja',
  };

  const respuestaCierre: CerrarCajaResponse = {
    mensaje: 'Caja cerrada correctamente.',
    id: 3,
    fechaApertura: cajaAbierta.fechaApertura,
    fechaCierre: '2026-12-10T22:00:00Z',
    montoInicial: 50000,
    cobrosEfectivo: 10000,
    totalIngresos: 0,
    totalEgresos: 0,
    montoEsperado: 60000,
    montoReal: 60000,
    diferencia: 0,
    estado: 'Cerrada',
    observaciones: 'Cierre de caja',
    resultadoArqueo: 'Caja cuadrada',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(CajaService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('debe crear el servicio', () => {
    expect(service).toBeTruthy();
  });

  describe('getCajas', () => {
    it('debe obtener todas las cajas', () => {
      service.getCajas().subscribe(cajas => {
        expect(cajas).toEqual([
          cajaAbierta,
          cajaCerrada,
        ]);
      });

      const req = httpMock.expectOne(apiUrl);

      expect(req.request.method).toBe('GET');

      req.flush([cajaAbierta, cajaCerrada]);
    });

    it('debe devolver una lista vacía', () => {
      service.getCajas().subscribe(cajas => {
        expect(cajas).toEqual([]);
      });

      const req = httpMock.expectOne(apiUrl);

      req.flush([]);
    });

    it('debe obtener cajas abiertas', () => {
      service
        .getCajas({ estado: 'Abierta' })
        .subscribe(cajas => {
          expect(cajas).toEqual([cajaAbierta]);
        });

      const req = httpMock.expectOne(
        `${apiUrl}?estado=Abierta`,
      );

      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('estado'))
        .toBe('Abierta');

      req.flush([cajaAbierta]);
    });

    it('debe obtener cajas cerradas', () => {
      service
        .getCajas({ estado: 'Cerrada' })
        .subscribe(cajas => {
          expect(cajas).toEqual([cajaCerrada]);
        });

      const req = httpMock.expectOne(
        `${apiUrl}?estado=Cerrada`,
      );

      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('estado'))
        .toBe('Cerrada');

      req.flush([cajaCerrada]);
    });

    it('no debe enviar parámetros con filtros vacíos', () => {
      service.getCajas({}).subscribe();

      const req = httpMock.expectOne(apiUrl);

      expect(req.request.params.keys()).toEqual([]);

      req.flush([]);
    });

    it('debe propagar un error 400', () => {
      service.getCajas().subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(400);
        },
      });

      const req = httpMock.expectOne(apiUrl);

      req.flush('Estado no válido.', {
        status: 400,
        statusText: 'Bad Request',
      });
    });

    it('debe propagar un error 401', () => {
      service.getCajas().subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(401);
        },
      });

      const req = httpMock.expectOne(apiUrl);

      req.flush(null, {
        status: 401,
        statusText: 'Unauthorized',
      });
    });

    it('debe propagar un error 403', () => {
      service.getCajas().subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(403);
        },
      });

      const req = httpMock.expectOne(apiUrl);

      req.flush(null, {
        status: 403,
        statusText: 'Forbidden',
      });
    });

    it('debe propagar un error 500', () => {
      service.getCajas().subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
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

  describe('getCajaAbierta', () => {
    it('debe obtener la caja abierta', () => {
      service.getCajaAbierta().subscribe(caja => {
        expect(caja).toEqual(cajaAbierta);
        expect(caja.estado).toBe('Abierta');
      });

      const req = httpMock.expectOne(
        `${apiUrl}/abierta`,
      );

      expect(req.request.method).toBe('GET');

      req.flush(cajaAbierta);
    });

    it('debe propagar un error 404 cuando no existe una caja abierta', () => {
      service.getCajaAbierta().subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(404);
        },
      });

      const req = httpMock.expectOne(
        `${apiUrl}/abierta`,
      );

      req.flush('No hay una caja abierta.', {
        status: 404,
        statusText: 'Not Found',
      });
    });

    it('debe propagar un error 403', () => {
      service.getCajaAbierta().subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(403);
        },
      });

      const req = httpMock.expectOne(
        `${apiUrl}/abierta`,
      );

      req.flush(null, {
        status: 403,
        statusText: 'Forbidden',
      });
    });
  });

  describe('getCajaPorId', () => {
    it('debe obtener una caja abierta por ID', () => {
      service.getCajaPorId(3).subscribe(caja => {
        expect(caja).toEqual(cajaAbierta);
      });

      const req = httpMock.expectOne(
        `${apiUrl}/3`,
      );

      expect(req.request.method).toBe('GET');

      req.flush(cajaAbierta);
    });

    it('debe obtener una caja cerrada por ID', () => {
      service.getCajaPorId(2).subscribe(caja => {
        expect(caja).toEqual(cajaCerrada);
      });

      const req = httpMock.expectOne(
        `${apiUrl}/2`,
      );

      expect(req.request.method).toBe('GET');

      req.flush(cajaCerrada);
    });

    it('debe propagar un error 400 para un ID inválido', () => {
      service.getCajaPorId(0).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(400);
        },
      });

      const req = httpMock.expectOne(
        `${apiUrl}/0`,
      );

      req.flush('ID no válido.', {
        status: 400,
        statusText: 'Bad Request',
      });
    });

    it('debe propagar un error 404 para una caja inexistente', () => {
      service.getCajaPorId(999).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(404);
        },
      });

      const req = httpMock.expectOne(
        `${apiUrl}/999`,
      );

      req.flush('Caja no encontrada.', {
        status: 404,
        statusText: 'Not Found',
      });
    });
  });

  describe('getResumenCaja', () => {
    it('debe obtener el resumen de una caja', () => {
      service.getResumenCaja(3).subscribe(resumen => {
        expect(resumen).toEqual(resumenCaja);
      });

      const req = httpMock.expectOne(
        `${apiUrl}/3/resumen`,
      );

      expect(req.request.method).toBe('GET');

      req.flush(resumenCaja);
    });

    it('debe devolver los importes del resumen correctamente', () => {
      service.getResumenCaja(3).subscribe(resumen => {
        expect(resumen.montoInicial).toBe(50000);
        expect(resumen.totalCobros).toBe(28400);
        expect(resumen.cobrosEfectivo).toBe(10000);
        expect(resumen.cobrosElectronicos).toBe(18400);
        expect(resumen.efectivoDisponible).toBe(60000);
        expect(resumen.montoEsperado).toBe(60000);
      });

      const req = httpMock.expectOne(
        `${apiUrl}/3/resumen`,
      );

      req.flush(resumenCaja);
    });

    it('debe devolver los cobros por método de pago', () => {
      service.getResumenCaja(3).subscribe(resumen => {
        expect(resumen.cobrosPorMetodo.length).toBe(2);
        expect(resumen.cobrosPorMetodo[0].esEfectivo)
          .toBe(true);
        expect(resumen.cobrosPorMetodo[1].esEfectivo)
          .toBe(false);
      });

      const req = httpMock.expectOne(
        `${apiUrl}/3/resumen`,
      );

      req.flush(resumenCaja);
    });

    it('debe obtener el resumen sin cobros', () => {
      const resumenSinCobros: ResumenCaja = {
        ...resumenCaja,
        totalCobros: 0,
        cobrosEfectivo: 0,
        cobrosElectronicos: 0,
        efectivoDisponible: 50000,
        montoEsperado: 50000,
        cobrosPorMetodo: [],
      };

      service.getResumenCaja(3).subscribe(resumen => {
        expect(resumen).toEqual(resumenSinCobros);
        expect(resumen.cobrosPorMetodo).toEqual([]);
      });

      const req = httpMock.expectOne(
        `${apiUrl}/3/resumen`,
      );

      req.flush(resumenSinCobros);
    });

    it('debe propagar un error 404', () => {
      service.getResumenCaja(999).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(404);
        },
      });

      const req = httpMock.expectOne(
        `${apiUrl}/999/resumen`,
      );

      req.flush('Caja no encontrada.', {
        status: 404,
        statusText: 'Not Found',
      });
    });
  });

  describe('abrirCaja', () => {
    it('debe abrir una caja correctamente', () => {
      service.abrirCaja(datosApertura).subscribe(respuesta => {
        expect(respuesta).toEqual(respuestaApertura);
      });

      const req = httpMock.expectOne(
        `${apiUrl}/abrir`,
      );

      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(datosApertura);

      req.flush(respuestaApertura, {
        status: 201,
        statusText: 'Created',
      });
    });

    it('debe permitir enviar un monto inicial de cero', () => {
      const datos: AbrirCajaDto = {
        montoInicial: 0,
        observaciones: null,
      };

      service.abrirCaja(datos).subscribe(respuesta => {
        expect(respuesta.montoInicial).toBe(0);
      });

      const req = httpMock.expectOne(
        `${apiUrl}/abrir`,
      );

      expect(req.request.body).toEqual(datos);

      req.flush({
        ...respuestaApertura,
        montoInicial: 0,
        observaciones: null,
      });
    });

    it('debe permitir observaciones nulas', () => {
      const datos: AbrirCajaDto = {
        montoInicial: 50000,
        observaciones: null,
      };

      service.abrirCaja(datos).subscribe(respuesta => {
        expect(respuesta.observaciones).toBeNull();
      });

      const req = httpMock.expectOne(
        `${apiUrl}/abrir`,
      );

      expect(req.request.body.observaciones).toBeNull();

      req.flush({
        ...respuestaApertura,
        observaciones: null,
      });
    });

    it('debe enviar correctamente un monto con decimales', () => {
      const datos: AbrirCajaDto = {
        montoInicial: 1500.75,
        observaciones: null,
      };

      service.abrirCaja(datos).subscribe(respuesta => {
        expect(respuesta.montoInicial).toBe(1500.75);
      });

      const req = httpMock.expectOne(
        `${apiUrl}/abrir`,
      );

      expect(req.request.body.montoInicial).toBe(1500.75);

      req.flush({
        ...respuestaApertura,
        montoInicial: 1500.75,
        observaciones: null,
      });
    });

    it('debe propagar un error 400', () => {
      service.abrirCaja({
        montoInicial: -1000,
        observaciones: null,
      }).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(400);
        },
      });

      const req = httpMock.expectOne(
        `${apiUrl}/abrir`,
      );

      req.flush('Monto inicial no válido.', {
        status: 400,
        statusText: 'Bad Request',
      });
    });

    it('debe propagar un error 409 cuando ya existe una caja abierta', () => {
      service.abrirCaja(datosApertura).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(409);
        },
      });

      const req = httpMock.expectOne(
        `${apiUrl}/abrir`,
      );

      req.flush('Ya existe una caja abierta.', {
        status: 409,
        statusText: 'Conflict',
      });
    });

    it('debe propagar un error 403', () => {
      service.abrirCaja(datosApertura).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(403);
        },
      });

      const req = httpMock.expectOne(
        `${apiUrl}/abrir`,
      );

      req.flush(null, {
        status: 403,
        statusText: 'Forbidden',
      });
    });
  });

  describe('cerrarCaja', () => {
    it('debe cerrar una caja correctamente', () => {
      service
        .cerrarCaja(3, datosCierre)
        .subscribe(respuesta => {
          expect(respuesta).toEqual(respuestaCierre);
        });

      const req = httpMock.expectOne(
        `${apiUrl}/3/cerrar`,
      );

      expect(req.request.method).toBe('PATCH');
      expect(req.request.body).toEqual(datosCierre);

      req.flush(respuestaCierre);
    });

    it('debe devolver una caja cuadrada', () => {
      service
        .cerrarCaja(3, datosCierre)
        .subscribe(respuesta => {
          expect(respuesta.diferencia).toBe(0);
          expect(respuesta.resultadoArqueo)
            .toBe('Caja cuadrada');
        });

      const req = httpMock.expectOne(
        `${apiUrl}/3/cerrar`,
      );

      req.flush(respuestaCierre);
    });

    it('debe devolver un sobrante de efectivo', () => {
      service.cerrarCaja(3, {
        montoReal: 60500,
        observaciones: null,
      }).subscribe(respuesta => {
        expect(respuesta.diferencia).toBe(500);
        expect(respuesta.resultadoArqueo).toBe('Sobrante');
      });

      const req = httpMock.expectOne(
        `${apiUrl}/3/cerrar`,
      );

      expect(req.request.body.montoReal).toBe(60500);

      req.flush({
        ...respuestaCierre,
        montoReal: 60500,
        diferencia: 500,
        resultadoArqueo: 'Sobrante',
      });
    });

    it('debe devolver un faltante de efectivo', () => {
      service.cerrarCaja(3, {
        montoReal: 59500,
        observaciones: null,
      }).subscribe(respuesta => {
        expect(respuesta.diferencia).toBe(-500);
        expect(respuesta.resultadoArqueo).toBe('Faltante');
      });

      const req = httpMock.expectOne(
        `${apiUrl}/3/cerrar`,
      );

      expect(req.request.body.montoReal).toBe(59500);

      req.flush({
        ...respuestaCierre,
        montoReal: 59500,
        diferencia: -500,
        resultadoArqueo: 'Faltante',
      });
    });

    it('debe permitir enviar un monto real de cero', () => {
      service.cerrarCaja(3, {
        montoReal: 0,
        observaciones: null,
      }).subscribe(respuesta => {
        expect(respuesta.montoReal).toBe(0);
      });

      const req = httpMock.expectOne(
        `${apiUrl}/3/cerrar`,
      );

      expect(req.request.body.montoReal).toBe(0);

      req.flush({
        ...respuestaCierre,
        montoReal: 0,
        diferencia: -60000,
        resultadoArqueo: 'Faltante',
      });
    });

    it('debe permitir observaciones nulas', () => {
      service.cerrarCaja(3, {
        montoReal: 60000,
        observaciones: null,
      }).subscribe();

      const req = httpMock.expectOne(
        `${apiUrl}/3/cerrar`,
      );

      expect(req.request.body.observaciones).toBeNull();

      req.flush(respuestaCierre);
    });

    it('debe propagar un error 400', () => {
      service.cerrarCaja(3, {
        montoReal: -500,
        observaciones: null,
      }).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(400);
        },
      });

      const req = httpMock.expectOne(
        `${apiUrl}/3/cerrar`,
      );

      req.flush('Monto real no válido.', {
        status: 400,
        statusText: 'Bad Request',
      });
    });

    it('debe propagar un error 404', () => {
      service.cerrarCaja(999, datosCierre).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(404);
        },
      });

      const req = httpMock.expectOne(
        `${apiUrl}/999/cerrar`,
      );

      req.flush('Caja no encontrada.', {
        status: 404,
        statusText: 'Not Found',
      });
    });

    it('debe propagar un error 409 para una caja cerrada', () => {
      service.cerrarCaja(2, datosCierre).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(409);
        },
      });

      const req = httpMock.expectOne(
        `${apiUrl}/2/cerrar`,
      );

      req.flush('La caja ya está cerrada.', {
        status: 409,
        statusText: 'Conflict',
      });
    });

    it('debe propagar un error 500', () => {
      service.cerrarCaja(3, datosCierre).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(500);
        },
      });

      const req = httpMock.expectOne(
        `${apiUrl}/3/cerrar`,
      );

      req.flush(null, {
        status: 500,
        statusText: 'Internal Server Error',
      });
    });
  });

  describe('Errores de conexión', () => {
    it('debe propagar un error de red', () => {
      service.getCajas().subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(0);
        },
      });

      const req = httpMock.expectOne(apiUrl);

      req.error(new ProgressEvent('error'));
    });

    it('debe propagar un error 429', () => {
      service.getCajas().subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(429);
        },
      });

      const req = httpMock.expectOne(apiUrl);

      req.flush(null, {
        status: 429,
        statusText: 'Too Many Requests',
      });
    });
  });
});