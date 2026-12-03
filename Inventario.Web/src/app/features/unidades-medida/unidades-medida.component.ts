import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { UnidadMedidaService } from '../../core/services/unidad-medida.service';
import { UnidadMedida } from '../../models/unidad-medida.model';
import { UnidadMedidaFormularioComponent } from './unidad-medida-formulario/unidad-medida-formulario.component';

@Component({
  selector: 'app-unidades-medida',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    UnidadMedidaFormularioComponent
  ],
  templateUrl: './unidades-medida.component.html',
  styleUrl: './unidades-medida.component.scss'
})
export class UnidadesMedidaComponent implements OnInit {
  private readonly unidadMedidaService = inject(UnidadMedidaService);
  private readonly destroyRef = inject(DestroyRef);

  readonly unidades = signal<UnidadMedida[]>([]);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);

  readonly busqueda = signal('');
  readonly filtroFracciones = signal('todas');
  readonly paginaActual = signal(1);
  readonly tamanoPagina = signal(10);
  readonly opcionesTamanoPagina = [5, 10, 20, 50];

  readonly formularioAbierto = signal(false);
  readonly unidadSeleccionada = signal<UnidadMedida | null>(null);
  readonly mensajeExito = signal<string | null>(null);
  readonly eliminando = signal<number | null>(null);
  readonly errorEliminacion = signal<string | null>(null);

  readonly totalUnidades = computed(() => this.unidades().length);

  readonly totalConFracciones = computed(() =>
    this.unidades().filter(u => u.permiteFracciones).length
  );

  readonly totalSinFracciones = computed(() =>
    this.unidades().filter(u => !u.permiteFracciones).length
  );

  readonly unidadesFiltradas = computed(() => {
    const termino = this.normalizarTexto(this.busqueda());
    const filtro = this.filtroFracciones();

    return this.unidades()
      .filter(unidad => {
        const coincideBusqueda =
          this.normalizarTexto(unidad.nombre).includes(termino) ||
          this.normalizarTexto(unidad.abreviatura).includes(termino);

        const coincideFiltro =
          filtro === 'todas' ||
          (filtro === 'con-fracciones' && unidad.permiteFracciones) ||
          (filtro === 'sin-fracciones' && !unidad.permiteFracciones);

        return coincideBusqueda && coincideFiltro;
      })
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es-AR'));
  });

  readonly totalFiltradas = computed(() =>
    this.unidadesFiltradas().length
  );

  readonly totalPaginas = computed(() =>
    Math.max(1, Math.ceil(this.totalFiltradas() / this.tamanoPagina()))
  );

  readonly unidadesPaginadas = computed(() => {
    const inicio = (this.paginaActual() - 1) * this.tamanoPagina();

    return this.unidadesFiltradas().slice(
      inicio,
      inicio + this.tamanoPagina()
    );
  });

  readonly registroInicial = computed(() =>
    this.totalFiltradas() === 0
      ? 0
      : (this.paginaActual() - 1) * this.tamanoPagina() + 1
  );

  readonly registroFinal = computed(() =>
    Math.min(
      this.paginaActual() * this.tamanoPagina(),
      this.totalFiltradas()
    )
  );

  ngOnInit(): void {
    this.cargarUnidades();
  }

  cargarUnidades(): void {
    if (this.cargando()) {
      return;
    }

    this.cargando.set(true);
    this.error.set(null);

    this.unidadMedidaService
      .obtenerUnidadesMedida()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false))
      )
      .subscribe({
        next: unidades => {
          this.unidades.set(unidades);

          if (this.paginaActual() > this.totalPaginas()) {
            this.paginaActual.set(this.totalPaginas());
          }
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(this.obtenerMensajeError(error));
        }
      });
  }

  cambiarBusqueda(valor: string): void {
    this.busqueda.set(valor);
    this.paginaActual.set(1);
  }

  cambiarFiltroFracciones(valor: string): void {
    this.filtroFracciones.set(valor);
    this.paginaActual.set(1);
  }

  cambiarTamanoPagina(valor: number): void {
    if (!this.opcionesTamanoPagina.includes(valor)) {
      return;
    }

    this.tamanoPagina.set(valor);
    this.paginaActual.set(1);
  }

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.filtroFracciones.set('todas');
    this.paginaActual.set(1);
  }

  irAPagina(pagina: number): void {
    if (pagina >= 1 && pagina <= this.totalPaginas()) {
      this.paginaActual.set(pagina);
    }
  }

  paginaAnterior(): void {
    this.irAPagina(this.paginaActual() - 1);
  }

  paginaSiguiente(): void {
    this.irAPagina(this.paginaActual() + 1);
  }

  abrirFormulario(): void {
    this.unidadSeleccionada.set(null);
    this.mensajeExito.set(null);
    this.errorEliminacion.set(null);
    this.formularioAbierto.set(true);
  }

  editarUnidad(unidad: UnidadMedida): void {
    this.unidadSeleccionada.set(unidad);
    this.mensajeExito.set(null);
    this.errorEliminacion.set(null);
    this.formularioAbierto.set(true);
  }

  alCerrarFormulario(): void {
    this.formularioAbierto.set(false);
    this.unidadSeleccionada.set(null);
  }

  alUnidadCreada(): void {
    this.alCerrarFormulario();
    this.limpiarFiltros();
    this.mensajeExito.set('Unidad de medida creada correctamente.');
    this.cargarUnidades();
  }

  alUnidadActualizada(): void {
    this.alCerrarFormulario();
    this.mensajeExito.set('Unidad de medida actualizada correctamente.');
    this.cargarUnidades();
  }

  cerrarMensajeExito(): void {
    this.mensajeExito.set(null);
  }

  eliminarUnidad(unidad: UnidadMedida): void {
    if (this.eliminando() !== null || this.cargando()) {
      return;
    }

    const confirmado = window.confirm(
      `¿Está seguro de eliminar la unidad de medida "${unidad.nombre}"?`
    );

    if (!confirmado) {
      return;
    }

    this.eliminando.set(unidad.id);
    this.errorEliminacion.set(null);
    this.mensajeExito.set(null);

    this.unidadMedidaService
      .eliminarUnidadMedida(unidad.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.eliminando.set(null))
      )
      .subscribe({
        next: () => {
          this.mensajeExito.set(
            'Unidad de medida eliminada correctamente.'
          );

          this.cargarUnidades();
        },
        error: (error: HttpErrorResponse) => {
          this.errorEliminacion.set(
            this.obtenerMensajeError(error)
          );
        }
      });
  }

  cerrarErrorEliminacion(): void {
    this.errorEliminacion.set(null);
  }

  private normalizarTexto(valor: string): string {
    return valor
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  private obtenerMensajeError(error: HttpErrorResponse): string {
    switch (error.status) {
      case 0:
        return 'No se pudo establecer conexión con el servidor.';

      case 400:
        return typeof error.error === 'string'
          ? error.error
          : 'Los datos enviados no son válidos.';

      case 401:
        return 'Su sesión ha expirado.';

      case 403:
        return 'No tiene permisos para realizar esta operación.';

      case 404:
        return 'La unidad de medida no fue encontrada.';

      case 409:
        return typeof error.error === 'string'
          ? error.error
          : 'No se pudo completar la operación debido a un conflicto.';

      default:
        return 'Ocurrió un error inesperado. Intente nuevamente.';
    }
  }
}