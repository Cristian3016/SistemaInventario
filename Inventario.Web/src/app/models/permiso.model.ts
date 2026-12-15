export interface PermisoBase {
  id: number;
  nombre: string;
  codigo: string;
  descripcion: string;
  activo: boolean;
}

export interface Permiso extends PermisoBase {
  fechaCreacion: string;
}

export interface PermisoAsignado extends PermisoBase {
  fechaAsignacion: string;
}

export interface PermisoFiltros {
  activo?: boolean;
  buscar?: string;
}