import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, map } from 'rxjs';

import { ReporteService } from '../../../core/services/reporte.service';
import { AuthService } from '../../../core/services/auth.service';
import { Permisos } from '../../../core/constants/permisos.constants';

import {
  FiltrosPeriodoReporte,
  MovimientoComercialPorDiaDto,
} from '../../../models/reporte.model';

type TipoReporteComercial = 'ventas' | 'compras';

interface ResultadoReporteComercial {
  cantidad: number;
  total: number;
  promedio: number;
  movimientos: MovimientoComercialPorDiaDto[];
}

interface PeriodoConsultado {
  desde: string;
  hasta: string;
}

@Component({
  selector: 'app-reporte-comercial',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
  ],
  templateUrl: './reporte-comercial.component.html',
  styleUrl: './reporte-comercial.component.scss',
})
export class ReporteComercialComponent implements OnInit {
  private readonly reporteService = inject(ReporteService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly tipo = input.required<TipoReporteComercial>();

  readonly desde = signal('');
  readonly hasta = signal('');

  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly errorValidacion = signal('');

  readonly resultado = signal<ResultadoReporteComercial | null>(
    null,
  );

  readonly periodoConsultado = signal<PeriodoConsultado | null>(
    null,
  );

  readonly puedeVerReportes = computed(() =>
    this.authService.hasPermission(Permisos.ReportesVer),
  );

  readonly esReporteVentas = computed(
    () => this.tipo() === 'ventas',
  );

  readonly nombreOperaciones = computed(
    () => this.esReporteVentas() ? 'ventas' : 'compras',
  );

  readonly cantidadOperaciones = computed(
    () => this.resultado()?.cantidad ?? 0,
  );

  readonly importeTotal = computed(
    () => this.resultado()?.total ?? 0,
  );

  readonly importePromedio = computed(
    () => this.resultado()?.promedio ?? 0,
  );

  readonly movimientos = computed(() =>
    [...(this.resultado()?.movimientos ?? [])].sort(
      (a, b) => a.fecha.localeCompare(b.fecha),
    ),
  );

  readonly cantidadDias = computed(
    () => this.movimientos().length,
  );

  readonly hayMovimientos = computed(
    () => this.movimientos().length > 0,
  );

  readonly importeMaximo = computed(() =>
    this.movimientos().reduce(
      (maximo, movimiento) =>
        Math.max(maximo, movimiento.total),
      0,
    ),
  );

  readonly filtrosModificados = computed(() => {
    const periodo = this.periodoConsultado();

    return periodo !== null &&
      (
        periodo.desde !== this.desde() ||
        periodo.hasta !== this.hasta()
      );
  });

  readonly movimientosGrafico = computed(() => {
    const maximo = this.importeMaximo();

    return this.movimientos().map(movimiento => ({
      ...movimiento,
      porcentaje: maximo > 0
        ? Math.min(
            100,
            Math.max(0, movimiento.total / maximo * 100),
          )
        : 0,
    }));
  });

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

  ngOnInit(): void {
    this.establecerPeriodoPredeterminado();
    this.consultarReporte();
  }

  actualizarDesde(valor: string): void {
    this.desde.set(valor);
    this.errorValidacion.set('');
  }

  actualizarHasta(valor: string): void {
    this.hasta.set(valor);
    this.errorValidacion.set('');
  }

  establecerPeriodoPredeterminado(): void {
    if (this.isLoading()) {
      return;
    }

    const hoy = new Date();

    const fechaActual = new Date(Date.UTC(
      hoy.getUTCFullYear(),
      hoy.getUTCMonth(),
      hoy.getUTCDate(),
    ));

    const fechaInicial = new Date(fechaActual);

    fechaInicial.setUTCDate(
      fechaInicial.getUTCDate() - 29,
    );

    this.desde.set(
      fechaInicial.toISOString().slice(0, 10),
    );

    this.hasta.set(
      fechaActual.toISOString().slice(0, 10),
    );

    this.errorValidacion.set('');
  }

  consultarReporte(): void {
    if (
      this.isLoading() ||
      !this.puedeVerReportes()
    ) {
      return;
    }

    this.errorValidacion.set('');

    const filtros = this.crearFiltrosPeriodo();

    if (!filtros) {
      return;
    }

    const periodo: PeriodoConsultado = {
      desde: this.desde(),
      hasta: this.hasta(),
    };

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.resultado.set(null);
    this.periodoConsultado.set(null);

    const solicitud = this.esReporteVentas()
      ? this.reporteService
          .getReporteVentas(filtros)
          .pipe(
            map(reporte => ({
              cantidad: reporte.cantidadVentas,
              total: reporte.totalVentas,
              promedio: reporte.promedioVenta,
              movimientos: reporte.ventasPorDia,
            })),
          )
      : this.reporteService
          .getReporteCompras(filtros)
          .pipe(
            map(reporte => ({
              cantidad: reporte.cantidadCompras,
              total: reporte.totalCompras,
              promedio: reporte.promedioCompra,
              movimientos: reporte.comprasPorDia,
            })),
          );

    solicitud
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: resultado => {
          this.resultado.set(resultado);
          this.periodoConsultado.set(periodo);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(
            this.obtenerMensajeError(error),
          );
        },
      });
  }

  restablecerPeriodo(): void {
    if (this.isLoading()) {
      return;
    }

    this.establecerPeriodoPredeterminado();
    this.consultarReporte();
  }

  cerrarMensajeError(): void {
    this.errorMessage.set('');
  }

  formatearMoneda(valor: number): string {
    return this.formatoMoneda.format(valor);
  }

  formatearNumero(valor: number): string {
    return this.formatoNumero.format(valor);
  }

  formatearFecha(valor: string): string {
    const fecha = this.interpretarFecha(valor);

    if (!fecha) {
      return 'Sin información';
    }

    return new Intl.DateTimeFormat(
      'es-AR',
      {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        timeZone: 'UTC',
      },
    ).format(fecha);
  }

  private crearFiltrosPeriodo():
    FiltrosPeriodoReporte | null {
    const desde = this.interpretarFecha(this.desde());
    const hasta = this.interpretarFecha(this.hasta());

    if (!desde || !hasta) {
      this.errorValidacion.set(
        'Ingresá una fecha inicial y una fecha final válidas.',
      );

      return null;
    }

    if (desde.getTime() > hasta.getTime()) {
      this.errorValidacion.set(
        'La fecha inicial no puede ser posterior a la fecha final.',
      );

      return null;
    }

    const dias =
      (hasta.getTime() - desde.getTime()) /
      86400000 + 1;

    if (dias > 366) {
      this.errorValidacion.set(
        'El período seleccionado no puede superar los 366 días.',
      );

      return null;
    }

    const hastaExclusivo = new Date(hasta);

    hastaExclusivo.setUTCDate(
      hastaExclusivo.getUTCDate() + 1,
    );

    return {
      desde: desde.toISOString(),
      hasta: hastaExclusivo.toISOString(),
    };
  }

  private interpretarFecha(valor: string): Date | null {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
      return null;
    }

    const fecha = new Date(
      `${valor}T00:00:00.000Z`,
    );

    if (
      Number.isNaN(fecha.getTime()) ||
      fecha.toISOString().slice(0, 10) !== valor ||
      fecha.getUTCFullYear() < 1
    ) {
      return null;
    }

    return fecha;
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
          : 'El período seleccionado no es válido.';

      case 401:
        return 'Tu sesión ha expirado.';

      case 403:
        return 'No tenés permisos para consultar reportes.';

      case 429:
        return 'Demasiadas solicitudes. Intentá nuevamente más tarde.';

      case 500:
        return 'Ocurrió un error interno en el servidor.';

      default:
        return 'No se pudo generar el reporte solicitado.';
    }
  }
}