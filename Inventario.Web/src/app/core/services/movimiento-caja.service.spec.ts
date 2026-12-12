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
import { MovimientoCajaService } from './movimiento-caja.service';

import {
  TipoMovimientoCaja,
  MovimientoCaja,
  RegistrarMovimientoCajaDto,
  RegistrarMovimientoCajaResponse,
} from '../../models/movimiento-caja.model';

describe('MovimientoCajaService', () => {
  let service: MovimientoCajaService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiUrl}/cajas`;
  const cajaId = 3;
  const movimientosUrl = `${apiUrl}/${cajaId}/movimientos`;

  const ingreso: MovimientoCaja = {
    id: 1,
    cajaId: 3,
    tipo: TipoMovimientoCaja.Ingreso,
    tipoMovimiento: 'Ingreso',
    monto: 5000,
    concepto: 'Ingreso de efectivo',
    observacion: 'Refuerzo de caja',
    fechaMovimiento: '2026-12-10T17:00:00Z',
  };

  const egreso: MovimientoCaja = {
    id: 2,
    cajaId: 3,
    tipo: TipoMovimientoCaja.Egreso,
    tipoMovimiento: 'Egreso',
    monto: 2000,
    concepto: 'Gastos operativos',
    observacion: null,
    fechaMovimiento: '2026-12-10T18:00:00Z',
  };

  const datosIngreso: RegistrarMovimientoCajaDto = {
    tipo: TipoMovimientoCaja.Ingreso,
    monto: 5000,
    concepto: 'Ingreso de efectivo',
    observacion: 'Refuerzo de caja',
  };

  const datosEgreso: RegistrarMovimientoCajaDto = {
    tipo: TipoMovimientoCaja.Egreso,
    monto: 2000,
    concepto: 'Gastos operativos',
    observacion: null,
  };

  const respuestaIngreso: RegistrarMovimientoCajaResponse = {
    ...ingreso,
    mensaje: 'Movimiento registrado correctamente.',
    efectivoAnterior: 60000,
    efectivoDisponible: 65000,
  };

  const respuestaEgreso: RegistrarMovimientoCajaResponse = {
    ...egreso,
    mensaje: 'Movimiento registrado correctamente.',
    efectivoAnterior: 65000,
    efectivoDisponible: 63000,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(MovimientoCajaService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('debe crear el servicio', () => {
    expect(service).toBeTruthy();
  });

  describe('getMovimientosCaja', () => {
    it('debe obtener todos los movimientos', () => {
      service.getMovimientosCaja(cajaId).subscribe(movimientos => {
        expect(movimientos).toEqual([egreso, ingreso]);
      });

      const req = httpMock.expectOne(movimientosUrl);

      expect(req.request.method).toBe('GET');

      req.flush([egreso, ingreso]);
    });

    it('debe devolver una lista vacía', () => {
      service.getMovimientosCaja(cajaId).subscribe(movimientos => {
        expect(movimientos).toEqual([]);
      });

      const req = httpMock.expectOne(movimientosUrl);

      req.flush([]);
    });

    it('debe filtrar los ingresos', () => {
      service.getMovimientosCaja(cajaId, {
        tipo: TipoMovimientoCaja.Ingreso,
      }).subscribe(movimientos => {
        expect(movimientos).toEqual([ingreso]);
      });

      const req = httpMock.expectOne(
        `${movimientosUrl}?tipo=1`,
      );

      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('tipo')).toBe('1');

      req.flush([ingreso]);
    });

    it('debe filtrar los egresos', () => {
      service.getMovimientosCaja(cajaId, {
        tipo: TipoMovimientoCaja.Egreso,
      }).subscribe(movimientos => {
        expect(movimientos).toEqual([egreso]);
      });

      const req = httpMock.expectOne(
        `${movimientosUrl}?tipo=2`,
      );

      expect(req.request.method).toBe('GET');
      expect(req.request.params.get('tipo')).toBe('2');

      req.flush([egreso]);
    });

    it('no debe enviar parámetros con filtros vacíos', () => {
      service.getMovimientosCaja(cajaId, {}).subscribe();

      const req = httpMock.expectOne(movimientosUrl);

      expect(req.request.params.keys()).toEqual([]);

      req.flush([]);
    });

    it('debe utilizar el ID de la caja solicitada', () => {
      service.getMovimientosCaja(8).subscribe();

      const req = httpMock.expectOne(
        `${apiUrl}/8/movimientos`,
      );

      expect(req.request.method).toBe('GET');

      req.flush([]);
    });

    it('debe conservar los datos de los movimientos', () => {
      service.getMovimientosCaja(cajaId).subscribe(movimientos => {
        expect(movimientos[0].id).toBe(ingreso.id);
        expect(movimientos[0].cajaId).toBe(cajaId);
        expect(movimientos[0].tipo).toBe(TipoMovimientoCaja.Ingreso);
        expect(movimientos[0].tipoMovimiento).toBe('Ingreso');
        expect(movimientos[0].monto).toBe(5000);
        expect(movimientos[0].concepto).toBe(ingreso.concepto);
        expect(movimientos[0].observacion).toBe(ingreso.observacion);
        expect(movimientos[0].fechaMovimiento)
          .toBe(ingreso.fechaMovimiento);
      });

      const req = httpMock.expectOne(movimientosUrl);

      req.flush([ingreso]);
    });

    it('debe conservar una observación nula', () => {
      service.getMovimientosCaja(cajaId).subscribe(movimientos => {
        expect(movimientos[0].observacion).toBeNull();
      });

      const req = httpMock.expectOne(movimientosUrl);

      req.flush([egreso]);
    });

    it('debe propagar un error 400', () => {
      service.getMovimientosCaja(0).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(400);
        },
      });

      const req = httpMock.expectOne(
        `${apiUrl}/0/movimientos`,
      );

      req.flush('El ID de la caja no es válido.', {
        status: 400,
        statusText: 'Bad Request',
      });
    });

    it('debe propagar un error 401', () => {
      service.getMovimientosCaja(cajaId).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(401);
        },
      });

      const req = httpMock.expectOne(movimientosUrl);

      req.flush(null, {
        status: 401,
        statusText: 'Unauthorized',
      });
    });

    it('debe propagar un error 403', () => {
      service.getMovimientosCaja(cajaId).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(403);
        },
      });

      const req = httpMock.expectOne(movimientosUrl);

      req.flush(null, {
        status: 403,
        statusText: 'Forbidden',
      });
    });

    it('debe propagar un error 404', () => {
      service.getMovimientosCaja(999).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(404);
        },
      });

      const req = httpMock.expectOne(
        `${apiUrl}/999/movimientos`,
      );

      req.flush('Caja no encontrada.', {
        status: 404,
        statusText: 'Not Found',
      });
    });

    it('debe propagar un error 429', () => {
      service.getMovimientosCaja(cajaId).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(429);
        },
      });

      const req = httpMock.expectOne(movimientosUrl);

      req.flush(null, {
        status: 429,
        statusText: 'Too Many Requests',
      });
    });

    it('debe propagar un error 500', () => {
      service.getMovimientosCaja(cajaId).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(500);
        },
      });

      const req = httpMock.expectOne(movimientosUrl);

      req.flush(null, {
        status: 500,
        statusText: 'Internal Server Error',
      });
    });

    it('debe propagar un error de conexión', () => {
      service.getMovimientosCaja(cajaId).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(0);
        },
      });

      const req = httpMock.expectOne(movimientosUrl);

      req.error(new ProgressEvent('error'));
    });
  });

  describe('registrarMovimiento', () => {
    it('debe registrar un ingreso correctamente', () => {
      service.registrarMovimiento(
        cajaId,
        datosIngreso,
      ).subscribe(respuesta => {
        expect(respuesta).toEqual(respuestaIngreso);
      });

      const req = httpMock.expectOne(movimientosUrl);

      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(datosIngreso);

      req.flush(respuestaIngreso, {
        status: 201,
        statusText: 'Created',
      });
    });

    it('debe registrar un egreso correctamente', () => {
      service.registrarMovimiento(
        cajaId,
        datosEgreso,
      ).subscribe(respuesta => {
        expect(respuesta).toEqual(respuestaEgreso);
      });

      const req = httpMock.expectOne(movimientosUrl);

      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual(datosEgreso);

      req.flush(respuestaEgreso, {
        status: 201,
        statusText: 'Created',
      });
    });

    it('debe devolver el efectivo actualizado después de un ingreso', () => {
      service.registrarMovimiento(
        cajaId,
        datosIngreso,
      ).subscribe(respuesta => {
        expect(respuesta.efectivoAnterior).toBe(60000);
        expect(respuesta.efectivoDisponible).toBe(65000);
      });

      const req = httpMock.expectOne(movimientosUrl);

      req.flush(respuestaIngreso);
    });

    it('debe devolver el efectivo actualizado después de un egreso', () => {
      service.registrarMovimiento(
        cajaId,
        datosEgreso,
      ).subscribe(respuesta => {
        expect(respuesta.efectivoAnterior).toBe(65000);
        expect(respuesta.efectivoDisponible).toBe(63000);
      });

      const req = httpMock.expectOne(movimientosUrl);

      req.flush(respuestaEgreso);
    });

    it('debe enviar el tipo de ingreso como valor numérico', () => {
      service.registrarMovimiento(
        cajaId,
        datosIngreso,
      ).subscribe();

      const req = httpMock.expectOne(movimientosUrl);

      expect(req.request.body.tipo).toBe(1);

      req.flush(respuestaIngreso);
    });

    it('debe enviar el tipo de egreso como valor numérico', () => {
      service.registrarMovimiento(
        cajaId,
        datosEgreso,
      ).subscribe();

      const req = httpMock.expectOne(movimientosUrl);

      expect(req.request.body.tipo).toBe(2);

      req.flush(respuestaEgreso);
    });

    it('debe permitir un monto con dos decimales', () => {
      const datos: RegistrarMovimientoCajaDto = {
        ...datosIngreso,
        monto: 1500.75,
      };

      service.registrarMovimiento(cajaId, datos)
        .subscribe(respuesta => {
          expect(respuesta.monto).toBe(1500.75);
          expect(respuesta.efectivoDisponible).toBe(61500.75);
        });

      const req = httpMock.expectOne(movimientosUrl);

      expect(req.request.body.monto).toBe(1500.75);

      req.flush({
        ...respuestaIngreso,
        monto: 1500.75,
        efectivoDisponible: 61500.75,
      });
    });

    it('debe permitir una observación nula', () => {
      service.registrarMovimiento(
        cajaId,
        datosEgreso,
      ).subscribe(respuesta => {
        expect(respuesta.observacion).toBeNull();
      });

      const req = httpMock.expectOne(movimientosUrl);

      expect(req.request.body.observacion).toBeNull();

      req.flush(respuestaEgreso);
    });

    it('debe enviar correctamente el concepto', () => {
      service.registrarMovimiento(
        cajaId,
        datosIngreso,
      ).subscribe();

      const req = httpMock.expectOne(movimientosUrl);

      expect(req.request.body.concepto)
        .toBe('Ingreso de efectivo');

      req.flush(respuestaIngreso);
    });

    it('debe enviar correctamente la observación', () => {
      service.registrarMovimiento(
        cajaId,
        datosIngreso,
      ).subscribe();

      const req = httpMock.expectOne(movimientosUrl);

      expect(req.request.body.observacion)
        .toBe('Refuerzo de caja');

      req.flush(respuestaIngreso);
    });

    it('debe utilizar el ID de la caja correspondiente', () => {
      service.registrarMovimiento(
        8,
        datosIngreso,
      ).subscribe();

      const req = httpMock.expectOne(
        `${apiUrl}/8/movimientos`,
      );

      expect(req.request.method).toBe('POST');

      req.flush({
        ...respuestaIngreso,
        cajaId: 8,
      });
    });

    it('debe propagar un error 400 para un monto negativo', () => {
      service.registrarMovimiento(cajaId, {
        ...datosIngreso,
        monto: -100,
      }).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(400);
        },
      });

      const req = httpMock.expectOne(movimientosUrl);

      req.flush('El monto debe ser mayor que cero.', {
        status: 400,
        statusText: 'Bad Request',
      });
    });

    it('debe propagar un error 400 para un monto de cero', () => {
      service.registrarMovimiento(cajaId, {
        ...datosIngreso,
        monto: 0,
      }).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(400);
        },
      });

      const req = httpMock.expectOne(movimientosUrl);

      req.flush('El monto debe ser mayor que cero.', {
        status: 400,
        statusText: 'Bad Request',
      });
    });

    it('debe propagar un error 400 para un concepto vacío', () => {
      service.registrarMovimiento(cajaId, {
        ...datosIngreso,
        concepto: '',
      }).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(400);
        },
      });

      const req = httpMock.expectOne(movimientosUrl);

      req.flush('El concepto es obligatorio.', {
        status: 400,
        statusText: 'Bad Request',
      });
    });

    it('debe propagar un error 401', () => {
      service.registrarMovimiento(
        cajaId,
        datosIngreso,
      ).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(401);
        },
      });

      const req = httpMock.expectOne(movimientosUrl);

      req.flush(null, {
        status: 401,
        statusText: 'Unauthorized',
      });
    });

    it('debe propagar un error 403', () => {
      service.registrarMovimiento(
        cajaId,
        datosIngreso,
      ).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(403);
        },
      });

      const req = httpMock.expectOne(movimientosUrl);

      req.flush(null, {
        status: 403,
        statusText: 'Forbidden',
      });
    });

    it('debe propagar un error 404 para una caja inexistente', () => {
      service.registrarMovimiento(
        999,
        datosIngreso,
      ).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(404);
        },
      });

      const req = httpMock.expectOne(
        `${apiUrl}/999/movimientos`,
      );

      req.flush('Caja no encontrada.', {
        status: 404,
        statusText: 'Not Found',
      });
    });

    it('debe propagar un error 409 para una caja cerrada', () => {
      service.registrarMovimiento(
        cajaId,
        datosIngreso,
      ).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(409);
        },
      });

      const req = httpMock.expectOne(movimientosUrl);

      req.flush('La caja está cerrada.', {
        status: 409,
        statusText: 'Conflict',
      });
    });

    it('debe propagar un error 409 por efectivo insuficiente', () => {
      const datos: RegistrarMovimientoCajaDto = {
        ...datosEgreso,
        monto: 100000,
      };

      const respuestaError = {
        mensaje: 'Efectivo insuficiente en caja.',
        efectivoDisponible: 65000,
        montoSolicitado: 100000,
      };

      service.registrarMovimiento(cajaId, datos)
        .subscribe({
          next: () => {
            throw new Error('Se esperaba un error');
          },
          error: (error: HttpErrorResponse) => {
            expect(error.status).toBe(409);
            expect(error.error).toEqual(respuestaError);
            expect(error.error.efectivoDisponible).toBe(65000);
            expect(error.error.montoSolicitado).toBe(100000);
          },
        });

      const req = httpMock.expectOne(movimientosUrl);

      req.flush(respuestaError, {
        status: 409,
        statusText: 'Conflict',
      });
    });

    it('debe propagar un error 429', () => {
      service.registrarMovimiento(
        cajaId,
        datosIngreso,
      ).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(429);
        },
      });

      const req = httpMock.expectOne(movimientosUrl);

      req.flush(null, {
        status: 429,
        statusText: 'Too Many Requests',
      });
    });

    it('debe propagar un error 500', () => {
      service.registrarMovimiento(
        cajaId,
        datosIngreso,
      ).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(500);
        },
      });

      const req = httpMock.expectOne(movimientosUrl);

      req.flush(null, {
        status: 500,
        statusText: 'Internal Server Error',
      });
    });

    it('debe propagar un error de conexión', () => {
      service.registrarMovimiento(
        cajaId,
        datosIngreso,
      ).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(0);
        },
      });

      const req = httpMock.expectOne(movimientosUrl);

      req.error(new ProgressEvent('error'));
    });
  });
});