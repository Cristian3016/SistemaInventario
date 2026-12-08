import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

import {
  Compra,
  CompraDetalle,
  CrearCompraDto,
  AgregarDetalleCompraDto,
  ActualizarDetalleCompraDto,
  CrearCompraRespuesta,
  AgregarDetalleCompraRespuesta,
  ActualizarDetalleCompraRespuesta,
  EliminarDetalleCompraRespuesta,
  ConfirmarCompraRespuesta,
  AnularCompraRespuesta,
  FiltrosCompra,
  ProveedorCompra,
  ProductoCompra
} from '../../models/compra.model';

@Injectable({
  providedIn: 'root',
})
export class CompraService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/compras`;

  getCompras(
    filtros: FiltrosCompra = {},
  ): Observable<Compra[]> {
    let params = new HttpParams();

    if (filtros.proveedorId !== undefined) {
      params = params.set(
        'proveedorId',
        filtros.proveedorId,
      );
    }

    if (filtros.estado !== undefined) {
      params = params.set(
        'estado',
        filtros.estado,
      );
    }

    return this.http.get<Compra[]>(
      this.apiUrl,
      { params },
    );
  }

  getCompraPorId(
    id: number,
  ): Observable<CompraDetalle> {
    return this.http.get<CompraDetalle>(
      `${this.apiUrl}/${id}`,
    );
  }

  crearCompra(
    datos: CrearCompraDto,
  ): Observable<CrearCompraRespuesta> {
    return this.http.post<CrearCompraRespuesta>(
      this.apiUrl,
      datos,
    );
  }

  agregarDetalle(
    compraId: number,
    datos: AgregarDetalleCompraDto,
  ): Observable<AgregarDetalleCompraRespuesta> {
    return this.http.post<AgregarDetalleCompraRespuesta>(
      `${this.apiUrl}/${compraId}/detalles`,
      datos,
    );
  }

  actualizarDetalle(
    compraId: number,
    detalleId: number,
    datos: ActualizarDetalleCompraDto,
  ): Observable<ActualizarDetalleCompraRespuesta> {
    return this.http.put<ActualizarDetalleCompraRespuesta>(
      `${this.apiUrl}/${compraId}/detalles/${detalleId}`,
      datos,
    );
  }

  eliminarDetalle(
    compraId: number,
    detalleId: number,
  ): Observable<EliminarDetalleCompraRespuesta> {
    return this.http.delete<EliminarDetalleCompraRespuesta>(
      `${this.apiUrl}/${compraId}/detalles/${detalleId}`,
    );
  }

  confirmarCompra(
    id: number,
  ): Observable<ConfirmarCompraRespuesta> {
    return this.http.patch<ConfirmarCompraRespuesta>(
      `${this.apiUrl}/${id}/confirmar`,
      null,
    );
  }

  anularCompra(
    id: number,
  ): Observable<AnularCompraRespuesta> {
    return this.http.patch<AnularCompraRespuesta>(
      `${this.apiUrl}/${id}/anular`,
      null,
    );
  }
  getProveedoresCompra(): Observable<ProveedorCompra[]> {
  return this.http.get<ProveedorCompra[]>(
    `${this.apiUrl}/proveedores`
  );
}

getProductosCompra(
  proveedorId: number
): Observable<ProductoCompra[]> {
  return this.http.get<ProductoCompra[]>(
    `${this.apiUrl}/proveedores/${proveedorId}/productos`
  );
}
}