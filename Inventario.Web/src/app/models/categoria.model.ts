export interface Categoria {
  id: number;
  nombre: string;
  descripcion: string;
  categoriaPadreId: number | null;
}

export interface GrupoCategoria {
  categoria: Categoria;
  subcategorias: Categoria[];
}

export interface CrearCategoriaRequest {
  nombre: string;
  descripcion: string;
  categoriaPadreId: number | null;
}

export interface ActualizarCategoriaRequest {
  nombre: string;
  descripcion: string;
  categoriaPadreId: number | null;
}