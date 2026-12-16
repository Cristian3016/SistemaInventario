import {
  DashboardResumenDto,
  ResumenCajaDto,
} from './dashboard.model';

import { EstadoCaja } from './caja.model';

export type {
  ReporteVentasDto,
  ReporteComprasDto,
  MovimientoComercialPorDiaDto,
} from './dashboard.model';

export type TipoReporte =
  | 'resumen'
  | 'ventas'
  | 'compras'
  | 'productos-mas-vendidos'
  | 'stock-bajo'
  | 'valorizacion-inventario'
  | 'cobros-por-metodo'
  | 'cajas';

export type CategoriaReporte =
  | 'General'
  | 'Gestión comercial'
  | 'Inventario'
  | 'Finanzas';

export interface OpcionReporte {
  id: TipoReporte;
  nombre: string;
  descripcion: string;
  categoria: CategoriaReporte;
  requierePeriodo: boolean;
}

export interface FiltrosPeriodoReporte {
  desde: string;
  hasta: string;
}

export interface FiltrosProductosMasVendidos
  extends FiltrosPeriodoReporte {
  limite?: number;
}

export interface FiltrosStockBajo {
  pagina?: number;
  tamanoPagina?: number;
}

export interface ResumenCajaAbiertaReporte {
  id: number;
  fechaApertura: string;
  montoInicial: number;
  estado: 'Abierta';
}

export interface ResumenCajaReporte
  extends ResumenCajaDto {
  datos: ResumenCajaAbiertaReporte | null;
}

export interface ReporteResumenGeneralDto
  extends DashboardResumenDto {
  caja: ResumenCajaReporte;
}

export interface ProductoMasVendidoDto {
  productoId: number;
  nombre: string;
  codigoSku: string | null;
  cantidadVendida: number;
  totalVendido: number;
  cantidadVentas: number;
}

export interface ReporteProductosMasVendidosDto {
  desde: string;
  hasta: string;
  limite: number;
  cantidadProductos: number;
  productos: ProductoMasVendidoDto[];
}

export type EstadoStockReporte =
  | 'Sin stock'
  | 'Stock bajo';

export interface ProductoStockBajoReporteDto {
  productoId: number;
  nombre: string;
  codigoSku: string | null;
  stock: number;
  stockMinimo: number;
  unidadMedidaId: number | null;
  cantidadFaltante: number;
  estado: EstadoStockReporte;
}

export interface ReporteStockBajoDto {
  pagina: number;
  tamanoPagina: number;
  totalRegistros: number;
  totalPaginas: number;
  tienePaginaAnterior: boolean;
  tienePaginaSiguiente: boolean;
  productos: ProductoStockBajoReporteDto[];
}

export interface ValorizacionProductosDto {
  cantidad: number;
  valorizacion: number;
}

export interface ReporteValorizacionInventarioDto {
  cantidadProductos: number;
  productosConStock: number;
  valorizacionTotal: number;
  productosActivos: ValorizacionProductosDto;
  productosInactivos: ValorizacionProductosDto;
  fechaConsultaUtc: string;
}

export interface CobroPorMetodoReporteDto {
  metodoPagoId: number;
  metodoPago: string;
  esEfectivo: boolean;
  cantidadPagos: number;
  total: number;
  porcentaje: number;
}

export interface ReporteCobrosPorMetodoDto {
  desde: string;
  hasta: string;
  cantidadPagos: number;
  totalCobrado: number;
  totalEfectivo: number;
  totalElectronico: number;
  metodosPago: CobroPorMetodoReporteDto[];
}

export type ResultadoArqueoReporte =
  | 'Pendiente'
  | 'Sin datos'
  | 'Caja cuadrada'
  | 'Sobrante'
  | 'Faltante';

export interface CajaReporteDto {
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
  montoEsperado: number | null;
  montoReal: number | null;
  diferencia: number | null;
  resultadoArqueo: ResultadoArqueoReporte;
}

export interface ReporteCajasDto {
  desde: string;
  hasta: string;
  cantidadCajas: number;
  cajasAbiertas: number;
  cajasCerradas: number;
  totalCobros: number;
  totalEfectivo: number;
  totalElectronico: number;
  totalIngresos: number;
  totalEgresos: number;
  cajasCuadradas: number;
  cajasConSobrante: number;
  cajasConFaltante: number;
  diferenciaTotal: number;
  cajas: CajaReporteDto[];
}