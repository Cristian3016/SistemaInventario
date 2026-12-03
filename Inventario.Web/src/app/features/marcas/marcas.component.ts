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

import { Marca } from '../../models/marca.model';
import { MarcaService } from '../../core/services/marca.service';
import { MarcaFormularioComponent } from './marca-formulario/marca-formulario.component';

@Component({
  selector: 'app-marcas',
  standalone: true,
  imports: [MarcaFormularioComponent],
  templateUrl: './marcas.component.html',
  styleUrl: './marcas.component.scss'
})
export class MarcasComponent implements OnInit {
  private readonly marcaService = inject(MarcaService);
  private readonly destroyRef = inject(DestroyRef);

  readonly marcas = signal<Marca[]>([]);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly formularioAbierto = signal(false);
readonly marcaSeleccionada = signal<Marca | null>(null);
readonly mensajeExito = signal<string | null>(null);
readonly eliminando = signal(false);
readonly errorEliminacion = signal<string | null>(null);

  readonly busqueda = signal('');
  readonly paginaActual = signal(1);
  readonly tamanoPagina = signal(10);
  readonly opcionesTamanoPagina = [5, 10, 20, 50];

  readonly totalMarcas = computed(
    () => this.marcas().length
  );

  readonly totalMarcasConDescripcion = computed(
    () => this.marcas().filter(
      marca => Boolean(marca.descripcion?.trim())
    ).length
  );

  readonly totalMarcasSinDescripcion = computed(
    () => this.totalMarcas() - this.totalMarcasConDescripcion()
  );

  readonly marcasFiltradas = computed(() => {
    const termino = this.normalizarTexto(this.busqueda());

    return this.marcas()
      .filter(marca => {
        if (!termino) {
          return true;
        }

        const nombre = this.normalizarTexto(
          marca.nombre
        );

        const descripcion = this.normalizarTexto(
          marca.descripcion ?? ''
        );

        return (
          nombre.includes(termino) ||
          descripcion.includes(termino)
        );
      })
      .sort((a, b) =>
        a.nombre.localeCompare(b.nombre, 'es-AR')
      );
  });

  readonly totalMarcasFiltradas = computed(
    () => this.marcasFiltradas().length
  );

  readonly hayBusquedaActiva = computed(
    () => this.busqueda().trim() !== ''
  );

  readonly totalPaginas = computed(() =>
    Math.max(
      1,
      Math.ceil(
        this.totalMarcasFiltradas() / this.tamanoPagina()
      )
    )
  );

  readonly marcasPaginadas = computed(() => {
    const inicio =
      (this.paginaActual() - 1) * this.tamanoPagina();

    return this.marcasFiltradas().slice(
      inicio,
      inicio + this.tamanoPagina()
    );
  });

  readonly primerResultado = computed(() =>
    this.totalMarcasFiltradas() === 0
      ? 0
      : (this.paginaActual() - 1) * this.tamanoPagina() + 1
  );

  readonly ultimoResultado = computed(() =>
    Math.min(
      this.paginaActual() * this.tamanoPagina(),
      this.totalMarcasFiltradas()
    )
  );

  ngOnInit(): void {
    this.cargarMarcas();
  }

  cargarMarcas(): void {
    if (this.cargando()) {
      return;
    }

    this.cargando.set(true);
    this.error.set(null);

    this.marcaService.obtenerMarcas()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false))
      )
      .subscribe({
        next: marcas => {
          this.marcas.set(marcas);
          this.ajustarPaginaActual();
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(this.obtenerMensajeError(error));
        }
      });
  }

  actualizarBusqueda(valor: string): void {
    this.busqueda.set(valor);
    this.paginaActual.set(1);
  }

  limpiarBusqueda(): void {
    this.busqueda.set('');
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
  if (
    this.cargando() ||
    this.eliminando() ||
    this.formularioAbierto()
  ) {
    return;
  }

  this.marcaSeleccionada.set(null);
  this.mensajeExito.set(null);
  this.errorEliminacion.set(null);
  this.formularioAbierto.set(true);
}

editarMarca(marca: Marca): void {
  if (
    this.cargando() ||
    this.eliminando() ||
    this.formularioAbierto()
  ) {
    return;
  }

  this.mensajeExito.set(null);
  this.errorEliminacion.set(null);
  this.marcaSeleccionada.set(marca);
  this.formularioAbierto.set(true);
}

alCerrarFormulario(): void {
  this.formularioAbierto.set(false);
  this.marcaSeleccionada.set(null);
}

alMarcaCreada(marca: Marca): void {
  this.alCerrarFormulario();
  this.limpiarBusqueda();

  this.mensajeExito.set(
    `La marca "${marca.nombre}" se creó correctamente.`
  );

  this.cargarMarcas();
}

alMarcaActualizada(marca: Marca): void {
  this.alCerrarFormulario();

  this.mensajeExito.set(
    `La marca "${marca.nombre}" se actualizó correctamente.`
  );

  this.cargarMarcas();
}

cerrarMensajeExito(): void {
  this.mensajeExito.set(null);
}
eliminarMarca(marca: Marca): void {
  if (
    this.eliminando() ||
    this.cargando() ||
    this.formularioAbierto()
  ) {
    return;
  }

  this.errorEliminacion.set(null);
  this.mensajeExito.set(null);

  const confirmar = window.confirm(
    `¿Estás seguro de eliminar la marca "${marca.nombre}"? Esta acción no se puede deshacer.`
  );

  if (!confirmar) {
    return;
  }

  this.eliminando.set(true);

  this.marcaService.eliminarMarca(marca.id)
    .pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.eliminando.set(false))
    )
    .subscribe({
      next: () => {
        this.mensajeExito.set(
          `La marca "${marca.nombre}" se eliminó correctamente.`
        );

        this.cargarMarcas();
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
    case 400:
      return 'El identificador de la marca no es válido.';
    case 401:
      return 'Tu sesión ha expirado.';
    case 403:
      return 'No tienes permisos para eliminar marcas.';
    case 404:
      return 'La marca solicitada no existe.';
    case 409:
      return typeof error.error === 'string' && error.error.trim()
        ? error.error
        : 'No se pudo eliminar la marca debido a un conflicto.';
    default:
      return 'Ocurrió un error al eliminar la marca.';
  }
}
  private normalizarTexto(texto: string): string {
    return texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  private ajustarPaginaActual(): void {
    if (this.paginaActual() > this.totalPaginas()) {
      this.paginaActual.set(this.totalPaginas());
    }
  }

  private obtenerMensajeError(
    error: HttpErrorResponse
  ): string {
    switch (error.status) {
      case 0:
        return 'No se pudo establecer conexión con el servidor.';
      case 401:
        return 'Tu sesión ha expirado.';
      case 403:
        return 'No tienes permisos para consultar las marcas.';
      default:
        return 'No se pudieron cargar las marcas.';
    }
  }
}