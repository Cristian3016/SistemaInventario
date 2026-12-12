import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

import {
  Caja,
  AbrirCajaDto,
  CerrarCajaDto,
  AbrirCajaResponse,
  CerrarCajaResponse,
  ResumenCaja,
  FiltrosCaja,
} from '../../models/caja.model';

@Injectable({
  providedIn: 'root',
})
export class CajaService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/cajas`;

  getCajas(
    filtros: FiltrosCaja = {},
  ): Observable<Caja[]> {
    let params = new HttpParams();

    if (filtros.estado !== undefined) {
      params = params.set(
        'estado',
        filtros.estado,
      );
    }

    return this.http.get<Caja[]>(
      this.apiUrl,
      { params },
    );
  }

  getCajaAbierta(): Observable<Caja> {
    return this.http.get<Caja>(
      `${this.apiUrl}/abierta`,
    );
  }

  getCajaPorId(
    id: number,
  ): Observable<Caja> {
    return this.http.get<Caja>(
      `${this.apiUrl}/${id}`,
    );
  }

  getResumenCaja(
    id: number,
  ): Observable<ResumenCaja> {
    return this.http.get<ResumenCaja>(
      `${this.apiUrl}/${id}/resumen`,
    );
  }

  abrirCaja(
    datos: AbrirCajaDto,
  ): Observable<AbrirCajaResponse> {
    return this.http.post<AbrirCajaResponse>(
      `${this.apiUrl}/abrir`,
      datos,
    );
  }

  cerrarCaja(
    id: number,
    datos: CerrarCajaDto,
  ): Observable<CerrarCajaResponse> {
    return this.http.patch<CerrarCajaResponse>(
      `${this.apiUrl}/${id}/cerrar`,
      datos,
    );
  }
}