import { Injectable, inject } from '@angular/core';
import {
  HttpClient,
  HttpParams
} from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Proveedor,
  CrearProveedorRequest,
  ActualizarProveedorRequest,
  ProveedorPatchRequest,
  ProveedorEstadoResponse,
  ProveedorFiltros,
  ProductoProveedor,
  VincularProductoProveedorRequest,
  VincularProductoProveedorResponse,
  DesvincularProductoProveedorResponse,
  ProveedorPorProducto
} from '../../models/proveedor.model';

@Injectable({
  providedIn: 'root'
})
export class ProveedorService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Proveedores`;

  obtenerProveedores(
    filtros: ProveedorFiltros = {}
  ): Observable<Proveedor[]> {
    let params = new HttpParams();

    if (filtros.activo !== undefined) {
      params = params.set('activo', filtros.activo);
    }

    const buscar = filtros.buscar?.trim();

    if (buscar) {
      params = params.set('buscar', buscar);
    }

    return this.http.get<Proveedor[]>(this.apiUrl, { params });
  }

  obtenerProveedorPorId(id: number): Observable<Proveedor> {
    return this.http.get<Proveedor>(`${this.apiUrl}/${id}`);
  }

  crearProveedor(
    proveedor: CrearProveedorRequest
  ): Observable<Proveedor> {
    return this.http.post<Proveedor>(
      this.apiUrl,
      proveedor
    );
  }

  actualizarProveedor(
    id: number,
    proveedor: ActualizarProveedorRequest
  ): Observable<void> {
    return this.http.put<void>(
      `${this.apiUrl}/${id}`,
      proveedor
    );
  }

  actualizarParcialProveedor(
    id: number,
    datos: ProveedorPatchRequest
  ): Observable<Proveedor> {
    return this.http.patch<Proveedor>(
      `${this.apiUrl}/${id}`,
      datos
    );
  }

  activarProveedor(
    id: number
  ): Observable<ProveedorEstadoResponse> {
    return this.http.patch<ProveedorEstadoResponse>(
      `${this.apiUrl}/${id}/activar`,
      null
    );
  }

  desactivarProveedor(
    id: number
  ): Observable<ProveedorEstadoResponse> {
    return this.http.patch<ProveedorEstadoResponse>(
      `${this.apiUrl}/${id}/desactivar`,
      null
    );
  }

  obtenerProductosPorProveedor(
    id: number
  ): Observable<ProductoProveedor[]> {
    return this.http.get<ProductoProveedor[]>(
      `${this.apiUrl}/${id}/productos`
    );
  }

  obtenerProveedoresPorProducto(
    productoId: number
  ): Observable<ProveedorPorProducto[]> {
    return this.http.get<ProveedorPorProducto[]>(
      `${this.apiUrl}/producto/${productoId}`
    );
  }

  vincularProductoProveedor(
    datos: VincularProductoProveedorRequest
  ): Observable<VincularProductoProveedorResponse> {
    return this.http.post<VincularProductoProveedorResponse>(
      `${this.apiUrl}/vincular-producto`,
      datos
    );
  }

  desvincularProductoProveedor(
    proveedorId: number,
    productoId: number
  ): Observable<DesvincularProductoProveedorResponse> {
    return this.http.delete<DesvincularProductoProveedorResponse>(
      `${this.apiUrl}/${proveedorId}/productos/${productoId}`
    );
  }
}