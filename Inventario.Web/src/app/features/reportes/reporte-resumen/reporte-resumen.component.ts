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
  ReporteResumenGeneralDto,
} from '../../../models/reporte.model';

@Component({
  selector: 'app-reporte-resumen',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './reporte-resumen.component.html',
  styleUrl: './reporte-resumen.component.scss',
})
export class ReporteResumenComponent implements OnInit {
  private readonly reporteService = inject(ReporteService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly resumen = signal<ReporteResumenGeneralDto | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly errorCarga = signal(false);

  readonly puedeVerReportes = computed(() =>
    this.authService.hasPermission(Permisos.ReportesVer),
  );

  readonly totalProductos = computed(
    () => this.resumen()?.productos.total ?? 0,
  );

  readonly productosActivos = computed(
    () => this.resumen()?.productos.activos ?? 0,
  );

  readonly productosInactivos = computed(
    () => this.resumen()?.productos.inactivos ?? 0,
  );

  readonly productosStockBajo = computed(
    () => this.resumen()?.productos.stockBajo ?? 0,
  );

  readonly productosSinStock = computed(
    () => this.resumen()?.productos.sinStock ?? 0,
  );

  readonly productosStockSuficiente = computed(
    () => Math.max(
      0,
      this.productosActivos() - this.productosStockBajo(),
    ),
  );

  readonly porcentajeProductosActivos = computed(
    () => this.calcularPorcentaje(
      this.productosActivos(),
      this.totalProductos(),
    ),
  );

  readonly porcentajeStockBajo = computed(
    () => this.calcularPorcentaje(
      this.productosStockBajo(),
      this.productosActivos(),
    ),
  );

  readonly cantidadVentas = computed(
    () => this.resumen()?.ventas.cantidad ?? 0,
  );

  readonly totalVentas = computed(
    () => this.resumen()?.ventas.total ?? 0,
  );

  readonly totalCobrado = computed(
    () => this.resumen()?.ventas.totalCobrado ?? 0,
  );

  readonly saldoPendiente = computed(
    () => this.resumen()?.ventas.saldoPendiente ?? 0,
  );

  readonly porcentajeCobrado = computed(
    () => this.calcularPorcentaje(
      this.totalCobrado(),
      this.totalVentas(),
    ),
  );

  readonly cantidadCompras = computed(
    () => this.resumen()?.compras.cantidad ?? 0,
  );

  readonly totalCompras = computed(
    () => this.resumen()?.compras.total ?? 0,
  );

  readonly clientesActivos = computed(
    () => this.resumen()?.clientes.activos ?? 0,
  );

  readonly proveedoresActivos = computed(
    () => this.resumen()?.proveedores.activos ?? 0,
  );

  readonly hayCajaAbierta = computed(
    () => this.resumen()?.caja.abierta ?? false,
  );

  readonly cajaAbierta = computed(
    () => this.resumen()?.caja.datos ?? null,
  );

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
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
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
    this.cargarResumen();
  }

  cargarResumen(): void {
    if (
      this.isLoading() ||
      !this.puedeVerReportes()
    ) {
      return;
    }

    this.isLoading.set(true);
    this.errorCarga.set(false);
    this.errorMessage.set('');

    this.reporteService
      .getResumenGeneral()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: resumen => {
          this.resumen.set(resumen);
        },
        error: (error: HttpErrorResponse) => {
          this.resumen.set(null);
          this.errorCarga.set(true);
          this.errorMessage.set(
            this.obtenerMensajeError(error),
          );
        },
      });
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
      total <= 0 ||
      valor < 0
    ) {
      return 0;
    }

    return Math.min(
      100,
      Math.round(valor / total * 10000) / 100,
    );
  }

  formatearMoneda(valor: number): string {
    return Number.isFinite(valor)
      ? this.formatoMoneda.format(valor)
      : '—';
  }

  formatearNumero(valor: number): string {
    return Number.isFinite(valor)
      ? this.formatoNumero.format(valor)
      : '—';
  }

  formatearPorcentaje(valor: number): string {
    return Number.isFinite(valor)
      ? `${this.formatoPorcentaje.format(valor)} %`
      : '—';
  }

  formatearFecha(fecha: string | null): string {
    if (!fecha) {
      return 'Sin información';
    }

    const fechaNormalizada =
      /(?:Z|[+-]\d{2}:\d{2})$/i.test(fecha)
        ? fecha
        : `${fecha}Z`;

    const fechaConsulta = new Date(fechaNormalizada);

    return Number.isNaN(fechaConsulta.getTime())
      ? 'Sin información'
      : this.formatoFecha.format(fechaConsulta);
  }

  private obtenerMensajeError(
    error: HttpErrorResponse,
  ): string {
    const mensaje =
      typeof error.error === 'string'
        ? error.error.trim()
        : typeof error.error?.mensaje === 'string'
          ? error.error.mensaje.trim()
          : '';

    switch (error.status) {
      case 0:
        return 'No se pudo establecer conexión con el servidor.';

      case 400:
        return mensaje ||
          'Los datos enviados no son válidos.';

      case 401:
        return 'Tu sesión ha expirado.';

      case 403:
        return 'No tenés permisos para consultar reportes.';

      case 404:
        return 'No se encontró la información solicitada.';

      case 409:
        return mensaje ||
          'No se pudo completar la consulta debido a un conflicto.';

      case 429:
        return 'Demasiadas solicitudes. Intentá nuevamente más tarde.';

      case 500:
        return 'Ocurrió un error interno en el servidor.';

      default:
        return 'No se pudo cargar el resumen general.';
    }
  }
}
