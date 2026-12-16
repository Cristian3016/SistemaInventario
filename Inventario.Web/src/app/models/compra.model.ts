export type EstadoCompra = 'Borrador' | 'Confirmada' | 'Anulada';

export interface Compra {
  id: number;
  proveedorId: number;
  proveedor: string;
  fechaCompra: string;
  numeroComprobante: string | null;
  estado: EstadoCompra;
  total: number;
  cantidadProductos: number;
}

export interface DetalleCompra {
  id: number;
  productoId: number;
  producto: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface CompraDetalle {
  id: number;
  proveedorId: number;
  proveedor: string;
  fechaCompra: string;
  numeroComprobante: string | null;
  estado: EstadoCompra;
  total: number;
  detalles: DetalleCompra[];
}

export interface CrearCompraDto {
  proveedorId: number;
  numeroComprobante: string | null;
}

export interface AgregarDetalleCompraDto {
  productoId: number;
  cantidad: number;
  precioUnitario: number;
}

export interface ActualizarDetalleCompraDto {
  cantidad: number;
  precioUnitario: number;
}

export interface CrearCompraRespuesta {
  mensaje: string;
  id: number;
  proveedorId: number;
  razonSocial: string;
  fechaCompra: string;
  numeroComprobante: string | null;
  estado: EstadoCompra;
  total: number;
}

export interface AgregarDetalleCompraRespuesta {
  mensaje: string;
  id: number;
  compraId: number;
  productoId: number;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  totalCompra: number;
}

export interface ActualizarDetalleCompraRespuesta {
  mensaje: string;
  id: number;
  compraId: number;
  productoId: number;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  totalCompra: number;
}

export interface EliminarDetalleCompraRespuesta {
  mensaje: string;
  compraId: number;
  detalleId: number;
  totalCompra: number;
}

export interface ConfirmarCompraRespuesta {
  mensaje: string;
  compraId: number;
  estado: 'Confirmada';
  movimientosRegistrados: number;
}

export interface AnularCompraRespuesta {
  mensaje: string;
  compraId: number;
  estado: 'Anulada';
}

export interface FiltrosCompra {
  proveedorId?: number;
  estado?: EstadoCompra;
}
export interface ProveedorCompra {
  id: number;
  razonSocial: string;
  cuit: string | null;
  activo: boolean;
}

export interface ProductoCompra {
  id: number;
  nombre: string;
  codigoSku: string | null;
  stock: number;
  activo: boolean;
  unidadMedida: string | null;
  abreviatura: string | null;
  permiteFracciones: boolean;
}