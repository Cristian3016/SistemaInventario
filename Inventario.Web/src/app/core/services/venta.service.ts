import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

import {
  VentaListado,
  VentaDetalle,
  CrearVentaDto,
  AgregarDetalleVentaDto,
  ActualizarDetalleVentaDto,
  CrearVentaResponse,
  AgregarDetalleVentaResponse,
  ActualizarDetalleVentaResponse,
  EliminarDetalleVentaResponse,
  ConfirmarVentaResponse,
  AnularVentaResponse,
  FiltrosVenta,
  ClienteVenta,
  ProductoVenta,
} from '../../models/venta.model';

@Injectable({
  providedIn: 'root',
})
export class VentaService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/ventas`;

  getVentas(
    filtros: FiltrosVenta = {},
  ): Observable<VentaListado[]> {
    let params = new HttpParams();

    if (filtros.clienteId !== undefined) {
      params = params.set(
        'clienteId',
        filtros.clienteId,
      );
    }

    if (filtros.estado !== undefined) {
      params = params.set(
        'estado',
        filtros.estado,
      );
    }

    return this.http.get<VentaListado[]>(
      this.apiUrl,
      { params },
    );
  }

  getVentaPorId(
    id: number,
  ): Observable<VentaDetalle> {
    return this.http.get<VentaDetalle>(
      `${this.apiUrl}/${id}`,
    );
  }

  crearVenta(
    datos: CrearVentaDto,
  ): Observable<CrearVentaResponse> {
    return this.http.post<CrearVentaResponse>(
      this.apiUrl,
      datos,
    );
  }

  agregarDetalle(
    ventaId: number,
    datos: AgregarDetalleVentaDto,
  ): Observable<AgregarDetalleVentaResponse> {
    return this.http.post<AgregarDetalleVentaResponse>(
      `${this.apiUrl}/${ventaId}/detalles`,
      datos,
    );
  }

  actualizarDetalle(
    ventaId: number,
    detalleId: number,
    datos: ActualizarDetalleVentaDto,
  ): Observable<ActualizarDetalleVentaResponse> {
    return this.http.put<ActualizarDetalleVentaResponse>(
      `${this.apiUrl}/${ventaId}/detalles/${detalleId}`,
      datos,
    );
  }

  eliminarDetalle(
    ventaId: number,
    detalleId: number,
  ): Observable<EliminarDetalleVentaResponse> {
    return this.http.delete<EliminarDetalleVentaResponse>(
      `${this.apiUrl}/${ventaId}/detalles/${detalleId}`,
    );
  }

  confirmarVenta(
    id: number,
  ): Observable<ConfirmarVentaResponse> {
    return this.http.patch<ConfirmarVentaResponse>(
      `${this.apiUrl}/${id}/confirmar`,
      null,
    );
  }

  anularVenta(
    id: number,
  ): Observable<AnularVentaResponse> {
    return this.http.patch<AnularVentaResponse>(
      `${this.apiUrl}/${id}/anular`,
      null,
    );
  }

  getClientesVenta(): Observable<ClienteVenta[]> {
    return this.http.get<ClienteVenta[]>(
      `${this.apiUrl}/clientes`,
    );
  }

  getProductosVenta(): Observable<ProductoVenta[]> {
    return this.http.get<ProductoVenta[]>(
      `${this.apiUrl}/productos`,
    );
  }
}