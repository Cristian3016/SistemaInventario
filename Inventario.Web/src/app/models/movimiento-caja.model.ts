export enum TipoMovimientoCaja {
  Ingreso = 1,
  Egreso = 2,
}

export type NombreTipoMovimientoCaja =
  | 'Ingreso'
  | 'Egreso';

export interface MovimientoCaja {
  id: number;
  cajaId: number;
  tipo: TipoMovimientoCaja;
  tipoMovimiento: NombreTipoMovimientoCaja;
  monto: number;
  concepto: string;
  observacion: string | null;
  fechaMovimiento: string;
}

export interface RegistrarMovimientoCajaDto {
  tipo: TipoMovimientoCaja;
  monto: number;
  concepto: string;
  observacion: string | null;
}

export interface RegistrarMovimientoCajaResponse
  extends MovimientoCaja {
  mensaje: string;
  efectivoAnterior: number;
  efectivoDisponible: number;
}

export interface FiltrosMovimientoCaja {
  tipo?: TipoMovimientoCaja;
}