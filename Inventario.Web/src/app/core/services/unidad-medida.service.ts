import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { UnidadMedida } from '../../models/unidad-medida.model';

@Injectable({
  providedIn: 'root'
})
export class UnidadMedidaService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/UnidadesMedida`;

  obtenerUnidadesMedida(): Observable<UnidadMedida[]> {
    return this.http.get<UnidadMedida[]>(this.apiUrl);
  }

  obtenerUnidadMedidaPorId(id: number): Observable<UnidadMedida> {
    return this.http.get<UnidadMedida>(`${this.apiUrl}/${id}`);
  }
}