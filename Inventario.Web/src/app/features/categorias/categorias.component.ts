import {
  Component,
  OnInit,
  DestroyRef,
  inject,
  signal,
  computed
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { Categoria } from '../../models/categoria.model';
import { CategoriaService } from '../../core/services/categoria.service';
import { CategoriaFormularioComponent } from './categoria-formulario/categoria-formulario.component';

@Component({
  selector: 'app-categorias',
  standalone: true,
  imports: [CategoriaFormularioComponent],
  templateUrl: './categorias.component.html',
  styleUrl: './categorias.component.scss'
})
export class CategoriasComponent implements OnInit {
  private readonly categoriaService = inject(CategoriaService);
  private readonly destroyRef = inject(DestroyRef);

  readonly categorias = signal<Categoria[]>([]);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly formularioAbierto = signal(false);
  readonly categoriaSeleccionada = signal<Categoria | null>(null);
  readonly mensajeExito = signal<string | null>(null);
  readonly eliminando = signal(false);
readonly errorEliminacion = signal<string | null>(null);

  readonly busqueda = signal('');
  readonly filtroTipo = signal<'todas' | 'principales' | 'subcategorias'>('todas');

  readonly paginaActual = signal(1);
  readonly tamanoPagina = signal(10);
  readonly opcionesTamanoPagina = [5, 10, 20, 50];

  readonly totalCategorias = computed(
    () => this.categorias().length
  );

  readonly categoriasPrincipales = computed(
    () => this.categorias().filter(
      categoria => categoria.categoriaPadreId === null
    )
  );

  readonly subcategorias = computed(
    () => this.categorias().filter(
      categoria => categoria.categoriaPadreId !== null
    )
  );

  readonly totalCategoriasPrincipales = computed(
    () => this.categoriasPrincipales().length
  );

  readonly totalSubcategorias = computed(
    () => this.subcategorias().length
  );

  readonly categoriasFiltradas = computed(() => {
  const termino = this.normalizarTexto(this.busqueda());
  const tipo = this.filtroTipo();

  return this.categorias()
    .filter(categoria => {
      if (
        tipo === 'principales' &&
        categoria.categoriaPadreId !== null
      ) {
        return false;
      }

      if (
        tipo === 'subcategorias' &&
        categoria.categoriaPadreId === null
      ) {
        return false;
      }

      if (!termino) {
        return true;
      }

      const nombre = this.normalizarTexto(
        categoria.nombre
      );

      const descripcion = this.normalizarTexto(
        categoria.descripcion ?? ''
      );

      const categoriaPadre = this.normalizarTexto(
        this.obtenerNombreCategoriaPadre(
          categoria.categoriaPadreId
        )
      );

      return (
        nombre.includes(termino) ||
        descripcion.includes(termino) ||
        categoriaPadre.includes(termino)
      );
    })
    .sort((a, b) =>
      a.nombre.localeCompare(b.nombre, 'es-AR')
    );
});

  readonly totalCategoriasFiltradas = computed(
    () => this.categoriasFiltradas().length
  );

  readonly hayFiltrosActivos = computed(
    () => this.busqueda().trim() !== '' ||
      this.filtroTipo() !== 'todas'
  );

  readonly totalPaginas = computed(() =>
    Math.max(
      1,
      Math.ceil(
        this.totalCategoriasFiltradas() / this.tamanoPagina()
      )
    )
  );

  readonly categoriasPaginadas = computed(() => {
    const inicio = (this.paginaActual() - 1) * this.tamanoPagina();

    return this.categoriasFiltradas().slice(
      inicio,
      inicio + this.tamanoPagina()
    );
  });

  readonly primerResultado = computed(() =>
    this.totalCategoriasFiltradas() === 0
      ? 0
      : (this.paginaActual() - 1) * this.tamanoPagina() + 1
  );

  readonly ultimoResultado = computed(() =>
    Math.min(
      this.paginaActual() * this.tamanoPagina(),
      this.totalCategoriasFiltradas()
    )
  );

  ngOnInit(): void {
    this.cargarCategorias();
  }

  cargarCategorias(): void {
    if (this.cargando()) {
      return;
    }

    this.cargando.set(true);
    this.error.set(null);

    this.categoriaService.obtenerCategorias()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false))
      )
      .subscribe({
        next: categorias => {
          this.categorias.set(categorias);
          this.ajustarPaginaActual();
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(this.obtenerMensajeError(error));
        }
      });
  }

  obtenerNombreCategoriaPadre(id: number | null): string {
    if (id === null) {
      return 'Sin categoría padre';
    }

    return this.categorias().find(
      categoria => categoria.id === id
    )?.nombre ?? 'Categoría no encontrada';
  }

  actualizarBusqueda(valor: string): void {
    this.busqueda.set(valor);
    this.paginaActual.set(1);
  }

  actualizarFiltroTipo(
    valor: 'todas' | 'principales' | 'subcategorias'
  ): void {
    this.filtroTipo.set(valor);
    this.paginaActual.set(1);
  }

  limpiarBusqueda(): void {
    this.busqueda.set('');
    this.paginaActual.set(1);
  }

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.filtroTipo.set('todas');
    this.paginaActual.set(1);
  }

  cambiarTamanoPagina(valor: number): void {
    if (!this.opcionesTamanoPagina.includes(valor)) {
      return;
    }

    this.tamanoPagina.set(valor);
    this.paginaActual.set(1);
  }

  irAPagina(pagina: number): void {
    if (
      Number.isInteger(pagina) &&
      pagina >= 1 &&
      pagina <= this.totalPaginas()
    ) {
      this.paginaActual.set(pagina);
    }
  }

  primeraPagina(): void {
    this.irAPagina(1);
  }

  paginaAnterior(): void {
    this.irAPagina(this.paginaActual() - 1);
  }

  paginaSiguiente(): void {
    this.irAPagina(this.paginaActual() + 1);
  }

  ultimaPagina(): void {
    this.irAPagina(this.totalPaginas());
  }
