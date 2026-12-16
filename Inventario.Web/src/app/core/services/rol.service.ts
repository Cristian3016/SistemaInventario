import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ActualizarRolRequest,
  AsignarPermisoRespuesta,
  CrearRolRequest,
  EstadoRolRespuesta,
  Rol,
  RolFiltros,
  RolPermisoRespuesta,
  RolPermisos,
  RolRespuesta,
} from '../../models/rol.model';

@Injectable({
  providedIn: 'root',
})
export class RolService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/roles`;

  getRoles(filtros: RolFiltros = {}): Observable<Rol[]> {
    let params = new HttpParams();

    if (filtros.activo !== undefined) {
      params = params.set('activo', filtros.activo);
    }

    const buscar = filtros.buscar?.trim();

    if (buscar) {
      params = params.set('buscar', buscar);
    }

    return this.http.get<Rol[]>(this.apiUrl, { params });
  }

  getRolPorId(id: number): Observable<Rol> {
    return this.http.get<Rol>(`${this.apiUrl}/${id}`);
  }

  crearRol(datos: CrearRolRequest): Observable<RolRespuesta> {
    return this.http.post<RolRespuesta>(this.apiUrl, datos);
  }

  actualizarRol(
    id: number,
    datos: ActualizarRolRequest,
  ): Observable<RolRespuesta> {
    return this.http.put<RolRespuesta>(`${this.apiUrl}/${id}`, datos);
  }

  activarRol(id: number): Observable<EstadoRolRespuesta> {
    return this.http.patch<EstadoRolRespuesta>(
      `${this.apiUrl}/${id}/activar`,
      null,
    );
  }

  desactivarRol(id: number): Observable<EstadoRolRespuesta> {
    return this.http.patch<EstadoRolRespuesta>(
      `${this.apiUrl}/${id}/desactivar`,
      null,
    );
  }

  getPermisosDelRol(id: number): Observable<RolPermisos> {
    return this.http.get<RolPermisos>(
      `${this.apiUrl}/${id}/permisos`,
    );
  }

  asignarPermiso(
    id: number,
    permisoId: number,
  ): Observable<AsignarPermisoRespuesta> {
    return this.http.post<AsignarPermisoRespuesta>(
      `${this.apiUrl}/${id}/permisos/${permisoId}`,
      null,
    );
  }

  quitarPermiso(
    id: number,
    permisoId: number,
  ): Observable<RolPermisoRespuesta> {
    return this.http.delete<RolPermisoRespuesta>(
      `${this.apiUrl}/${id}/permisos/${permisoId}`,
    );
  }
}