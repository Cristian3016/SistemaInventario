export enum TipoMovimiento {
  Entrada = 1,
  Salida = 2,
}

export interface MovimientoStock {
  id: number;
  productoId: number;
  nombreProducto: string;
  tipo: TipoMovimiento;
  cantidad: number;
  observacion: string;
  fechaMovimiento: string;
}

export interface RegistrarMovimientoStockDto {
  productoId: number;
  tipo: TipoMovimiento;
  cantidad: number;
  observacion: string;
}

export interface MovimientoStockRespuesta {
  mensaje: string;
  movimientoId: number;
  productoId: number;
  tipo: TipoMovimiento;
  cantidad: number;
  stockActual: number;
}

export interface ProductoMovimientoStock {
  id: number;
  nombre: string;
  stock: number;
  activo: boolean;
  unidadMedida: string | null;
  permiteFracciones: boolean;
}