abrirFormulario(): void {
  if (this.cargando() || this.formularioAbierto()) {
    return;
  }

  this.categoriaSeleccionada.set(null);
  this.mensajeExito.set(null);
  this.formularioAbierto.set(true);
}

alCerrarFormulario(): void {
  this.formularioAbierto.set(false);
  this.categoriaSeleccionada.set(null);
}

alCategoriaCreada(categoria: Categoria): void {
  this.formularioAbierto.set(false);
  this.limpiarFiltros();

  this.mensajeExito.set(
    `La categoría "${categoria.nombre}" se creó correctamente.`
  );

  this.cargarCategorias();
}

cerrarMensajeExito(): void {
  this.mensajeExito.set(null);
}
editarCategoria(categoria: Categoria): void {
  if (this.cargando() || this.formularioAbierto()) {
    return;
  }

  this.mensajeExito.set(null);
  this.categoriaSeleccionada.set(categoria);
  this.formularioAbierto.set(true);
}

alCategoriaActualizada(categoria: Categoria): void {
  this.alCerrarFormulario();

  this.mensajeExito.set(
    `La categoría "${categoria.nombre}" se actualizó correctamente.`
  );

  this.cargarCategorias();
}
private normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
eliminarCategoria(categoria: Categoria): void {
  if (
    this.eliminando() ||
    this.cargando() ||
    this.formularioAbierto()
  ) {
    return;
  }

  this.errorEliminacion.set(null);
  this.mensajeExito.set(null);

  const tieneSubcategorias = this.categorias().some(
    item => item.categoriaPadreId === categoria.id
  );

  if (tieneSubcategorias) {
    this.errorEliminacion.set(
      'No se puede eliminar una categoría que tiene subcategorías asociadas.'
    );

    return;
  }

  const confirmar = window.confirm(
    `¿Estás seguro de eliminar la categoría "${categoria.nombre}"? Esta acción no se puede deshacer.`
  );

  if (!confirmar) {
    return;
  }

  this.eliminando.set(true);

  this.categoriaService.eliminarCategoria(categoria.id)
    .pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.eliminando.set(false))
    )
    .subscribe({
      next: () => {
        this.mensajeExito.set(
          `La categoría "${categoria.nombre}" se eliminó correctamente.`
        );

        this.cargarCategorias();
      },
      error: (error: HttpErrorResponse) => {
        this.errorEliminacion.set(
          this.obtenerMensajeErrorEliminacion(error)
        );
      }
    });
}

cerrarErrorEliminacion(): void {
  this.errorEliminacion.set(null);
}

private obtenerMensajeErrorEliminacion(
  error: HttpErrorResponse
): string {
  switch (error.status) {
    case 0:
      return 'No se pudo establecer conexión con el servidor.';
    case 401:
      return 'Tu sesión ha expirado.';
    case 403:
      return 'No tienes permisos para eliminar categorías.';
    case 404:
      return 'La categoría solicitada no existe.';
    case 409:
      return typeof error.error === 'string' && error.error.trim()
        ? error.error
        : 'No se puede eliminar la categoría porque tiene registros asociados.';
    default:
      return 'Ocurrió un error al eliminar la categoría.';
  }
}
  private ajustarPaginaActual(): void {
    if (this.paginaActual() > this.totalPaginas()) {
      this.paginaActual.set(this.totalPaginas());
    }
  }

  private obtenerMensajeError(error: HttpErrorResponse): string {
    switch (error.status) {
      case 0:
        return 'No se pudo establecer conexión con el servidor.';
      case 401:
        return 'Tu sesión ha expirado.';
      case 403:
        return 'No tienes permisos para consultar las categorías.';
      default:
        return 'No se pudieron cargar las categorías.';
    }
  }
}