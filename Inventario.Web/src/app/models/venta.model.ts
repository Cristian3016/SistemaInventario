export type EstadoVenta = 'Borrador' | 'Confirmada' | 'Anulada';

export interface Venta {
  id: number;
  clienteId: number | null;
  cliente: string;
  fechaVenta: string;
  numeroComprobante: string | null;
  estado: EstadoVenta;
  total: number;
}

export interface VentaListado extends Venta {
  cantidadProductos: number;
}

export interface DetalleVenta {
  id: number;
  productoId: number;
  producto: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface VentaDetalle extends Venta {
  detalles: DetalleVenta[];
}

export interface CrearVentaDto {
  clienteId: number | null;
  numeroComprobante: string | null;
}

export interface AgregarDetalleVentaDto {
  productoId: number;
  cantidad: number;
  precioUnitario: number;
}

export interface ActualizarDetalleVentaDto {
  cantidad: number;
  precioUnitario: number;
}

export interface CrearVentaResponse extends Venta {
  mensaje: string;
}

export interface AgregarDetalleVentaResponse {
  mensaje: string;
  id: number;
  ventaId: number;
  productoId: number;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  totalVenta: number;
}

export interface ActualizarDetalleVentaResponse {
  mensaje: string;
  id: number;
  ventaId: number;
  productoId: number;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  totalVenta: number;
}

export interface EliminarDetalleVentaResponse {
  mensaje: string;
  ventaId: number;
  detalleId: number;
  totalVenta: number;
}

export interface ConfirmarVentaResponse {
  mensaje: string;
  ventaId: number;
  estado: 'Confirmada';
  movimientosRegistrados: number;
}

export interface AnularVentaResponse {
  mensaje: string;
  ventaId: number;
  estado: 'Anulada';
}

export interface FiltrosVenta {
  clienteId?: number;
  estado?: EstadoVenta;
}
export interface ClienteVenta {
  id: number;
  nombreRazonSocial: string;
  numeroDocumento: string | null;
}

export interface ProductoVenta {
  id: number;
  nombre: string;
  codigoSku: string;
  precio: number;
  stock: number;
  unidadMedida: string | null;
  permiteFracciones: boolean;
}