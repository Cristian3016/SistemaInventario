export interface UnidadMedida {
  id: number;
  nombre: string;
  abreviatura: string;
  permiteFracciones: boolean;
}

export interface CrearUnidadMedidaRequest {
  nombre: string;
  abreviatura: string;
  permiteFracciones: boolean;
}

export interface ActualizarUnidadMedidaRequest {
  nombre: string;
  abreviatura: string;
  permiteFracciones: boolean;
}