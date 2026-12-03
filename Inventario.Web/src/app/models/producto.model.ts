export interface Producto {
  id: number;
  nombre: string;
  descripcion: string;
  codigoSku: string | null;
  precio: number;
  stock: number;
  stockMinimo: number;
  fechaCreacion: string;
  activo: boolean;
  categoriaId: number | null;
  categoria?: {
  id: number;
  nombre: string;
} | null;

unidadMedida?: {
  id: number;
  nombre: string;
  abreviatura: string;
  permiteFracciones: boolean;
} | null;

marca?: {
  id: number;
  nombre: string;
  descripcion?: string | null;
} | null;
  unidadMedidaId: number | null;
  marcaId: number | null;
}

export interface CrearProducto {
  nombre: string;
  descripcion: string;
  codigoSku: string | null;
  precio: number;
  stock: number;
  stockMinimo: number;
  categoriaId: number | null;
  unidadMedidaId: number | null;
  marcaId: number | null;
}

export interface ActualizarProducto extends CrearProducto {}

export interface EstadoProductoResponse {
  mensaje: string;
  productoId: number;
  nombre: string;
  activo: boolean;
}