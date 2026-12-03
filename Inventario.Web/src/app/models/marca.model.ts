export interface Marca {
  id: number;
  nombre: string;
  descripcion?: string;
}

export interface CrearMarcaRequest {
  nombre: string;
  descripcion: string;
}

export interface ActualizarMarcaRequest {
  nombre: string;
  descripcion: string;
}