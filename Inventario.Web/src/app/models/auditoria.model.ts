export interface Auditoria {
  id: number;
  usuarioId: number | null;
  accion: string;
  entidad: string;
  entidadId: string | null;
  descripcion: string | null;
  fechaUtc: string;
}

export interface AuditoriaFiltros {
  usuarioId?: number;
  accion?: string;
  entidad?: string;
  entidadId?: string;
  desde?: string;
  hasta?: string;
  pagina?: number;
  tamanoPagina?: number;
}

export interface AuditoriaRespuesta {
  pagina: number;
  tamanoPagina: number;
  totalRegistros: number;
  totalPaginas: number;
  tienePaginaAnterior: boolean;
  tienePaginaSiguiente: boolean;
  registros: Auditoria[];
}