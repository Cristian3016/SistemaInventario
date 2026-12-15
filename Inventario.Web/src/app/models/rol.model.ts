export interface Rol {
  id: number;
  nombre: string;
  descripcion: string;
  activo: boolean;
  fechaCreacion: string;
}

export interface RolFiltros {
  activo?: boolean;
  buscar?: string;
}