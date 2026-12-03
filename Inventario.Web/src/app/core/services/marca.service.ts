import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

import {
  Marca,
  CrearMarcaRequest,
  ActualizarMarcaRequest
} from '../../models/marca.model';

@Injectable({
  providedIn: 'root'
})
export class MarcaService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/Marcas`;

  obtenerMarcas(): Observable<Marca[]> {
    return this.http.get<Marca[]>(this.apiUrl);
  }

  obtenerMarcaPorId(id: number): Observable<Marca> {
    return this.http.get<Marca>(`${this.apiUrl}/${id}`);
  }

  crearMarca(datos: CrearMarcaRequest): Observable<Marca> {
    return this.http.post<Marca>(this.apiUrl, datos);
  }

  actualizarMarca(
    id: number,
    datos: ActualizarMarcaRequest
  ): Observable<void> {
    return this.http.put<void>(
      `${this.apiUrl}/${id}`,
      datos
    );
  }

  eliminarMarca(id: number): Observable<void> {
    return this.http.delete<void>(
      `${this.apiUrl}/${id}`
    );
  }
}