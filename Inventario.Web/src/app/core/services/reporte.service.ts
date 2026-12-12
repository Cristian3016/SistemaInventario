import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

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
  FiltrosProductosMasVendidos,
  FiltrosStockBajo,
} from '../../models/reporte.model';

@Injectable({
  providedIn: 'root',
})
export class ReporteService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/reportes`;

  getResumenGeneral(): Observable<ReporteResumenGeneralDto> {
    return this.http.get<ReporteResumenGeneralDto>(
      `${this.apiUrl}/resumen`,
    );
  }

  getReporteVentas(
    filtros: FiltrosPeriodoReporte,
  ): Observable<ReporteVentasDto> {
    return this.http.get<ReporteVentasDto>(
      `${this.apiUrl}/ventas`,
      {
        params: this.crearParametrosPeriodo(filtros),
      },
    );
  }

  getReporteCompras(
    filtros: FiltrosPeriodoReporte,
  ): Observable<ReporteComprasDto> {
    return this.http.get<ReporteComprasDto>(
      `${this.apiUrl}/compras`,
      {
        params: this.crearParametrosPeriodo(filtros),
      },
    );
  }

  getProductosMasVendidos(
    filtros: FiltrosProductosMasVendidos,
  ): Observable<ReporteProductosMasVendidosDto> {
    let params = this.crearParametrosPeriodo(filtros);

    if (filtros.limite !== undefined) {
      params = params.set('limite', filtros.limite);
    }

    return this.http.get<ReporteProductosMasVendidosDto>(
      `${this.apiUrl}/productos-mas-vendidos`,
      { params },
    );
  }

  getReporteStockBajo(
    filtros: FiltrosStockBajo = {},
  ): Observable<ReporteStockBajoDto> {
    let params = new HttpParams();

    if (filtros.pagina !== undefined) {
      params = params.set('pagina', filtros.pagina);
    }

    if (filtros.tamanoPagina !== undefined) {
      params = params.set(
        'tamanoPagina',
        filtros.tamanoPagina,
      );
    }

    return this.http.get<ReporteStockBajoDto>(
      `${this.apiUrl}/stock-bajo`,
      { params },
    );
  }

  getValorizacionInventario():
    Observable<ReporteValorizacionInventarioDto> {
    return this.http.get<ReporteValorizacionInventarioDto>(
      `${this.apiUrl}/valorizacion-inventario`,
    );
  }

  getCobrosPorMetodo(
    filtros: FiltrosPeriodoReporte,
  ): Observable<ReporteCobrosPorMetodoDto> {
    return this.http.get<ReporteCobrosPorMetodoDto>(
      `${this.apiUrl}/cobros-por-metodo`,
      {
        params: this.crearParametrosPeriodo(filtros),
      },
    );
  }

  getReporteCajas(
    filtros: FiltrosPeriodoReporte,
  ): Observable<ReporteCajasDto> {
    return this.http.get<ReporteCajasDto>(
      `${this.apiUrl}/cajas`,
      {
        params: this.crearParametrosPeriodo(filtros),
      },
    );
  }

  private crearParametrosPeriodo(
    filtros: FiltrosPeriodoReporte,
  ): HttpParams {
    return new HttpParams()
      .set('desde', filtros.desde)
      .set('hasta', filtros.hasta);
  }
}