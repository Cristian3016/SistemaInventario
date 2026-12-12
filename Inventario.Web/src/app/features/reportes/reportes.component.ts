import {
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';

import { AuthService } from '../../core/services/auth.service';
import { Permisos } from '../../core/constants/permisos.constants';
import { ReporteResumenComponent,} from './reporte-resumen/reporte-resumen.component';
import { ReporteComercialComponent } from './reporte-comercial/reporte-comercial.component';
import { ReporteProductosVendidosComponent } from './reporte-productos-vendidos/reporte-productos-vendidos.component';
import { ReporteStockBajoComponent } from './reporte-stock-bajo/reporte-stock-bajo.component';
import { ReporteValorizacionComponent } from './reporte-valorizacion/reporte-valorizacion.component';
import { ReporteCobrosComponent } from './reporte-cobros/reporte-cobros.component';
import { ReporteCajasComponent } from './reporte-cajas/reporte-cajas.component';

import {
  CategoriaReporte,
  OpcionReporte,
  TipoReporte,
  
} from '../../models/reporte.model';

@Component({
  selector: 'app-reportes',
  standalone: true,
imports: [
  CommonModule,
  ReporteResumenComponent,
  ReporteComercialComponent,
  ReporteProductosVendidosComponent,
  ReporteStockBajoComponent,
  ReporteValorizacionComponent,
  ReporteCobrosComponent,
  ReporteCajasComponent,
],
  templateUrl: './reportes.component.html',
  styleUrl: './reportes.component.scss',
})
export class ReportesComponent {
  private readonly authService = inject(AuthService);

  readonly puedeVerReportes = computed(() =>
    this.authService.hasPermission(Permisos.ReportesVer),
  );

  readonly reporteSeleccionado =
    signal<TipoReporte>('resumen');

  readonly opcionesReportes: readonly OpcionReporte[] = [
    {
      id: 'resumen',
      nombre: 'Resumen general',
      descripcion: 'Indicadores generales del negocio.',
      categoria: 'General',
      requierePeriodo: false,
    },
    {
      id: 'ventas',
      nombre: 'Ventas',
      descripcion: 'Importes, cantidades y evolución de ventas.',
      categoria: 'Gestión comercial',
      requierePeriodo: true,
    },
    {
      id: 'compras',
      nombre: 'Compras',
      descripcion: 'Importes y evolución de compras.',
      categoria: 'Gestión comercial',
      requierePeriodo: true,
    },
    {
      id: 'productos-mas-vendidos',
      nombre: 'Productos más vendidos',
      descripcion: 'Ranking de productos según cantidad vendida.',
      categoria: 'Gestión comercial',
      requierePeriodo: true,
    },
    {
      id: 'stock-bajo',
      nombre: 'Stock bajo',
      descripcion: 'Productos que requieren reposición.',
      categoria: 'Inventario',
      requierePeriodo: false,
    },
    {
      id: 'valorizacion-inventario',
      nombre: 'Valorización de inventario',
      descripcion: 'Valor del stock según el precio de venta.',
      categoria: 'Inventario',
      requierePeriodo: false,
    },
    {
      id: 'cobros-por-metodo',
      nombre: 'Cobros por método de pago',
      descripcion: 'Distribución de cobros en efectivo y electrónicos.',
      categoria: 'Finanzas',
      requierePeriodo: true,
    },
    {
      id: 'cajas',
      nombre: 'Reporte de cajas',
      descripcion: 'Aperturas, cierres, movimientos y arqueos.',
      categoria: 'Finanzas',
      requierePeriodo: true,
    },
  ];

  readonly categorias: readonly CategoriaReporte[] = [
    'General',
    'Gestión comercial',
    'Inventario',
    'Finanzas',
  ];

  readonly gruposReportes = computed(() =>
    this.categorias.map(categoria => ({
      categoria,
      reportes: this.opcionesReportes.filter(
        reporte => reporte.categoria === categoria,
      ),
    })),
  );

  readonly reporteActual = computed(
    () =>
      this.opcionesReportes.find(
        reporte => reporte.id === this.reporteSeleccionado(),
      ) ?? this.opcionesReportes[0],
  );

  readonly totalReportes = computed(
    () => this.opcionesReportes.length,
  );

  seleccionarReporte(tipo: TipoReporte): void {
    if (!this.puedeVerReportes()) {
      return;
    }

    if (
      !this.opcionesReportes.some(
        reporte => reporte.id === tipo,
      )
    ) {
      return;
    }

    this.reporteSeleccionado.set(tipo);
  }
}