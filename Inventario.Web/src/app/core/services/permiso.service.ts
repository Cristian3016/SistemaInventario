import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Permiso,
  PermisoFiltros,
} from '../../models/permiso.model';

@Injectable({
  providedIn: 'root',
})
export class PermisoService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/permisos`;

  getPermisos(filtros: PermisoFiltros = {}): Observable<Permiso[]> {
    let params = new HttpParams();

    if (filtros.activo !== undefined) {
      params = params.set('activo', filtros.activo);
    }

    const buscar = filtros.buscar?.trim();

    if (buscar) {
      params = params.set('buscar', buscar);
    }

    return this.http.get<Permiso[]>(this.apiUrl, { params });
  }

  getPermisoPorId(id: number): Observable<Permiso> {
    return this.http.get<Permiso>(`${this.apiUrl}/${id}`);
  }
}