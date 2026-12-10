import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';

import {
  PagosVentaResponse,
  RegistrarPagoVentaDto,
  RegistrarPagoVentaResponse,
} from '../../models/pago-venta.model';

@Injectable({
  providedIn: 'root',
})
export class PagoVentaService {
  private readonly http = inject(HttpClient);

  private readonly apiUrl = `${environment.apiUrl}/ventas`;

  getPagosVenta(
    ventaId: number,
  ): Observable<PagosVentaResponse> {
    return this.http.get<PagosVentaResponse>(
      `${this.apiUrl}/${ventaId}/pagos`,
    );
  }

  registrarPago(
    ventaId: number,
    datos: RegistrarPagoVentaDto,
  ): Observable<RegistrarPagoVentaResponse> {
    return this.http.post<RegistrarPagoVentaResponse>(
      `${this.apiUrl}/${ventaId}/pagos`,
      datos,
    );
  }
}