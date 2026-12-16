export type EstadoCaja =
  | 'Abierta'
  | 'Cerrada';

export type ResultadoArqueo =
  | 'Sobrante'
  | 'Faltante'
  | 'Caja cuadrada';

export interface Caja {
  id: number;
  fechaApertura: string;
  fechaCierre: string | null;
  montoInicial: number;
  montoEsperado: number | null;
  montoReal: number | null;
  diferencia: number | null;
  estado: EstadoCaja;
  observaciones: string | null;
}

export interface AbrirCajaDto {
  montoInicial: number;
  observaciones: string | null;
}

export interface CerrarCajaDto {
  montoReal: number;
  observaciones: string | null;
}

export interface AbrirCajaResponse {
  mensaje: string;
  id: number;
  fechaApertura: string;
  montoInicial: number;
  estado: 'Abierta';
  observaciones: string | null;
}

export interface CerrarCajaResponse {
  mensaje: string;
  id: number;
  fechaApertura: string;
  fechaCierre: string;
  montoInicial: number;
  cobrosEfectivo: number;
  totalIngresos: number;
  totalEgresos: number;
  montoEsperado: number;
  montoReal: number;
  diferencia: number;
  estado: 'Cerrada';
  observaciones: string | null;
  resultadoArqueo: ResultadoArqueo;
}

export interface CobroPorMetodo {
  metodoPagoId: number;
  metodoPago: string;
  esEfectivo: boolean;
  cantidadPagos: number;
  total: number;
}

export interface ResumenCaja {
  cajaId: number;
  estado: EstadoCaja;
  fechaApertura: string;
  fechaCierre: string | null;
  montoInicial: number;
  totalCobros: number;
  cobrosEfectivo: number;
  cobrosElectronicos: number;
  totalIngresos: number;
  totalEgresos: number;
  efectivoDisponible: number | null;
  montoEsperado: number;
  montoReal: number | null;
  diferencia: number | null;
  cobrosPorMetodo: CobroPorMetodo[];
}

export interface FiltrosCaja {
  estado?: EstadoCaja;
}