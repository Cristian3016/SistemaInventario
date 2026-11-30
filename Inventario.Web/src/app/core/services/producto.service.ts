import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Producto,
  CrearProducto,
  ActualizarProducto,
  EstadoProductoResponse
} from '../../models/producto.model';

@Injectable({
  providedIn: 'root'
})
export class ProductoService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Productos`;

  obtenerProductos(activo?: boolean): Observable<Producto[]> {
    let params = new HttpParams();

    if (activo !== undefined) {
      params = params.set('activo', activo);
    }

    return this.http.get<Producto[]>(this.apiUrl, { params });
  }

  obtenerProductoPorId(id: number): Observable<Producto> {
    return this.http.get<Producto>(`${this.apiUrl}/${id}`);
  }

  crearProducto(producto: CrearProducto): Observable<Producto> {
    return this.http.post<Producto>(this.apiUrl, producto);
  }

  actualizarProducto(
    id: number,
    producto: ActualizarProducto
  ): Observable<void> {
    return this.http.put<void>(
      `${this.apiUrl}/${id}`,
      producto
    );
  }

  activarProducto(id: number): Observable<EstadoProductoResponse> {
    return this.http.patch<EstadoProductoResponse>(
      `${this.apiUrl}/${id}/activar`,
      null
    );
  }

  desactivarProducto(id: number): Observable<EstadoProductoResponse> {
    return this.http.patch<EstadoProductoResponse>(
      `${this.apiUrl}/${id}/desactivar`,
      null
    );
  }

  eliminarProducto(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}