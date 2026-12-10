import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

import { MetodoPago } from '../../models/metodo-pago.model';

@Injectable({
  providedIn: 'root',
})
export class MetodoPagoService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/metodospago`;

  getMetodosPago(
    activo?: boolean,
  ): Observable<MetodoPago[]> {
    let params = new HttpParams();

    if (activo !== undefined) {
      params = params.set('activo', activo);
    }

    return this.http.get<MetodoPago[]>(
      this.apiUrl,
      { params },
    );
  }

  getMetodoPagoPorId(
    id: number,
  ): Observable<MetodoPago> {
    return this.http.get<MetodoPago>(
      `${this.apiUrl}/${id}`,
    );
  }
}