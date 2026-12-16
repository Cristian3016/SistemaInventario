import { EstadoVenta } from './venta.model';

export type EstadoPago =
  | 'Sin confirmar'
  | 'Pendiente'
  | 'Pago parcial'
  | 'Pagada'
  | 'No corresponde';

export interface PagoVenta {
  id: number;
  cajaId: number;
  metodoPagoId: number;
  metodoPago: string;
  esEfectivo: boolean;
  monto: number;
  referenciaOperacion: string | null;
  fechaPago: string;
}

export interface PagosVentaResponse {
  ventaId: number;
  estadoVenta: EstadoVenta;
  totalVenta: number;
  totalPagado: number;
  saldoPendiente: number;
  estadoPago: EstadoPago;
  cantidadPagos: number;
  pagos: PagoVenta[];
}

export interface RegistrarPagoVentaDto {
  metodoPagoId: number;
  monto: number;
  referenciaOperacion: string | null;
}

export interface RegistrarPagoVentaResponse extends PagoVenta {
  mensaje: string;
  ventaId: number;
  totalVenta: number;
  totalPagado: number;
  saldoPendiente: number;
  estadoPago: 'Pagada' | 'Pago parcial';
}