import {
  Component,
  DestroyRef,
  OnInit,
  inject,
  input,
  signal
} from '@angular/core';

import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { ProductoService } from '../../../core/services/producto.service';
import { Producto } from '../../../models/producto.model';

@Component({
  selector: 'app-producto-detalle',
  standalone: true,
  imports: [],
  templateUrl: './producto-detalle.component.html',
  styleUrl: './producto-detalle.component.scss'
})
export class ProductoDetalleComponent implements OnInit {
  private readonly productoService = inject(ProductoService);
  private readonly destroyRef = inject(DestroyRef);

  readonly productoId = input.required<number>();

  readonly producto = signal<Producto | null>(null);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);

  private readonly formatoPrecio = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  private readonly formatoCantidad = new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3
  });

  private readonly formatoFecha = new Intl.DateTimeFormat('es-AR', {
    timeZone: 'America/Argentina/Cordoba',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });

  ngOnInit(): void {
    this.cargarProducto();
  }

  cargarProducto(): void {
    if (this.cargando()) {
      return;
    }

    this.cargando.set(true);
    this.error.set(null);
    this.producto.set(null);

    this.productoService
      .obtenerProductoPorId(this.productoId())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false))
      )
      .subscribe({
        next: producto => {
          this.producto.set(producto);
        },
        error: (error: HttpErrorResponse) => {
          switch (error.status) {
            case 0:
              this.error.set(
                'No se pudo establecer conexión con el servidor.'
              );
              break;

            case 401:
              this.error.set(
                'Tu sesión no es válida o ha expirado.'
              );
              break;

            case 403:
              this.error.set(
                'No tenés permisos para consultar este producto.'
              );
              break;

            case 404:
              this.error.set(
                'El producto solicitado no existe.'
              );
              break;

            default:
              this.error.set(
                'No se pudo cargar el detalle del producto.'
              );
              break;
          }
        }
      });
  }

  reintentar(): void {
    this.cargarProducto();
  }

  formatearPrecio(precio: number): string {
    return this.formatoPrecio.format(precio);
  }

  formatearCantidad(cantidad: number): string {
    return this.formatoCantidad.format(cantidad);
  }

  formatearFecha(fecha: string): string {
    const valor = new Date(fecha);

    return Number.isNaN(valor.getTime())
      ? 'No disponible'
      : this.formatoFecha.format(valor);
  }

  tieneStockBajo(producto: Producto): boolean {
    return (
      producto.activo &&
      producto.stockMinimo > 0 &&
      producto.stock <= producto.stockMinimo
    );
  }
}