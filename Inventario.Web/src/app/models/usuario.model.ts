export interface Usuario {
  id: number;
  nombre: string;
  apellido: string;
  nombreUsuario: string;
  email: string;
  activo: boolean;
  fechaCreacion: string;
  ultimoAcceso: string | null;
}

export interface CrearUsuarioDto {
  nombre: string;
  apellido: string;
  nombreUsuario: string;
  email: string;
  password: string;
}

export interface ActualizarUsuarioDto {
  nombre: string;
  apellido: string;
  nombreUsuario: string;
  email: string;
}

export interface CambiarPasswordDto {
  passwordActual: string;
  passwordNueva: string;
  confirmarPassword: string;
}

export interface UsuarioFiltros {
  activo?: boolean;
  buscar?: string;
}

export interface UsuarioResponse extends Usuario {
  mensaje: string;
}

export interface UsuarioEstadoResponse {
  mensaje: string;
  id: number;
  nombreUsuario: string;
  activo: boolean;
}

export interface CambiarPasswordResponse {
  mensaje: string;
  id: number;
  nombreUsuario: string;
}

export interface UsuarioRol {
  id: number;
  nombre: string;
  descripcion: string;
  activo: boolean;
  fechaAsignacion: string;
}

export interface UsuarioRolesResponse {
  id: number;
  nombre: string;
  apellido: string;
  nombreUsuario: string;
  activo: boolean;
  cantidadRoles: number;
  roles: UsuarioRol[];
}

export interface UsuarioPermiso {
  id: number;
  nombre: string;
  codigo: string;
  descripcion: string;
}

export interface UsuarioPermisosResponse {
  id: number;
  nombre: string;
  apellido: string;
  nombreUsuario: string;
  activo: boolean;
  cantidadPermisos: number;
  permisos: UsuarioPermiso[];
}

export interface QuitarRolUsuarioResponse {
  mensaje: string;
  usuarioId: number;
  nombreUsuario: string;
  rolId: number;
  rol: string;
}

export interface AsignarRolUsuarioResponse
  extends QuitarRolUsuarioResponse {
  fechaAsignacion: string;
}