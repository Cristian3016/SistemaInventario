import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Cliente,
  CrearClienteDto,
  ActualizarClienteDto,
  ClienteRespuesta,
  ClienteEstadoRespuesta,
  ClienteFiltros,
} from '../../models/cliente.model';

@Injectable({
  providedIn: 'root',
})
export class ClienteService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/clientes`;

  getClientes(filtros: ClienteFiltros = {}): Observable<Cliente[]> {
    let params = new HttpParams();

    if (filtros.activo !== undefined) {
      params = params.set('activo', filtros.activo.toString());
    }

    if (filtros.buscar?.trim()) {
      params = params.set('buscar', filtros.buscar.trim());
    }

    return this.http.get<Cliente[]>(this.apiUrl, { params });
  }

  getClientePorId(id: number): Observable<Cliente> {
    return this.http.get<Cliente>(`${this.apiUrl}/${id}`);
  }

  crearCliente(datos: CrearClienteDto): Observable<ClienteRespuesta> {
    return this.http.post<ClienteRespuesta>(this.apiUrl, datos);
  }

  actualizarCliente(
    id: number,
    datos: ActualizarClienteDto,
  ): Observable<ClienteRespuesta> {
    return this.http.put<ClienteRespuesta>(
      `${this.apiUrl}/${id}`,
      datos,
    );
  }

  activarCliente(id: number): Observable<ClienteEstadoRespuesta> {
    return this.http.patch<ClienteEstadoRespuesta>(
      `${this.apiUrl}/${id}/activar`,
      null,
    );
  }

  desactivarCliente(id: number): Observable<ClienteEstadoRespuesta> {
    return this.http.patch<ClienteEstadoRespuesta>(
      `${this.apiUrl}/${id}/desactivar`,
      null,
    );
  }
}