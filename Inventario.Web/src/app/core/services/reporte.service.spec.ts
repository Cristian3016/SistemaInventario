import { TestBed } from '@angular/core/testing';

import {
  HttpErrorResponse,
  provideHttpClient,
} from '@angular/common/http';

import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';

import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

import { ReporteService } from './reporte.service';

import {
  ReporteResumenGeneralDto,
  ReporteVentasDto,
  ReporteComprasDto,
  ReporteProductosMasVendidosDto,
  ReporteStockBajoDto,
  ReporteValorizacionInventarioDto,
  ReporteCobrosPorMetodoDto,
  ReporteCajasDto,
  FiltrosPeriodoReporte,
} from '../../models/reporte.model';

describe('ReporteService', () => {
  let service: ReporteService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiUrl}/reportes`;

  const filtros: FiltrosPeriodoReporte = {
    desde: '2026-12-01T03:00:00Z',
    hasta: '2026-12-13T03:00:00Z',
  };

  const resumenMock: ReporteResumenGeneralDto = {
    productos: {
      total: 30,
      activos: 25,
      inactivos: 5,
      stockBajo: 8,
      sinStock: 4,
    },
    clientes: {
      activos: 10,
    },
    proveedores: {
      activos: 6,
    },
    ventas: {
      cantidad: 15,
      total: 350000,
      totalCobrado: 300000,
      saldoPendiente: 50000,
    },
    compras: {
      cantidad: 8,
      total: 200000,
    },
    caja: {
      abierta: true,
      datos: {
        id: 4,
        fechaApertura: '2026-12-12T03:44:00Z',
        montoInicial: 20000,
        estado: 'Abierta',
      },
    },
    fechaConsultaUtc: '2026-12-12T17:00:00Z',
  };

  const ventasMock: ReporteVentasDto = {
    ...filtros,
    cantidadVentas: 3,
    totalVentas: 60000,
    promedioVenta: 20000,
    ventasPorDia: [
      {
        fecha: '2026-12-10',
        cantidad: 2,
        total: 40000,
      },
      {
        fecha: '2026-12-11',
        cantidad: 1,
        total: 20000,
      },
    ],
  };

  const comprasMock: ReporteComprasDto = {
    ...filtros,
    cantidadCompras: 2,
    totalCompras: 80000,
    promedioCompra: 40000,
    comprasPorDia: [
      {
        fecha: '2026-12-10',
        cantidad: 1,
        total: 50000,
      },
      {
        fecha: '2026-12-11',
        cantidad: 1,
        total: 30000,
      },
    ],
  };

  const productosMock: ReporteProductosMasVendidosDto = {
    ...filtros,
    limite: 10,
    cantidadProductos: 2,
    productos: [
      {
        productoId: 22,
        nombre: 'Alicate de corte',
        codigoSku: 'HER-ALI-001',
        cantidadVendida: 5,
        totalVendido: 71000,
        cantidadVentas: 3,
      },
      {
        productoId: 7,
        nombre: 'Cable unipolar 2,5 mm',
        codigoSku: 'ELE-CAB-F55',
        cantidadVendida: 3.625,
        totalVendido: 3083.06,
        cantidadVentas: 2,
      },
    ],
  };

  const stockMock: ReporteStockBajoDto = {
    pagina: 1,
    tamanoPagina: 20,
    totalRegistros: 2,
    totalPaginas: 1,
    tienePaginaAnterior: false,
    tienePaginaSiguiente: false,
    productos: [
      {
        productoId: 16,
        nombre: 'Cinta aisladora',
        codigoSku: 'ELE-CIN-001',
        stock: 0,
        stockMinimo: 10,
        unidadMedidaId: null,
        cantidadFaltante: 10,
        estado: 'Sin stock',
      },
      {
        productoId: 14,
        nombre: 'Pinza universal',
        codigoSku: 'HER-PIN-001',
        stock: 3,
        stockMinimo: 5,
        unidadMedidaId: 1,
        cantidadFaltante: 2,
        estado: 'Stock bajo',
      },
    ],
  };

  const valorizacionMock: ReporteValorizacionInventarioDto = {
    cantidadProductos: 30,
    productosConStock: 25,
    valorizacionTotal: 1500000,
    productosActivos: {
      cantidad: 25,
      valorizacion: 1400000,
    },
    productosInactivos: {
      cantidad: 5,
      valorizacion: 100000,
    },
    fechaConsultaUtc: '2026-12-12T17:00:00Z',
  };

  const cobrosMock: ReporteCobrosPorMetodoDto = {
    ...filtros,
    cantidadPagos: 2,
    totalCobrado: 50000,
    totalEfectivo: 20000,
    totalElectronico: 30000,
    metodosPago: [
      {
        metodoPagoId: 5,
        metodoPago: 'Transferencia bancaria',
        esEfectivo: false,
        cantidadPagos: 1,
        total: 30000,
        porcentaje: 60,
      },
      {
        metodoPagoId: 1,
        metodoPago: 'Efectivo',
        esEfectivo: true,
        cantidadPagos: 1,
        total: 20000,
        porcentaje: 40,
      },
    ],
  };

  const cajasMock: ReporteCajasDto = {
    ...filtros,
    cantidadCajas: 2,
    cajasAbiertas: 1,
    cajasCerradas: 1,
    totalCobros: 28400,
    totalEfectivo: 10000,
    totalElectronico: 18400,
    totalIngresos: 5000,
    totalEgresos: 2000,
    cajasCuadradas: 1,
    cajasConSobrante: 0,
    cajasConFaltante: 0,
    diferenciaTotal: 0,
    cajas: [
      {
        cajaId: 4,
        estado: 'Abierta',
        fechaApertura: '2026-12-12T03:44:00Z',
        fechaCierre: null,
        montoInicial: 20000,
        totalCobros: 0,
        cobrosEfectivo: 0,
        cobrosElectronicos: 0,
        totalIngresos: 0,
        totalEgresos: 0,
        montoEsperado: 20000,
        montoReal: null,
        diferencia: null,
        resultadoArqueo: 'Pendiente',
      },
      {
        cajaId: 3,
        estado: 'Cerrada',
        fechaApertura: '2026-12-10T16:07:47Z',
        fechaCierre: '2026-12-12T03:44:00Z',
        montoInicial: 50000,
        totalCobros: 28400,
        cobrosEfectivo: 10000,
        cobrosElectronicos: 18400,
        totalIngresos: 5000,
        totalEgresos: 2000,
        montoEsperado: 63000,
        montoReal: 63000,
        diferencia: 0,
        resultadoArqueo: 'Caja cuadrada',
      },
    ],
  };

  const verificarPeriodo = (
    endpoint: string,
    periodo: FiltrosPeriodoReporte = filtros,
  ) => {
    const req = httpMock.expectOne(
      solicitud => solicitud.url === `${apiUrl}/${endpoint}`,
    );

    expect(req.request.method).toBe('GET');

    expect(req.request.params.get('desde'))
      .toBe(periodo.desde);

    expect(req.request.params.get('hasta'))
      .toBe(periodo.hasta);

    return req;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    service = TestBed.inject(ReporteService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('debe crear el servicio', () => {
    expect(service).toBeTruthy();
  });

  describe('Resumen general', () => {
    it('debe obtener el resumen general', () => {
      service.getResumenGeneral().subscribe(resumen => {
        expect(resumen).toEqual(resumenMock);
      });

      const req = httpMock.expectOne(`${apiUrl}/resumen`);

      expect(req.request.method).toBe('GET');

      req.flush(resumenMock);
    });

    it('no debe enviar parámetros adicionales', () => {
      service.getResumenGeneral().subscribe();

      const req = httpMock.expectOne(`${apiUrl}/resumen`);

      expect(req.request.params.keys()).toEqual([]);

      req.flush(resumenMock);
    });

    it('debe conservar los indicadores de productos', () => {
      service.getResumenGeneral().subscribe(resumen => {
        expect(resumen.productos.total).toBe(30);
        expect(resumen.productos.activos).toBe(25);
        expect(resumen.productos.inactivos).toBe(5);
        expect(resumen.productos.stockBajo).toBe(8);
        expect(resumen.productos.sinStock).toBe(4);
      });

      httpMock.expectOne(`${apiUrl}/resumen`)
        .flush(resumenMock);
    });

    it('debe conservar los indicadores comerciales', () => {
      service.getResumenGeneral().subscribe(resumen => {
        expect(resumen.ventas.total).toBe(350000);
        expect(resumen.ventas.totalCobrado).toBe(300000);
        expect(resumen.ventas.saldoPendiente).toBe(50000);
        expect(resumen.compras.total).toBe(200000);
      });

      httpMock.expectOne(`${apiUrl}/resumen`)
        .flush(resumenMock);
    });

    it('debe devolver los datos de la caja abierta', () => {
      service.getResumenGeneral().subscribe(resumen => {
        expect(resumen.caja.abierta).toBe(true);
        expect(resumen.caja.datos?.id).toBe(4);
        expect(resumen.caja.datos?.montoInicial).toBe(20000);
      });

      httpMock.expectOne(`${apiUrl}/resumen`)
        .flush(resumenMock);
    });

    it('debe manejar la ausencia de una caja abierta', () => {
      service.getResumenGeneral().subscribe(resumen => {
        expect(resumen.caja.abierta).toBe(false);
        expect(resumen.caja.datos).toBeNull();
      });

      httpMock.expectOne(`${apiUrl}/resumen`)
        .flush({
          ...resumenMock,
          caja: {
            abierta: false,
            datos: null,
          },
        });
    });

    it('debe conservar la fecha de consulta', () => {
      service.getResumenGeneral().subscribe(resumen => {
        expect(resumen.fechaConsultaUtc)
          .toBe(resumenMock.fechaConsultaUtc);
      });

      httpMock.expectOne(`${apiUrl}/resumen`)
        .flush(resumenMock);
    });
  });

  describe('Reporte de ventas', () => {
    it('debe obtener el reporte de ventas', () => {
      service.getReporteVentas(filtros).subscribe(reporte => {
        expect(reporte).toEqual(ventasMock);
      });

      verificarPeriodo('ventas').flush(ventasMock);
    });

    it('debe enviar las fechas correspondientes al período', () => {
      const periodo = {
        desde: '2026-11-01T03:00:00Z',
        hasta: '2026-12-01T03:00:00Z',
      };

      service.getReporteVentas(periodo).subscribe();

      verificarPeriodo('ventas', periodo)
        .flush(ventasMock);
    });

    it('debe conservar los totales y el promedio', () => {
      service.getReporteVentas(filtros).subscribe(reporte => {
        expect(reporte.cantidadVentas).toBe(3);
        expect(reporte.totalVentas).toBe(60000);
        expect(reporte.promedioVenta).toBe(20000);
      });

      verificarPeriodo('ventas').flush(ventasMock);
    });

    it('debe conservar las ventas agrupadas por día', () => {
      service.getReporteVentas(filtros).subscribe(reporte => {
        expect(reporte.ventasPorDia)
          .toEqual(ventasMock.ventasPorDia);

        expect(reporte.ventasPorDia[0].fecha)
          .toBe('2026-12-10');
      });

      verificarPeriodo('ventas').flush(ventasMock);
    });

    it('debe manejar un período sin ventas', () => {
      service.getReporteVentas(filtros).subscribe(reporte => {
        expect(reporte.cantidadVentas).toBe(0);
        expect(reporte.totalVentas).toBe(0);
        expect(reporte.promedioVenta).toBe(0);
        expect(reporte.ventasPorDia).toEqual([]);
      });

      verificarPeriodo('ventas').flush({
        ...filtros,
        cantidadVentas: 0,
        totalVentas: 0,
        promedioVenta: 0,
        ventasPorDia: [],
      });
    });

    it('debe conservar las fechas con desplazamiento horario', () => {
      const periodo = {
        desde: '2026-12-01T00:00:00-03:00',
        hasta: '2026-12-12T00:00:00-03:00',
      };

      service.getReporteVentas(periodo).subscribe();

      verificarPeriodo('ventas', periodo)
        .flush(ventasMock);
    });
  });

  describe('Reporte de compras', () => {
    it('debe obtener el reporte de compras', () => {
      service.getReporteCompras(filtros).subscribe(reporte => {
        expect(reporte).toEqual(comprasMock);
      });

      verificarPeriodo('compras').flush(comprasMock);
    });

    it('debe conservar los totales y el promedio', () => {
      service.getReporteCompras(filtros).subscribe(reporte => {
        expect(reporte.cantidadCompras).toBe(2);
        expect(reporte.totalCompras).toBe(80000);
        expect(reporte.promedioCompra).toBe(40000);
      });

      verificarPeriodo('compras').flush(comprasMock);
    });

    it('debe conservar las compras agrupadas por día', () => {
      service.getReporteCompras(filtros).subscribe(reporte => {
        expect(reporte.comprasPorDia)
          .toEqual(comprasMock.comprasPorDia);
      });

      verificarPeriodo('compras').flush(comprasMock);
    });

    it('debe manejar un período sin compras', () => {
      service.getReporteCompras(filtros).subscribe(reporte => {
        expect(reporte.cantidadCompras).toBe(0);
        expect(reporte.totalCompras).toBe(0);
        expect(reporte.promedioCompra).toBe(0);
        expect(reporte.comprasPorDia).toEqual([]);
      });

      verificarPeriodo('compras').flush({
        ...filtros,
        cantidadCompras: 0,
        totalCompras: 0,
        promedioCompra: 0,
        comprasPorDia: [],
      });
    });
  });

  describe('Productos más vendidos', () => {
    it('debe obtener el ranking de productos', () => {
      service.getProductosMasVendidos(filtros)
        .subscribe(reporte => {
          expect(reporte).toEqual(productosMock);
        });

      verificarPeriodo('productos-mas-vendidos')
        .flush(productosMock);
    });

    it('no debe enviar el límite cuando no se especifica', () => {
      service.getProductosMasVendidos(filtros).subscribe();

      const req = verificarPeriodo('productos-mas-vendidos');

      expect(req.request.params.has('limite')).toBe(false);

      req.flush(productosMock);
    });

    it.each([1, 10, 20, 50, 100])(
      'debe enviar el límite %s',
      limite => {
        service.getProductosMasVendidos({
          ...filtros,
          limite,
        }).subscribe();

        const req = verificarPeriodo(
          'productos-mas-vendidos',
        );

        expect(req.request.params.get('limite'))
          .toBe(limite.toString());

        req.flush({
          ...productosMock,
          limite,
        });
      },
    );

    it('debe conservar las cantidades fraccionarias', () => {
      service.getProductosMasVendidos(filtros)
        .subscribe(reporte => {
          expect(reporte.productos[1].cantidadVendida)
            .toBe(3.625);
        });

      verificarPeriodo('productos-mas-vendidos')
        .flush(productosMock);
    });

    it('debe conservar un SKU nulo', () => {
      service.getProductosMasVendidos(filtros)
        .subscribe(reporte => {
          expect(reporte.productos[0].codigoSku).toBeNull();
        });

      verificarPeriodo('productos-mas-vendidos')
        .flush({
          ...productosMock,
          productos: [
            {
              ...productosMock.productos[0],
              codigoSku: null,
            },
            productosMock.productos[1],
          ],
        });
    });

    it('debe manejar un ranking vacío', () => {
      service.getProductosMasVendidos(filtros)
        .subscribe(reporte => {
          expect(reporte.cantidadProductos).toBe(0);
          expect(reporte.productos).toEqual([]);
        });

      verificarPeriodo('productos-mas-vendidos')
        .flush({
          ...filtros,
          limite: 10,
          cantidadProductos: 0,
          productos: [],
        });
    });
  });

  describe('Reporte de stock bajo', () => {
    it('debe obtener el reporte de stock bajo', () => {
      service.getReporteStockBajo().subscribe(reporte => {
        expect(reporte).toEqual(stockMock);
      });

      const req = httpMock.expectOne(`${apiUrl}/stock-bajo`);

      expect(req.request.method).toBe('GET');

      req.flush(stockMock);
    });

    it('no debe enviar parámetros cuando no se especifican', () => {
      service.getReporteStockBajo({}).subscribe();

      const req = httpMock.expectOne(`${apiUrl}/stock-bajo`);

      expect(req.request.params.keys()).toEqual([]);

      req.flush(stockMock);
    });

    it('debe enviar únicamente la página', () => {
      service.getReporteStockBajo({
        pagina: 2,
      }).subscribe();

      const req = httpMock.expectOne(
        `${apiUrl}/stock-bajo?pagina=2`,
      );

      expect(req.request.params.get('pagina')).toBe('2');
      expect(req.request.params.has('tamanoPagina')).toBe(false);

      req.flush(stockMock);
    });

    it('debe enviar únicamente el tamaño de página', () => {
      service.getReporteStockBajo({
        tamanoPagina: 50,
      }).subscribe();

      const req = httpMock.expectOne(
        `${apiUrl}/stock-bajo?tamanoPagina=50`,
      );

      expect(req.request.params.has('pagina')).toBe(false);

      expect(req.request.params.get('tamanoPagina'))
        .toBe('50');

      req.flush(stockMock);
    });

    it('debe enviar ambos parámetros de paginación', () => {
      service.getReporteStockBajo({
        pagina: 2,
        tamanoPagina: 10,
      }).subscribe();

      const req = httpMock.expectOne(
        `${apiUrl}/stock-bajo?pagina=2&tamanoPagina=10`,
      );

      expect(req.request.method).toBe('GET');

      expect(req.request.params.get('pagina')).toBe('2');

      expect(req.request.params.get('tamanoPagina'))
        .toBe('10');

      req.flush(stockMock);
    });

    it('debe conservar los estados de stock', () => {
      service.getReporteStockBajo().subscribe(reporte => {
        expect(reporte.productos[0].estado).toBe('Sin stock');
        expect(reporte.productos[1].estado).toBe('Stock bajo');
      });

      httpMock.expectOne(`${apiUrl}/stock-bajo`)
        .flush(stockMock);
    });

    it('debe conservar las cantidades faltantes', () => {
      service.getReporteStockBajo().subscribe(reporte => {
        expect(reporte.productos[0].cantidadFaltante).toBe(10);
        expect(reporte.productos[1].cantidadFaltante).toBe(2);
      });

      httpMock.expectOne(`${apiUrl}/stock-bajo`)
        .flush(stockMock);
    });

    it('debe conservar una unidad de medida nula', () => {
      service.getReporteStockBajo().subscribe(reporte => {
        expect(reporte.productos[0].unidadMedidaId).toBeNull();
        expect(reporte.productos[1].unidadMedidaId).toBe(1);
      });

      httpMock.expectOne(`${apiUrl}/stock-bajo`)
        .flush(stockMock);
    });

    it('debe conservar los datos de paginación', () => {
      service.getReporteStockBajo({
        pagina: 2,
        tamanoPagina: 20,
      }).subscribe(reporte => {
        expect(reporte.pagina).toBe(2);
        expect(reporte.tamanoPagina).toBe(20);
        expect(reporte.totalRegistros).toBe(60);
        expect(reporte.totalPaginas).toBe(3);
        expect(reporte.tienePaginaAnterior).toBe(true);
        expect(reporte.tienePaginaSiguiente).toBe(true);
      });

      httpMock.expectOne(
        `${apiUrl}/stock-bajo?pagina=2&tamanoPagina=20`,
      ).flush({
        ...stockMock,
        pagina: 2,
        totalRegistros: 60,
        totalPaginas: 3,
        tienePaginaAnterior: true,
        tienePaginaSiguiente: true,
      });
    });

    it('debe manejar un reporte sin productos', () => {
      service.getReporteStockBajo().subscribe(reporte => {
        expect(reporte.productos).toEqual([]);
        expect(reporte.totalRegistros).toBe(0);
        expect(reporte.totalPaginas).toBe(0);
        expect(reporte.tienePaginaSiguiente).toBe(false);
      });

      httpMock.expectOne(`${apiUrl}/stock-bajo`)
        .flush({
          ...stockMock,
          totalRegistros: 0,
          totalPaginas: 0,
          productos: [],
        });
    });
  });

  describe('Valorización de inventario', () => {
    it('debe obtener la valorización', () => {
      service.getValorizacionInventario()
        .subscribe(reporte => {
          expect(reporte).toEqual(valorizacionMock);
        });

      const req = httpMock.expectOne(
        `${apiUrl}/valorizacion-inventario`,
      );

      expect(req.request.method).toBe('GET');

      req.flush(valorizacionMock);
    });

    it('no debe enviar parámetros', () => {
      service.getValorizacionInventario().subscribe();

      const req = httpMock.expectOne(
        `${apiUrl}/valorizacion-inventario`,
      );

      expect(req.request.params.keys()).toEqual([]);

      req.flush(valorizacionMock);
    });

    it('debe conservar la cantidad y valorización total', () => {
      service.getValorizacionInventario()
        .subscribe(reporte => {
          expect(reporte.cantidadProductos).toBe(30);
          expect(reporte.productosConStock).toBe(25);
          expect(reporte.valorizacionTotal).toBe(1500000);
        });

      httpMock.expectOne(
        `${apiUrl}/valorizacion-inventario`,
      ).flush(valorizacionMock);
    });

    it('debe conservar la valorización por estado', () => {
      service.getValorizacionInventario()
        .subscribe(reporte => {
          expect(reporte.productosActivos)
            .toEqual(valorizacionMock.productosActivos);

          expect(reporte.productosInactivos)
            .toEqual(valorizacionMock.productosInactivos);
        });

      httpMock.expectOne(
        `${apiUrl}/valorizacion-inventario`,
      ).flush(valorizacionMock);
    });

    it('debe manejar un inventario vacío', () => {
      service.getValorizacionInventario()
        .subscribe(reporte => {
          expect(reporte.cantidadProductos).toBe(0);
          expect(reporte.productosConStock).toBe(0);
          expect(reporte.valorizacionTotal).toBe(0);
        });

      httpMock.expectOne(
        `${apiUrl}/valorizacion-inventario`,
      ).flush({
        cantidadProductos: 0,
        productosConStock: 0,
        valorizacionTotal: 0,
        productosActivos: {
          cantidad: 0,
          valorizacion: 0,
        },
        productosInactivos: {
          cantidad: 0,
          valorizacion: 0,
        },
        fechaConsultaUtc: valorizacionMock.fechaConsultaUtc,
      });
    });
  });

  describe('Cobros por método de pago', () => {
    it('debe obtener el reporte de cobros', () => {
      service.getCobrosPorMetodo(filtros)
        .subscribe(reporte => {
          expect(reporte).toEqual(cobrosMock);
        });

      verificarPeriodo('cobros-por-metodo')
        .flush(cobrosMock);
    });

    it('debe conservar los totales de cobros', () => {
      service.getCobrosPorMetodo(filtros)
        .subscribe(reporte => {
          expect(reporte.cantidadPagos).toBe(2);
          expect(reporte.totalCobrado).toBe(50000);
          expect(reporte.totalEfectivo).toBe(20000);
          expect(reporte.totalElectronico).toBe(30000);
        });

      verificarPeriodo('cobros-por-metodo')
        .flush(cobrosMock);
    });

    it('debe conservar los porcentajes', () => {
      service.getCobrosPorMetodo(filtros)
        .subscribe(reporte => {
          expect(reporte.metodosPago[0].porcentaje).toBe(60);
          expect(reporte.metodosPago[1].porcentaje).toBe(40);
        });

      verificarPeriodo('cobros-por-metodo')
        .flush(cobrosMock);
    });

    it('debe distinguir efectivo y pagos electrónicos', () => {
      service.getCobrosPorMetodo(filtros)
        .subscribe(reporte => {
          expect(reporte.metodosPago[0].esEfectivo).toBe(false);
          expect(reporte.metodosPago[1].esEfectivo).toBe(true);
        });

      verificarPeriodo('cobros-por-metodo')
        .flush(cobrosMock);
    });

    it('debe manejar un período sin cobros', () => {
      service.getCobrosPorMetodo(filtros)
        .subscribe(reporte => {
          expect(reporte.cantidadPagos).toBe(0);
          expect(reporte.totalCobrado).toBe(0);
          expect(reporte.metodosPago).toEqual([]);
        });

      verificarPeriodo('cobros-por-metodo').flush({
        ...filtros,
        cantidadPagos: 0,
        totalCobrado: 0,
        totalEfectivo: 0,
        totalElectronico: 0,
        metodosPago: [],
      });
    });
  });

  describe('Reporte de cajas', () => {
    it('debe obtener el reporte de cajas', () => {
      service.getReporteCajas(filtros).subscribe(reporte => {
        expect(reporte).toEqual(cajasMock);
      });

      verificarPeriodo('cajas').flush(cajasMock);
    });

    it('debe conservar las cantidades por estado', () => {
      service.getReporteCajas(filtros).subscribe(reporte => {
        expect(reporte.cantidadCajas).toBe(2);
        expect(reporte.cajasAbiertas).toBe(1);
        expect(reporte.cajasCerradas).toBe(1);
      });

      verificarPeriodo('cajas').flush(cajasMock);
    });

    it('debe conservar los importes financieros', () => {
      service.getReporteCajas(filtros).subscribe(reporte => {
        expect(reporte.totalCobros).toBe(28400);
        expect(reporte.totalEfectivo).toBe(10000);
        expect(reporte.totalElectronico).toBe(18400);
        expect(reporte.totalIngresos).toBe(5000);
        expect(reporte.totalEgresos).toBe(2000);
      });

      verificarPeriodo('cajas').flush(cajasMock);
    });

    it('debe conservar los resultados de arqueo', () => {
      service.getReporteCajas(filtros).subscribe(reporte => {
        expect(reporte.cajasCuadradas).toBe(1);
        expect(reporte.cajasConSobrante).toBe(0);
        expect(reporte.cajasConFaltante).toBe(0);
        expect(reporte.diferenciaTotal).toBe(0);
      });

      verificarPeriodo('cajas').flush(cajasMock);
    });

    it('debe conservar los valores nulos de una caja abierta', () => {
      service.getReporteCajas(filtros).subscribe(reporte => {
        const caja = reporte.cajas[0];

        expect(caja.estado).toBe('Abierta');
        expect(caja.fechaCierre).toBeNull();
        expect(caja.montoReal).toBeNull();
        expect(caja.diferencia).toBeNull();
        expect(caja.resultadoArqueo).toBe('Pendiente');
      });

      verificarPeriodo('cajas').flush(cajasMock);
    });

    it('debe conservar los importes de una caja cerrada', () => {
      service.getReporteCajas(filtros).subscribe(reporte => {
        const caja = reporte.cajas[1];

        expect(caja.estado).toBe('Cerrada');
        expect(caja.montoEsperado).toBe(63000);
        expect(caja.montoReal).toBe(63000);
        expect(caja.diferencia).toBe(0);
        expect(caja.resultadoArqueo).toBe('Caja cuadrada');
      });

      verificarPeriodo('cajas').flush(cajasMock);
    });

    it('debe conservar una diferencia negativa', () => {
      service.getReporteCajas(filtros).subscribe(reporte => {
        expect(reporte.diferenciaTotal).toBe(-500);

        expect(reporte.cajas[1].resultadoArqueo)
          .toBe('Faltante');
      });

      verificarPeriodo('cajas').flush({
        ...cajasMock,
        cajasCuadradas: 0,
        cajasConFaltante: 1,
        diferenciaTotal: -500,
        cajas: [
          cajasMock.cajas[0],
          {
            ...cajasMock.cajas[1],
            montoReal: 62500,
            diferencia: -500,
            resultadoArqueo: 'Faltante',
          },
        ],
      });
    });

    it('debe manejar un período sin cajas', () => {
      service.getReporteCajas(filtros).subscribe(reporte => {
        expect(reporte.cantidadCajas).toBe(0);
        expect(reporte.cajas).toEqual([]);
        expect(reporte.diferenciaTotal).toBe(0);
      });

      verificarPeriodo('cajas').flush({
        ...filtros,
        cantidadCajas: 0,
        cajasAbiertas: 0,
        cajasCerradas: 0,
        totalCobros: 0,
        totalEfectivo: 0,
        totalElectronico: 0,
        totalIngresos: 0,
        totalEgresos: 0,
        cajasCuadradas: 0,
        cajasConSobrante: 0,
        cajasConFaltante: 0,
        diferenciaTotal: 0,
        cajas: [],
      });
    });
  });

  describe('Manejo de errores', () => {
    const endpoints: {
      nombre: string;
      ruta: string;
      ejecutar: () => Observable<unknown>;
    }[] = [
      {
        nombre: 'resumen general',
        ruta: 'resumen',
        ejecutar: () => service.getResumenGeneral(),
      },
      {
        nombre: 'ventas',
        ruta: 'ventas',
        ejecutar: () => service.getReporteVentas(filtros),
      },
      {
        nombre: 'compras',
        ruta: 'compras',
        ejecutar: () => service.getReporteCompras(filtros),
      },
      {
        nombre: 'productos más vendidos',
        ruta: 'productos-mas-vendidos',
        ejecutar: () => service.getProductosMasVendidos(filtros),
      },
      {
        nombre: 'stock bajo',
        ruta: 'stock-bajo',
        ejecutar: () => service.getReporteStockBajo(),
      },
      {
        nombre: 'valorización',
        ruta: 'valorizacion-inventario',
        ejecutar: () => service.getValorizacionInventario(),
      },
      {
        nombre: 'cobros por método',
        ruta: 'cobros-por-metodo',
        ejecutar: () => service.getCobrosPorMetodo(filtros),
      },
      {
        nombre: 'cajas',
        ruta: 'cajas',
        ejecutar: () => service.getReporteCajas(filtros),
      },
    ];

    for (const endpoint of endpoints) {
      describe(endpoint.nombre, () => {
        it.each([
          [400, 'Bad Request'],
          [401, 'Unauthorized'],
          [403, 'Forbidden'],
          [404, 'Not Found'],
          [429, 'Too Many Requests'],
          [500, 'Internal Server Error'],
        ] as const)(
          'debe propagar el error HTTP %s',
          (status, statusText) => {
            const errorRecibido = vi.fn();

            endpoint.ejecutar().subscribe({
              next: () => {
                throw new Error('Se esperaba un error');
              },
              error: errorRecibido,
            });

            const req = httpMock.expectOne(
              solicitud =>
                solicitud.url === `${apiUrl}/${endpoint.ruta}`,
            );

            req.flush(null, {
              status,
              statusText,
            });

            expect(errorRecibido).toHaveBeenCalledTimes(1);

            expect(errorRecibido)
              .toHaveBeenCalledWith(
                expect.objectContaining({
                  status,
                }),
              );
          },
        );

        it('debe propagar un error de conexión', () => {
          const errorRecibido = vi.fn();

          endpoint.ejecutar().subscribe({
            next: () => {
              throw new Error('Se esperaba un error');
            },
            error: errorRecibido,
          });

          const req = httpMock.expectOne(
            solicitud =>
              solicitud.url === `${apiUrl}/${endpoint.ruta}`,
          );

          req.error(new ProgressEvent('error'));

          expect(errorRecibido).toHaveBeenCalledTimes(1);

          expect(errorRecibido)
            .toHaveBeenCalledWith(
              expect.objectContaining({
                status: 0,
              }),
            );
        });
      });
    }

    it('debe conservar el error de un período superior a 366 días', () => {
      const mensaje =
        'El período no puede superar los 366 días.';

      const periodo = {
        desde: '2025-01-01T00:00:00Z',
        hasta: '2026-12-01T00:00:00Z',
      };

      service.getReporteVentas(periodo).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(400);
          expect(error.error).toBe(mensaje);
        },
      });

      verificarPeriodo('ventas', periodo).flush(mensaje, {
        status: 400,
        statusText: 'Bad Request',
      });
    });

    it('debe conservar el error de fechas invertidas', () => {
      const mensaje =
        'La fecha desde debe ser anterior a la fecha hasta.';

      const periodo = {
        desde: filtros.hasta,
        hasta: filtros.desde,
      };

      service.getReporteCompras(periodo).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(400);
          expect(error.error).toBe(mensaje);
        },
      });

      verificarPeriodo('compras', periodo).flush(mensaje, {
        status: 400,
        statusText: 'Bad Request',
      });
    });

    it('debe conservar el error de un límite inválido', () => {
      const mensaje =
        'El límite debe estar entre 1 y 100 productos.';

      service.getProductosMasVendidos({
        ...filtros,
        limite: 101,
      }).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(400);
          expect(error.error).toBe(mensaje);
        },
      });

      const req = verificarPeriodo(
        'productos-mas-vendidos',
      );

      expect(req.request.params.get('limite')).toBe('101');

      req.flush(mensaje, {
        status: 400,
        statusText: 'Bad Request',
      });
    });

    it('debe conservar el error de una página inválida', () => {
      const mensaje =
        'La página debe ser mayor que cero.';

      service.getReporteStockBajo({
        pagina: 0,
      }).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(400);
          expect(error.error).toBe(mensaje);
        },
      });

      httpMock.expectOne(
        `${apiUrl}/stock-bajo?pagina=0`,
      ).flush(mensaje, {
        status: 400,
        statusText: 'Bad Request',
      });
    });

    it('debe conservar el error de un tamaño de página inválido', () => {
      const mensaje =
        'El tamaño de página debe estar entre 1 y 100.';

      service.getReporteStockBajo({
        tamanoPagina: 101,
      }).subscribe({
        next: () => {
          throw new Error('Se esperaba un error');
        },
        error: (error: HttpErrorResponse) => {
          expect(error.status).toBe(400);
          expect(error.error).toBe(mensaje);
        },
      });

      httpMock.expectOne(
        `${apiUrl}/stock-bajo?tamanoPagina=101`,
      ).flush(mensaje, {
        status: 400,
        statusText: 'Bad Request',
      });
    });
  });
});