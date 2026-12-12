import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { ReporteService } from '../../../core/services/reporte.service';
import { AuthService } from '../../../core/services/auth.service';
import { Permisos } from '../../../core/constants/permisos.constants';

import {
  ReporteValorizacionInventarioDto,
} from '../../../models/reporte.model';

@Component({
  selector: 'app-reporte-valorizacion',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './reporte-valorizacion.component.html',
  styleUrl: './reporte-valorizacion.component.scss',
})
export class ReporteValorizacionComponent implements OnInit {
  private readonly reporteService = inject(ReporteService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly resultado =
    signal<ReporteValorizacionInventarioDto | null>(null);

  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  readonly puedeVerReportes = computed(() =>
    this.authService.hasPermission(Permisos.ReportesVer),
  );

  readonly cantidadProductos = computed(
    () => this.resultado()?.cantidadProductos ?? 0,
  );

  readonly productosConStock = computed(
    () => this.resultado()?.productosConStock ?? 0,
  );

  readonly productosSinStock = computed(
    () => Math.max(
      0,
      this.cantidadProductos() - this.productosConStock(),
    ),
  );

  readonly valorizacionTotal = computed(
    () => this.resultado()?.valorizacionTotal ?? 0,
  );

  readonly cantidadActivos = computed(
    () => this.resultado()?.productosActivos.cantidad ?? 0,
  );

  readonly cantidadInactivos = computed(
    () => this.resultado()?.productosInactivos.cantidad ?? 0,
  );

  readonly valorizacionActivos = computed(
    () => this.resultado()
      ?.productosActivos.valorizacion ?? 0,
  );

  readonly valorizacionInactivos = computed(
    () => this.resultado()
      ?.productosInactivos.valorizacion ?? 0,
  );

  readonly porcentajeActivos = computed(
    () => this.calcularPorcentaje(
      this.valorizacionActivos(),
      this.valorizacionTotal(),
    ),
  );

  readonly porcentajeInactivos = computed(
    () => this.calcularPorcentaje(
      this.valorizacionInactivos(),
      this.valorizacionTotal(),
    ),
  );

  readonly porcentajeProductosConStock = computed(
    () => this.calcularPorcentaje(
      this.productosConStock(),
      this.cantidadProductos(),
    ),
  );

  readonly porcentajeProductosSinStock = computed(
    () => this.calcularPorcentaje(
      this.productosSinStock(),
      this.cantidadProductos(),
    ),
  );

  readonly fechaConsulta = computed(
    () => this.resultado()?.fechaConsultaUtc ?? '',
  );

  readonly hayValorizacion = computed(
    () => this.valorizacionTotal() > 0,
  );

  readonly distribucionValorizacion = computed(() => [
    {
      estado: 'Activos',
      cantidad: this.cantidadActivos(),
      valorizacion: this.valorizacionActivos(),
      porcentaje: this.porcentajeActivos(),
      clase: 'active',
    },
    {
      estado: 'Inactivos',
      cantidad: this.cantidadInactivos(),
      valorizacion: this.valorizacionInactivos(),
      porcentaje: this.porcentajeInactivos(),
      clase: 'inactive',
    },
  ]);

  private readonly formatoMoneda = new Intl.NumberFormat(
    'es-AR',
    {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  );

  private readonly formatoNumero = new Intl.NumberFormat(
    'es-AR',
    {
      maximumFractionDigits: 0,
    },
  );

  private readonly formatoPorcentaje = new Intl.NumberFormat(
    'es-AR',
    {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    },
  );

  private readonly formatoFecha = new Intl.DateTimeFormat(
    'es-AR',
    {
      dateStyle: 'short',
      timeStyle: 'short',
      hourCycle: 'h23',
      timeZone: 'America/Argentina/Cordoba',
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

    this.reporteService
      .getValorizacionInventario()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: resultado => {
          this.resultado.set(resultado);
        },
        error: (error: HttpErrorResponse) => {
          this.resultado.set(null);

          this.errorMessage.set(
            this.obtenerMensajeError(error),
          );
        },
      });
  }

  actualizarReporte(): void {
    this.cargarReporte();
  }

  cerrarMensajeError(): void {
    this.errorMessage.set('');
  }

  calcularPorcentaje(
    valor: number,
    total: number,
  ): number {
    if (
      !Number.isFinite(valor) ||
      !Number.isFinite(total) ||
      total <= 0
    ) {
      return 0;
    }

    return Math.min(
      100,
      Math.max(0, valor / total * 100),
    );
  }

  formatearMoneda(valor: number): string {
    return this.formatoMoneda.format(valor);
  }

  formatearNumero(valor: number): string {
    return this.formatoNumero.format(valor);
  }

  formatearPorcentaje(valor: number): string {
    return `${this.formatoPorcentaje.format(valor)} %`;
  }

  formatearFecha(valor: string): string {
    if (!valor) {
      return 'Sin información';
    }

    const fechaNormalizada =
      /(?:Z|[+-]\d{2}:\d{2})$/i.test(valor)
        ? valor
        : `${valor}Z`;

    const fecha = new Date(fechaNormalizada);

    if (Number.isNaN(fecha.getTime())) {
      return 'Sin información';
    }

    return this.formatoFecha.format(fecha);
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
          : 'No se pudo procesar la consulta.';

      case 401:
        return 'Tu sesión ha expirado.';

      case 403:
        return 'No tenés permisos para consultar reportes.';

      case 429:
        return 'Demasiadas solicitudes. Intentá nuevamente más tarde.';

      case 500:
        return 'Ocurrió un error interno en el servidor.';

      default:
        return 'No se pudo generar el reporte de valorización.';
    }
  }
}