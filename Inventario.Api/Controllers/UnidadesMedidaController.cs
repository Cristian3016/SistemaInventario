using Microsoft.Data.SqlClient;
using Inventario.Api.Data;
using Inventario.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Inventario.Api.Authorization;

namespace Inventario.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class UnidadesMedidaController : ControllerBase
    {
        private readonly InventarioDbContext _context;

        public UnidadesMedidaController(InventarioDbContext context)
        {
            _context = context;
        }

        [Permiso(Permisos.UnidadesGestionar)]
        [HttpGet]
        public async Task<ActionResult<IEnumerable<UnidadMedida>>> ObtenerUnidades()
        {
            var unidades = await _context.UnidadesMedida
                .AsNoTracking()
                .OrderBy(u => u.Nombre)
                .ToListAsync();

            return Ok(unidades);
        }

        [Permiso(Permisos.UnidadesGestionar)]
        [HttpGet("{id:int}")]
        public async Task<ActionResult<UnidadMedida>> ObtenerUnidadPorId(int id)
        {
            var unidad = await _context.UnidadesMedida
                .AsNoTracking()
                .FirstOrDefaultAsync(u => u.Id == id);

            if (unidad == null)
            {
                return NotFound("Unidad de medida no encontrada.");
            }

            return Ok(unidad);
        }

        [Permiso(Permisos.UnidadesGestionar)]
        [HttpPost]
        public async Task<ActionResult<UnidadMedida>> CrearUnidad(
     [FromBody] UnidadMedida nuevaUnidad)
        {
            if (string.IsNullOrWhiteSpace(nuevaUnidad.Nombre) ||
                string.IsNullOrWhiteSpace(nuevaUnidad.Abreviatura))
            {
                return BadRequest(
                    "El nombre y la abreviatura son obligatorios.");
            }

            var nombre = nuevaUnidad.Nombre.Trim();
            var abreviatura = nuevaUnidad.Abreviatura.Trim();

            try
            {
                await using var transaccion = await _context.Database
                    .BeginTransactionAsync(
                        System.Data.IsolationLevel.Serializable);

                var existe = await _context.UnidadesMedida
                    .AnyAsync(u =>
                        u.Nombre.ToLower() == nombre.ToLower() ||
                        u.Abreviatura.ToLower() == abreviatura.ToLower());

                if (existe)
                {
                    return Conflict(
                        "Ya existe una unidad de medida con ese nombre o abreviatura.");
                }

                var unidad = new UnidadMedida
                {
                    Nombre = nombre,
                    Abreviatura = abreviatura,
                    PermiteFracciones = nuevaUnidad.PermiteFracciones
                };

                _context.UnidadesMedida.Add(unidad);

                await _context.SaveChangesAsync();

                await transaccion.CommitAsync();

                return CreatedAtAction(
                    nameof(ObtenerUnidadPorId),
                    new { id = unidad.Id },
                    unidad);
            }
            catch (DbUpdateConcurrencyException)
            {
                return Conflict(
                    "La unidad de medida fue modificada por otra operación.");
            }
            catch (DbUpdateException ex) when (
                ex.InnerException is SqlException sqlEx &&
                (sqlEx.Number == 2601 || sqlEx.Number == 2627))
            {
                return Conflict(
                    "Ya existe una unidad de medida con esos datos.");
            }
            catch (DbUpdateException ex) when (
                ex.InnerException is SqlException sqlEx &&
                sqlEx.Number == 1205)
            {
                return Conflict(
                    "Existe una operación simultánea. Intente nuevamente.");
            }
            catch (SqlException ex) when (ex.Number == 1205)
            {
                return Conflict(
                    "Existe una operación simultánea. Intente nuevamente.");
            }
        }
        [Permiso(Permisos.UnidadesGestionar)]
        [HttpPut("{id:int}")]
        public async Task<IActionResult> ActualizarUnidad(
    int id, [FromBody] UnidadMedida unidadActualizada)
        {
            if (id <= 0)
            {
                return BadRequest(
                    "El ID debe ser mayor que cero.");
            }

            if (string.IsNullOrWhiteSpace(unidadActualizada.Nombre) ||
                string.IsNullOrWhiteSpace(unidadActualizada.Abreviatura))
            {
                return BadRequest(
                    "El nombre y la abreviatura son obligatorios.");
            }

            var nombre = unidadActualizada.Nombre.Trim();
            var abreviatura = unidadActualizada.Abreviatura.Trim();

            try
            {
                await using var transaccion = await _context.Database
                    .BeginTransactionAsync(
                        System.Data.IsolationLevel.Serializable);

                var unidad = await _context.UnidadesMedida
                    .FindAsync(id);

                if (unidad == null)
                {
                    return NotFound(
                        "Unidad de medida no encontrada.");
                }

                var existe = await _context.UnidadesMedida
                    .AnyAsync(u =>
                        u.Id != id &&
                        (u.Nombre.ToLower() == nombre.ToLower() ||
                         u.Abreviatura.ToLower() == abreviatura.ToLower()));

                if (existe)
                {
                    return Conflict(
                        "Ya existe otra unidad de medida con ese nombre o abreviatura.");
                }

                if (unidad.PermiteFracciones &&
                    !unidadActualizada.PermiteFracciones)
                {
                    var tieneProductos = await _context.Productos
                        .AnyAsync(p => p.UnidadMedidaId == id);

                    if (tieneProductos)
                    {
                        return Conflict(
                            "No se puede deshabilitar el uso de fracciones en una unidad de medida que tiene productos asociados.");
                    }
                }

                unidad.Nombre = nombre;
                unidad.Abreviatura = abreviatura;
                unidad.PermiteFracciones =
                    unidadActualizada.PermiteFracciones;

                await _context.SaveChangesAsync();

                await transaccion.CommitAsync();

                return NoContent();
            }
            catch (DbUpdateConcurrencyException)
            {
                return Conflict(
                    "La unidad de medida fue modificada por otra operación.");
            }
            catch (DbUpdateException ex) when (
                ex.InnerException is SqlException sqlEx &&
                (sqlEx.Number == 2601 || sqlEx.Number == 2627))
            {
                return Conflict(
                    "Ya existe una unidad de medida con esos datos.");
            }
            catch (DbUpdateException ex) when (
                ex.InnerException is SqlException sqlEx &&
                sqlEx.Number == 547)
            {
                return Conflict(
                    "La operación no puede realizarse debido a registros relacionados.");
            }
            catch (DbUpdateException ex) when (
                ex.InnerException is SqlException sqlEx &&
                sqlEx.Number == 1205)
            {
                return Conflict(
                    "Existe una operación simultánea. Intente nuevamente.");
            }
            catch (SqlException ex) when (ex.Number == 1205)
            {
                return Conflict(
                    "Existe una operación simultánea. Intente nuevamente.");
            }
        }
        [Permiso(Permisos.UnidadesGestionar)]
        [HttpDelete("{id:int}")]
        public async Task<IActionResult> EliminarUnidad(int id)
        {
            if (id <= 0)
            {
                return BadRequest(
                    "El ID debe ser mayor que cero.");
            }

            try
            {
                await using var transaccion = await _context.Database
                    .BeginTransactionAsync(
                        System.Data.IsolationLevel.Serializable);

                var unidad = await _context.UnidadesMedida
                    .FindAsync(id);

                if (unidad == null)
                {
                    return NotFound(
                        "Unidad de medida no encontrada.");
                }

                var tieneProductos = await _context.Productos
                    .AnyAsync(p => p.UnidadMedidaId == id);

                if (tieneProductos)
                {
                    return Conflict(
                        "No se puede eliminar una unidad de medida que tiene productos asociados.");
                }

                _context.UnidadesMedida.Remove(unidad);

                await _context.SaveChangesAsync();

                await transaccion.CommitAsync();

                return NoContent();
            }
            catch (DbUpdateConcurrencyException)
            {
                return Conflict(
                    "La unidad de medida fue modificada por otra operación.");
            }
            catch (DbUpdateException ex) when (
                ex.InnerException is SqlException sqlEx &&
                sqlEx.Number == 547)
            {
                return Conflict(
                    "La operación no puede realizarse debido a registros relacionados.");
            }
            catch (DbUpdateException ex) when (
                ex.InnerException is SqlException sqlEx &&
                sqlEx.Number == 1205)
            {
                return Conflict(
                    "Existe una operación simultánea. Intente nuevamente.");
            }
            catch (SqlException ex) when (ex.Number == 1205)
            {
                return Conflict(
                    "Existe una operación simultánea. Intente nuevamente.");
            }
        }
    }
}
