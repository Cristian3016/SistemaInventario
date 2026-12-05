import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

import {
  MovimientoStock,
  RegistrarMovimientoStockDto,
  MovimientoStockRespuesta,
  ProductoMovimientoStock,
} from '../../models/movimiento-stock.model';

@Injectable({
  providedIn: 'root',
})
export class MovimientoStockService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl =
    `${environment.apiUrl}/MovimientosStock`;

  getMovimientos(): Observable<MovimientoStock[]> {
    return this.http.get<MovimientoStock[]>(this.apiUrl);
  }

  obtenerProductosParaMovimiento(): Observable<ProductoMovimientoStock[]> {
    return this.http.get<ProductoMovimientoStock[]>(
      `${this.apiUrl}/productos`,
    );
  }

  registrarMovimiento(
    datos: RegistrarMovimientoStockDto,
  ): Observable<MovimientoStockRespuesta> {
    return this.http.post<MovimientoStockRespuesta>(
      this.apiUrl,
      datos,
    );
  }
}