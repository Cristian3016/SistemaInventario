import { PermisoAsignado } from './permiso.model';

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

export interface CrearRolRequest {
  nombre: string;
  descripcion: string;
}

export interface ActualizarRolRequest {
  nombre: string;
  descripcion: string;
}

export interface RolRespuesta extends Rol {
  mensaje: string;
}

export interface EstadoRolRespuesta {
  mensaje: string;
  id: number;
  nombre: string;
  activo: boolean;
}

export interface RolPermisos {
  id: number;
  nombre: string;
  activo: boolean;
  cantidadPermisos: number;
  permisos: PermisoAsignado[];
}

export interface RolPermisoRespuesta {
  mensaje: string;
  rolId: number;
  rol: string;
  permisoId: number;
  permiso: string;
  codigo: string;
}

export interface AsignarPermisoRespuesta extends RolPermisoRespuesta {
  fechaAsignacion: string;
}