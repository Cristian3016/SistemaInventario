export type TipoDocumentoCliente = 'DNI' | 'CUIT';

export interface Cliente {
  id: number;
  nombreRazonSocial: string;
  tipoDocumento: TipoDocumentoCliente | null;
  numeroDocumento: string | null;
  email: string | null;
  telefono: string | null;
  direccion: string | null;
  activo: boolean;
  fechaCreacion: string;
}

export interface CrearClienteDto {
  nombreRazonSocial: string;
  tipoDocumento: TipoDocumentoCliente | null;
  numeroDocumento: string | null;
  email: string | null;
  telefono: string | null;
  direccion: string | null;
}

export type ActualizarClienteDto = CrearClienteDto;

export interface ClienteRespuesta extends Cliente {
  mensaje: string;
}

export interface ClienteEstadoRespuesta {
  mensaje: string;
  clienteId: number;
  activo: boolean;
}

export interface ClienteFiltros {
  activo?: boolean;
  buscar?: string;
}