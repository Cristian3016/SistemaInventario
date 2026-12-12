import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

import {
  MovimientoCaja,
  RegistrarMovimientoCajaDto,
  RegistrarMovimientoCajaResponse,
  FiltrosMovimientoCaja,
} from '../../models/movimiento-caja.model';

@Injectable({
  providedIn: 'root',
})
export class MovimientoCajaService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/cajas`;

  getMovimientosCaja(
    cajaId: number,
    filtros: FiltrosMovimientoCaja = {},
  ): Observable<MovimientoCaja[]> {
    let params = new HttpParams();

    if (filtros.tipo !== undefined) {
      params = params.set(
        'tipo',
        filtros.tipo,
      );
    }

    return this.http.get<MovimientoCaja[]>(
      `${this.apiUrl}/${cajaId}/movimientos`,
      { params },
    );
  }

  registrarMovimiento(
    cajaId: number,
    datos: RegistrarMovimientoCajaDto,
  ): Observable<RegistrarMovimientoCajaResponse> {
    return this.http.post<RegistrarMovimientoCajaResponse>(
      `${this.apiUrl}/${cajaId}/movimientos`,
      datos,
    );
  }
}