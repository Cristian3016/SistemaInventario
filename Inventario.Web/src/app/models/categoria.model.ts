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