export interface Proveedor {
  id: number;
  razonSocial: string;
  nombreFantasia: string;
  cuit: string | null;
  email: string | null;
  telefono: string | null;
  direccion: string | null;
  contacto: string | null;
  activo: boolean;
  fechaCreacion: string;
}

export interface CrearProveedorRequest {
  razonSocial: string;
  nombreFantasia: string;
  cuit: string | null;
  email: string | null;
  telefono: string | null;
  direccion: string | null;
  contacto: string | null;
}

export interface ActualizarProveedorRequest
  extends CrearProveedorRequest {}

export interface ProveedorPatchRequest
  extends Partial<CrearProveedorRequest> {}

export interface ProveedorEstadoResponse {
  mensaje: string;
  proveedorId: number;
  razonSocial: string;
  activo: boolean;
}

export interface ProveedorFiltros {
  activo?: boolean;
  buscar?: string;
}

export interface ProductoProveedor {
  id: number;
  nombre: string;
  descripcion: string;
  codigoSku: string | null;
  precio: number;
  stock: number;
  stockMinimo: number;
  activo: boolean;
}

export interface VincularProductoProveedorRequest {
  productoId: number;
  proveedorId: number;
}

export interface VincularProductoProveedorResponse {
  mensaje: string;
  id: number;
  productoId: number;
  proveedorId: number;
}

export interface DesvincularProductoProveedorResponse {
  mensaje: string;
  productoId: number;
  proveedorId: number;
}

export type ProveedorPorProducto = Omit<Proveedor, 'fechaCreacion'>;