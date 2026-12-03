namespace Inventario.Api.DTOs
{
    public class ProductoDetalleDto
    {
        public int Id { get; set; }
        public string Nombre { get; set; } = string.Empty;
        public string? Descripcion { get; set; }
        public string? CodigoSku { get; set; }
        public decimal Precio { get; set; }
        public decimal Stock { get; set; }
        public decimal StockMinimo { get; set; }
        public DateTime FechaCreacion { get; set; }
        public bool Activo { get; set; }

        public int? CategoriaId { get; set; }
        public ProductoDetalleCategoriaDto? Categoria { get; set; }

        public int? UnidadMedidaId { get; set; }
        public ProductoDetalleUnidadMedidaDto? UnidadMedida { get; set; }

        public int? MarcaId { get; set; }
        public ProductoDetalleMarcaDto? Marca { get; set; }
    }

    public class ProductoDetalleCategoriaDto
    {
        public int Id { get; set; }
        public string Nombre { get; set; } = string.Empty;
        public string? Descripcion { get; set; }
        public int? CategoriaPadreId { get; set; }
    }

    public class ProductoDetalleUnidadMedidaDto
    {
        public int Id { get; set; }
        public string Nombre { get; set; } = string.Empty;
        public string? Abreviatura { get; set; }
        public bool PermiteFracciones { get; set; }
    }

    public class ProductoDetalleMarcaDto
    {
        public int Id { get; set; }
        public string Nombre { get; set; } = string.Empty;
        public string? Descripcion { get; set; }
    }
}