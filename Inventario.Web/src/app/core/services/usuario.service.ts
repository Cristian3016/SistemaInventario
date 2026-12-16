import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ActualizarUsuarioDto,
  AsignarRolUsuarioResponse,
  CambiarPasswordDto,
  CambiarPasswordResponse,
  CrearUsuarioDto,
  QuitarRolUsuarioResponse,
  Usuario,
  UsuarioEstadoResponse,
  UsuarioFiltros,
  UsuarioPermisosResponse,
  UsuarioResponse,
  UsuarioRolesResponse,
} from '../../models/usuario.model';

@Injectable({
  providedIn: 'root',
})
export class UsuarioService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/usuarios`;

  getUsuarios(filtros: UsuarioFiltros = {}): Observable<Usuario[]> {
    let params = new HttpParams();

    if (filtros.activo !== undefined) {
      params = params.set('activo', filtros.activo);
    }

    const buscar = filtros.buscar?.trim();

    if (buscar) {
      params = params.set('buscar', buscar);
    }

    return this.http.get<Usuario[]>(this.apiUrl, { params });
  }

  getUsuarioPorId(id: number): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.apiUrl}/${id}`);
  }

  crearUsuario(datos: CrearUsuarioDto): Observable<UsuarioResponse> {
    return this.http.post<UsuarioResponse>(this.apiUrl, datos);
  }

  actualizarUsuario(
    id: number,
    datos: ActualizarUsuarioDto,
  ): Observable<UsuarioResponse> {
    return this.http.put<UsuarioResponse>(
      `${this.apiUrl}/${id}`,
      datos,
    );
  }

  activarUsuario(id: number): Observable<UsuarioEstadoResponse> {
    return this.http.patch<UsuarioEstadoResponse>(
      `${this.apiUrl}/${id}/activar`,
      null,
    );
  }

  desactivarUsuario(id: number): Observable<UsuarioEstadoResponse> {
    return this.http.patch<UsuarioEstadoResponse>(
      `${this.apiUrl}/${id}/desactivar`,
      null,
    );
  }

  cambiarPassword(
    id: number,
    datos: CambiarPasswordDto,
  ): Observable<CambiarPasswordResponse> {
    return this.http.patch<CambiarPasswordResponse>(
      `${this.apiUrl}/${id}/cambiar-password`,
      datos,
    );
  }

  getRolesDelUsuario(id: number): Observable<UsuarioRolesResponse> {
    return this.http.get<UsuarioRolesResponse>(
      `${this.apiUrl}/${id}/roles`,
    );
  }

  asignarRol(
    id: number,
    rolId: number,
  ): Observable<AsignarRolUsuarioResponse> {
    return this.http.post<AsignarRolUsuarioResponse>(
      `${this.apiUrl}/${id}/roles/${rolId}`,
      null,
    );
  }

  quitarRol(
    id: number,
    rolId: number,
  ): Observable<QuitarRolUsuarioResponse> {
    return this.http.delete<QuitarRolUsuarioResponse>(
      `${this.apiUrl}/${id}/roles/${rolId}`,
    );
  }

  getPermisosDelUsuario(id: number): Observable<UsuarioPermisosResponse> {
    return this.http.get<UsuarioPermisosResponse>(
      `${this.apiUrl}/${id}/permisos`,
    );
  }
}