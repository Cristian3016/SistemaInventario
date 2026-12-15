import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  AuditoriaFiltros,
  AuditoriaRespuesta,
} from '../../models/auditoria.model';

@Injectable({
  providedIn: 'root',
})
export class AuditoriaService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/auditoria`;

  getAuditorias(
    filtros: AuditoriaFiltros = {},
  ): Observable<AuditoriaRespuesta> {
    let params = new HttpParams();

    if (filtros.usuarioId !== undefined) {
      params = params.set('usuarioId', filtros.usuarioId);
    }

    const accion = filtros.accion?.trim().toUpperCase();
    const entidad = filtros.entidad?.trim();
    const entidadId = filtros.entidadId?.trim();
    const desde = filtros.desde?.trim();
    const hasta = filtros.hasta?.trim();

    if (accion) {
      params = params.set('accion', accion);
    }

    if (entidad) {
      params = params.set('entidad', entidad);
    }

    if (entidadId) {
      params = params.set('entidadId', entidadId);
    }

    if (desde) {
      params = params.set('desde', desde);
    }

    if (hasta) {
      params = params.set('hasta', hasta);
    }

    params = params.set('pagina', filtros.pagina ?? 1);
    params = params.set('tamanoPagina', filtros.tamanoPagina ?? 20);

    return this.http.get<AuditoriaRespuesta>(this.apiUrl, {
      params,
    });
  }
}