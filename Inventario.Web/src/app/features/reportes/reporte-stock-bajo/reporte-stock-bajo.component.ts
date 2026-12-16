import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { ReporteService } from '../../../core/services/reporte.service';
import { AuthService } from '../../../core/services/auth.service';
import { Permisos } from '../../../core/constants/permisos.constants';

import {
  ReporteStockBajoDto,
} from '../../../models/reporte.model';

@Component({
  selector: 'app-reporte-stock-bajo',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
  ],
  templateUrl: './reporte-stock-bajo.component.html',
  styleUrl: './reporte-stock-bajo.component.scss',
})
export class ReporteStockBajoComponent implements OnInit {
  private readonly reporteService = inject(ReporteService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly resultado = signal<ReporteStockBajoDto | null>(
    null,
  );

  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  readonly paginaActual = signal(1);
  readonly tamanoPagina = signal(20);

  readonly opcionesTamanoPagina = [10, 20, 50, 100];

  readonly puedeVerReportes = computed(() =>
    this.authService.hasPermission(Permisos.ReportesVer),
  );

  readonly productos = computed(
    () => this.resultado()?.productos ?? [],
  );

  readonly totalRegistros = computed(
    () => this.resultado()?.totalRegistros ?? 0,
  );

  readonly totalPaginas = computed(
    () => this.resultado()?.totalPaginas ?? 0,
  );

  readonly productosSinStock = computed(() =>
    this.productos().filter(
      producto => producto.estado === 'Sin stock',
    ).length,
  );

  readonly productosStockBajo = computed(() =>
    this.productos().filter(
      producto => producto.estado === 'Stock bajo',
    ).length,
  );

  readonly hayProductos = computed(
    () => this.productos().length > 0,
  );

  readonly tienePaginaAnterior = computed(
    () =>
      !this.isLoading() &&
      !this.errorMessage() &&
      (this.resultado()?.tienePaginaAnterior ?? false),
  );

  readonly tienePaginaSiguiente = computed(
    () =>
      !this.isLoading() &&
      !this.errorMessage() &&
      (this.resultado()?.tienePaginaSiguiente ?? false),
  );

  readonly registroInicial = computed(() => {
    const resultado = this.resultado();

    if (!resultado || resultado.productos.length === 0) {
      return 0;
    }

    return (
      (resultado.pagina - 1) *
      resultado.tamanoPagina + 1
    );
  });

  readonly registroFinal = computed(() => {
    if (!this.hayProductos()) {
      return 0;
    }

    return Math.min(
      this.registroInicial() +
        this.productos().length - 1,
      this.totalRegistros(),
    );
  });

  private readonly formatoCantidad = new Intl.NumberFormat(
    'es-AR',
    {
      minimumFractionDigits: 0,
      maximumFractionDigits: 3,
    },
  );

  ngOnInit(): void {
    this.cargarReporte();
  }

  cargarReporte(): void {
    if (
      this.isLoading() ||
      !this.puedeVerReportes()
    ) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    let paginaCorregida: number | null = null;

    this.reporteService
      .getReporteStockBajo({
        pagina: this.paginaActual(),
        tamanoPagina: this.tamanoPagina(),
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: resultado => {
          const ultimaPagina = Math.max(
            1,
            resultado.totalPaginas,
          );

          if (
            resultado.pagina > ultimaPagina &&
            resultado.totalRegistros > 0
          ) {
            paginaCorregida = ultimaPagina;
            this.resultado.set(null);
            return;
          }

          this.resultado.set(resultado);

          this.paginaActual.set(
            resultado.totalRegistros === 0
              ? 1
              : resultado.pagina,
          );

          this.tamanoPagina.set(
            resultado.tamanoPagina,
          );
        },

        error: (error: HttpErrorResponse) => {
          this.resultado.set(null);

          this.errorMessage.set(
            this.obtenerMensajeError(error),
          );
        },

        complete: () => {
          if (paginaCorregida !== null) {
            this.paginaActual.set(paginaCorregida);
            this.isLoading.set(false);
            this.cargarReporte();
          }
        },
      });
  }

  actualizarReporte(): void {
    this.cargarReporte();
  }

  cambiarTamanoPagina(valor: number): void {
    if (
      this.isLoading() ||
      !this.puedeVerReportes() ||
      !this.opcionesTamanoPagina.includes(valor) ||
      valor === this.tamanoPagina()
    ) {
      return;
    }

    this.tamanoPagina.set(valor);
    this.paginaActual.set(1);

    this.cargarReporte();
  }

  irAPagina(pagina: number): void {
    if (
      this.isLoading() ||
      !this.puedeVerReportes() ||
      !Number.isSafeInteger(pagina) ||
      pagina < 1 ||
      pagina > this.totalPaginas() ||
      pagina === this.paginaActual()
    ) {
      return;
    }

    this.paginaActual.set(pagina);
    this.cargarReporte();
  }

  paginaAnterior(): void {
    if (!this.tienePaginaAnterior()) {
      return;
    }

    this.irAPagina(this.paginaActual() - 1);
  }

  paginaSiguiente(): void {
    if (!this.tienePaginaSiguiente()) {
      return;
    }

    this.irAPagina(this.paginaActual() + 1);
  }

  primeraPagina(): void {
    this.irAPagina(1);
  }

  ultimaPagina(): void {
    this.irAPagina(this.totalPaginas());
  }

  cerrarMensajeError(): void {
    this.errorMessage.set('');
  }

  formatearCantidad(valor: number): string {
    return this.formatoCantidad.format(valor);
  }

  calcularPorcentajeStock(
    stock: number,
    stockMinimo: number,
  ): number {
    if (stockMinimo <= 0) {
      return stock > 0 ? 100 : 0;
    }

    return Math.min(
      100,
      Math.max(0, stock / stockMinimo * 100),
    );
  }

  private obtenerMensajeError(
    error: HttpErrorResponse,
  ): string {
    switch (error.status) {
      case 0:
        return 'No se pudo establecer conexión con el servidor.';

      case 400:
        return typeof error.error === 'string' &&
          error.error.trim()
          ? error.error
          : 'Los filtros seleccionados no son válidos.';

      case 401:
        return 'Tu sesión ha expirado.';

      case 403:
        return 'No tenés permisos para consultar reportes.';

      case 429:
        return 'Demasiadas solicitudes. Intentá nuevamente más tarde.';

      case 500:
        return 'Ocurrió un error interno en el servidor.';

      default:
        return 'No se pudo generar el reporte de stock bajo.';
    }
  }
}