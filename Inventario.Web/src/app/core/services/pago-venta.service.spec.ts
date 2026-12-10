import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { environment } from '../../../environments/environment';
import { PagoVentaService } from './pago-venta.service';

import {
  PagosVentaResponse,
  RegistrarPagoVentaDto,
  RegistrarPagoVentaResponse,
} from '../../models/pago-venta.model';

describe('PagoVentaService', () => {
  let service: PagoVentaService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiUrl}/ventas`;

  const pagosVenta: PagosVentaResponse = {
    ventaId: 1,
    estadoVenta: 'Confirmada',
    totalVenta: 20000,
    totalPagado: 10000,
    saldoPendiente: 10000,
    estadoPago: 'Pago parcial',
    cantidadPagos: 1,
    pagos: [
      {
        id: 1,
        cajaId: 1,
        metodoPagoId: 1,
        metodoPago: 'Efectivo',
        esEfectivo: true,
        monto: 10000,
        referenciaOperacion: null,
        fechaPago: '2026-12-09T15:00:00Z',
      },
    ],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        PagoVentaService,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(PagoVentaService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('debe crear el servicio', () => {
    expect(service).toBeTruthy();
  });

  it('debe obtener los pagos de una venta', () => {
    service.getPagosVenta(1).subscribe((response) => {
      expect(response).toEqual(pagosVenta);
    });

    const req = httpMock.expectOne(`${apiUrl}/1/pagos`);

    expect(req.request.method).toBe('GET');

    req.flush(pagosVenta);
  });

  it('debe obtener una venta pendiente de pago', () => {
    const respuesta: PagosVentaResponse = {
      ...pagosVenta,
      totalPagado: 0,
      saldoPendiente: 20000,
      estadoPago: 'Pendiente',
      cantidadPagos: 0,
      pagos: [],
    };

    service.getPagosVenta(1).subscribe((response) => {
      expect(response).toEqual(respuesta);
      expect(response.pagos).toHaveLength(0);
    });

    const req = httpMock.expectOne(`${apiUrl}/1/pagos`);

    expect(req.request.method).toBe('GET');

    req.flush(respuesta);
  });

  it('debe obtener una venta totalmente pagada', () => {
    const respuesta: PagosVentaResponse = {
      ...pagosVenta,
      totalPagado: 20000,
      saldoPendiente: 0,
      estadoPago: 'Pagada',
      cantidadPagos: 1,
      pagos: [
        {
          ...pagosVenta.pagos[0],
          monto: 20000,
        },
      ],
    };

    service.getPagosVenta(1).subscribe((response) => {
      expect(response).toEqual(respuesta);
      expect(response.saldoPendiente).toBe(0);
      expect(response.estadoPago).toBe('Pagada');
    });

    const req = httpMock.expectOne(`${apiUrl}/1/pagos`);

    expect(req.request.method).toBe('GET');

    req.flush(respuesta);
  });

  it('debe obtener los pagos de una venta en borrador', () => {
    const respuesta: PagosVentaResponse = {
      ...pagosVenta,
      estadoVenta: 'Borrador',
      totalPagado: 0,
      saldoPendiente: 0,
      estadoPago: 'Sin confirmar',
      cantidadPagos: 0,
      pagos: [],
    };

    service.getPagosVenta(1).subscribe((response) => {
      expect(response).toEqual(respuesta);
      expect(response.estadoPago).toBe('Sin confirmar');
    });

    const req = httpMock.expectOne(`${apiUrl}/1/pagos`);

    expect(req.request.method).toBe('GET');

    req.flush(respuesta);
  });

  it('debe obtener los pagos de una venta anulada', () => {
    const respuesta: PagosVentaResponse = {
      ...pagosVenta,
      estadoVenta: 'Anulada',
      totalPagado: 0,
      saldoPendiente: 0,
      estadoPago: 'No corresponde',
      cantidadPagos: 0,
      pagos: [],
    };

    service.getPagosVenta(1).subscribe((response) => {
      expect(response).toEqual(respuesta);
      expect(response.estadoPago).toBe('No corresponde');
    });

    const req = httpMock.expectOne(`${apiUrl}/1/pagos`);

    expect(req.request.method).toBe('GET');

    req.flush(respuesta);
  });

  it('debe registrar un pago parcial en efectivo', () => {
    const datos: RegistrarPagoVentaDto = {
      metodoPagoId: 1,
      monto: 10000,
      referenciaOperacion: null,
    };

    const respuesta: RegistrarPagoVentaResponse = {
      mensaje: 'Pago registrado correctamente.',
      id: 1,
      ventaId: 1,
      cajaId: 1,
      metodoPagoId: 1,
      metodoPago: 'Efectivo',
      esEfectivo: true,
      monto: 10000,
      referenciaOperacion: null,
      fechaPago: '2026-12-09T15:00:00Z',
      totalVenta: 20000,
      totalPagado: 10000,
      saldoPendiente: 10000,
      estadoPago: 'Pago parcial',
    };

    service.registrarPago(1, datos).subscribe((response) => {
      expect(response).toEqual(respuesta);
    });

    const req = httpMock.expectOne(`${apiUrl}/1/pagos`);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(datos);

    req.flush(respuesta, {
      status: 201,
      statusText: 'Created',
    });
  });

  it('debe registrar un pago total mediante transferencia', () => {
    const datos: RegistrarPagoVentaDto = {
      metodoPagoId: 2,
      monto: 20000,
      referenciaOperacion: 'TR-0001',
    };

    const respuesta: RegistrarPagoVentaResponse = {
      mensaje: 'Pago registrado correctamente.',
      id: 2,
      ventaId: 1,
      cajaId: 1,
      metodoPagoId: 2,
      metodoPago: 'Transferencia',
      esEfectivo: false,
      monto: 20000,
      referenciaOperacion: 'TR-0001',
      fechaPago: '2026-12-09T15:00:00Z',
      totalVenta: 20000,
      totalPagado: 20000,
      saldoPendiente: 0,
      estadoPago: 'Pagada',
    };

    service.registrarPago(1, datos).subscribe((response) => {
      expect(response).toEqual(respuesta);
      expect(response.estadoPago).toBe('Pagada');
    });

    const req = httpMock.expectOne(`${apiUrl}/1/pagos`);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(datos);

    req.flush(respuesta, {
      status: 201,
      statusText: 'Created',
    });
  });

  it('debe manejar un error 404 al consultar una venta inexistente', () => {
    service.getPagosVenta(999).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 404.');
      },
      error: (error) => {
        expect(error.status).toBe(404);
        expect(error.error).toBe('Venta no encontrada.');
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/999/pagos`);

    req.flush('Venta no encontrada.', {
      status: 404,
      statusText: 'Not Found',
    });
  });

  it.each([
    {
      mensaje: 'El monto debe ser mayor que cero.',
      monto: 0,
    },
    {
      mensaje: 'El monto debe ser mayor que cero.',
      monto: -100,
    },
    {
      mensaje: 'El monto no puede superar dos decimales.',
      monto: 100.123,
    },
    {
      mensaje: 'El monto supera el límite permitido.',
      monto: 10000000000000000,
    },
  ])('debe manejar un error 400: $mensaje', ({ mensaje, monto }) => {
    service.registrarPago(1, {
      metodoPagoId: 1,
      monto,
      referenciaOperacion: null,
    }).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 400.');
      },
      error: (error) => {
        expect(error.status).toBe(400);
        expect(error.error).toBe(mensaje);
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/1/pagos`);

    expect(req.request.method).toBe('POST');

    req.flush(mensaje, {
      status: 400,
      statusText: 'Bad Request',
    });
  });

  it.each([
    'No existe una caja abierta.',
    'La caja ya no se encuentra abierta.',
    'Solo se pueden registrar pagos de ventas confirmadas.',
    'La venta ya se encuentra totalmente abonada.',
    'El método de pago está inactivo.',
    'Existe una operación simultánea. Intente nuevamente.',
    'El pago supera el límite de efectivo permitido en la caja.',
  ])('debe manejar un error 409: %s', (mensaje) => {
    service.registrarPago(1, {
      metodoPagoId: 1,
      monto: 10000,
      referenciaOperacion: null,
    }).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 409.');
      },
      error: (error) => {
        expect(error.status).toBe(409);
        expect(error.error).toBe(mensaje);
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/1/pagos`);

    expect(req.request.method).toBe('POST');

    req.flush(mensaje, {
      status: 409,
      statusText: 'Conflict',
    });
  });

  it('debe manejar un pago superior al saldo pendiente', () => {
    const respuesta = {
      mensaje: 'El monto supera el saldo pendiente de la venta.',
      totalVenta: 20000,
      totalPagado: 10000,
      saldoPendiente: 10000,
    };

    service.registrarPago(1, {
      metodoPagoId: 1,
      monto: 15000,
      referenciaOperacion: null,
    }).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 409.');
      },
      error: (error) => {
        expect(error.status).toBe(409);
        expect(error.error).toEqual(respuesta);
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/1/pagos`);

    req.flush(respuesta, {
      status: 409,
      statusText: 'Conflict',
    });
  });

  it('debe manejar un método de pago inexistente', () => {
    service.registrarPago(1, {
      metodoPagoId: 999,
      monto: 10000,
      referenciaOperacion: null,
    }).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 404.');
      },
      error: (error) => {
        expect(error.status).toBe(404);
        expect(error.error).toBe('Método de pago no encontrado.');
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/1/pagos`);

    req.flush('Método de pago no encontrado.', {
      status: 404,
      statusText: 'Not Found',
    });
  });

  it('debe manejar un error 401 al consultar pagos', () => {
    service.getPagosVenta(1).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 401.');
      },
      error: (error) => {
        expect(error.status).toBe(401);
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/1/pagos`);

    req.flush(null, {
      status: 401,
      statusText: 'Unauthorized',
    });
  });

  it('debe manejar un error 403 al consultar pagos', () => {
    service.getPagosVenta(1).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 403.');
      },
      error: (error) => {
        expect(error.status).toBe(403);
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/1/pagos`);

    req.flush(null, {
      status: 403,
      statusText: 'Forbidden',
    });
  });

  it('debe manejar un error 403 al registrar un pago', () => {
    service.registrarPago(1, {
      metodoPagoId: 1,
      monto: 10000,
      referenciaOperacion: null,
    }).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 403.');
      },
      error: (error) => {
        expect(error.status).toBe(403);
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/1/pagos`);

    req.flush(null, {
      status: 403,
      statusText: 'Forbidden',
    });
  });

  it('debe manejar un error 500 del servidor', () => {
    service.getPagosVenta(1).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 500.');
      },
      error: (error) => {
        expect(error.status).toBe(500);
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/1/pagos`);

    req.flush(null, {
      status: 500,
      statusText: 'Internal Server Error',
    });
  });

  it('debe manejar un error de conexión', () => {
    service.getPagosVenta(1).subscribe({
      next: () => {
        throw new Error('Se esperaba un error de conexión.');
      },
      error: (error) => {
        expect(error.status).toBe(0);
      },
    });

    const req = httpMock.expectOne(`${apiUrl}/1/pagos`);

    req.error(new ProgressEvent('error'));
  });
});