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
  FiltrosProductosMasVendidos,
  ReporteProductosMasVendidosDto,
} from '../../../models/reporte.model';

interface FiltrosConsultados {
  desde: string;
  hasta: string;
  limite: number;
}

@Component({
  selector: 'app-reporte-productos-vendidos',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
  ],
  templateUrl: './reporte-productos-vendidos.component.html',
  styleUrl: './reporte-productos-vendidos.component.scss',
})
export class ReporteProductosVendidosComponent implements OnInit {
  private readonly reporteService = inject(ReporteService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly desde = signal('');
  readonly hasta = signal('');
  readonly limite = signal(10);

  readonly opcionesLimite = [10, 20, 50, 100];

  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly errorValidacion = signal('');

  readonly resultado =
    signal<ReporteProductosMasVendidosDto | null>(null);

  readonly filtrosConsultados =
    signal<FiltrosConsultados | null>(null);

  readonly puedeVerReportes = computed(() =>
    this.authService.hasPermission(Permisos.ReportesVer),
  );

  readonly productos = computed(
    () => this.resultado()?.productos ?? [],
  );

  readonly cantidadProductos = computed(
    () => this.resultado()?.cantidadProductos ?? 0,
  );

  readonly hayProductos = computed(
    () => this.productos().length > 0,
  );

  readonly totalVendido = computed(() =>
    this.productos().reduce(
      (total, producto) =>
        total + producto.totalVendido,
      0,
    ),
  );

  readonly productoLider = computed(
    () => this.productos()[0] ?? null,
  );

  readonly cantidadMaxima = computed(() =>
    this.productos().reduce(
      (maximo, producto) =>
        Math.max(maximo, producto.cantidadVendida),
      0,
    ),
  );

  readonly productosGrafico = computed(() => {
    const maximo = this.cantidadMaxima();

    return this.productos()
      .slice(0, 10)
      .map((producto, indice) => ({
        ...producto,
        posicion: indice + 1,
        porcentaje: maximo > 0
          ? Math.min(
              100,
              Math.max(
                0,
                producto.cantidadVendida / maximo * 100,
              ),
            )
          : 0,
      }));
  });

  readonly filtrosModificados = computed(() => {
    const filtros = this.filtrosConsultados();

    return filtros !== null &&
      (
        filtros.desde !== this.desde() ||
        filtros.hasta !== this.hasta() ||
        filtros.limite !== this.limite()
      );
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

  private readonly formatoCantidad = new Intl.NumberFormat(
    'es-AR',
    {
      minimumFractionDigits: 0,
      maximumFractionDigits: 3,
    },
  );

  private readonly formatoFecha = new Intl.DateTimeFormat(
    'es-AR',
    {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'UTC',
    },
  );

  ngOnInit(): void {
    this.establecerFiltrosPredeterminados();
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

  actualizarLimite(valor: number): void {
    if (!this.opcionesLimite.includes(valor)) {
      return;
    }

    this.limite.set(valor);
    this.errorValidacion.set('');
  }

  establecerFiltrosPredeterminados(): void {
    if (this.isLoading()) {
      return;
    }

    const hoy = new Date();

    const fechaFinal = new Date(Date.UTC(
      hoy.getUTCFullYear(),
      hoy.getUTCMonth(),
      hoy.getUTCDate(),
    ));

    const fechaInicial = new Date(fechaFinal);

    fechaInicial.setUTCDate(
      fechaInicial.getUTCDate() - 29,
    );

    this.desde.set(
      fechaInicial.toISOString().slice(0, 10),
    );

    this.hasta.set(
      fechaFinal.toISOString().slice(0, 10),
    );

    this.limite.set(10);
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

    const filtros = this.crearFiltros();

    if (!filtros) {
      return;
    }

    const filtrosActuales: FiltrosConsultados = {
      desde: this.desde(),
      hasta: this.hasta(),
      limite: this.limite(),
    };

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.resultado.set(null);
    this.filtrosConsultados.set(null);

    this.reporteService
      .getProductosMasVendidos(filtros)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: resultado => {
          this.resultado.set(resultado);
          this.filtrosConsultados.set(filtrosActuales);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(
            this.obtenerMensajeError(error),
          );
        },
      });
  }

  restablecerFiltros(): void {
    if (this.isLoading()) {
      return;
    }

    this.establecerFiltrosPredeterminados();
    this.consultarReporte();
  }

  cerrarMensajeError(): void {
    this.errorMessage.set('');
  }

  formatearMoneda(valor: number): string {
    return this.formatoMoneda.format(valor);
  }

  formatearCantidad(valor: number): string {
    return this.formatoCantidad.format(valor);
  }

  formatearFecha(valor: string): string {
    const fecha = this.interpretarFecha(valor);

    return fecha
      ? this.formatoFecha.format(fecha)
      : 'Sin información';
  }

  private crearFiltros():
    FiltrosProductosMasVendidos | null {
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

    if (!this.opcionesLimite.includes(this.limite())) {
      this.errorValidacion.set(
        'El límite de productos seleccionado no es válido.',
      );

      return null;
    }

    const hastaExclusivo = new Date(hasta);

    hastaExclusivo.setUTCDate(
      hastaExclusivo.getUTCDate() + 1,
    );

    if (hastaExclusivo.getUTCFullYear() > 9999) {
      this.errorValidacion.set(
        'La fecha final seleccionada no es válida.',
      );

      return null;
    }

    return {
      desde: desde.toISOString(),
      hasta: hastaExclusivo.toISOString(),
      limite: this.limite(),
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
        return 'No se pudo generar el reporte solicitado.';
    }
  }
}