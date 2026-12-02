import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
  viewChild
} from '@angular/core';

import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';
import { ProductoService } from '../../core/services/producto.service';
import { Permisos } from '../../core/constants/permisos.constants';
import { Producto } from '../../models/producto.model';
import { ProductoFormularioComponent } from './producto-formulario/producto-formulario.component';
import { ProductoDetalleComponent } from './producto-detalle/producto-detalle.component';

type FiltroEstado = 'todos' | 'activos' | 'inactivos';

type FiltroStock = 'todos' | 'con-stock' | 'stock-bajo' | 'sin-stock';

type ColumnaOrden =
  | 'id'
  | 'nombre'
  | 'codigoSku'
  | 'precio'
  | 'stock'
  | 'stockMinimo'
  | 'activo';

type DireccionOrden = 'asc' | 'desc';

type TamanoPagina = 10 | 25 | 50;

@Component({
  selector: 'app-productos',
  standalone: true,
  imports: [
    ProductoFormularioComponent,
    ProductoDetalleComponent
  ],
  templateUrl: './productos.component.html',
  styleUrl: './productos.component.scss'
})
export class ProductosComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly productoService = inject(ProductoService);
  private readonly destroyRef = inject(DestroyRef);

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

  private readonly comparadorTexto = new Intl.Collator('es-AR', {
    sensitivity: 'base',
    numeric: true
  });

  readonly puedeGestionarProductos = computed(() =>
    this.authService.hasPermission(Permisos.ProductosGestionar)
  );

  readonly productos = signal<Producto[]>([]);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly formularioAbierto = signal(false);
  readonly formularioProducto = viewChild(ProductoFormularioComponent);
  readonly mensajeExito = signal<string | null>(null);
  readonly productoDetalleId = signal<number | null>(null);

  readonly busqueda = signal('');
  readonly filtroEstado = signal<FiltroEstado>('todos');
  readonly filtroStock = signal<FiltroStock>('todos');

  readonly columnaOrden = signal<ColumnaOrden>('id');
  readonly direccionOrden = signal<DireccionOrden>('asc');

  readonly paginaActual = signal(1);
  readonly tamanoPagina = signal<TamanoPagina>(10);
  readonly opcionesTamanoPagina = [10, 25, 50] as const;

  readonly totalProductos = computed(() =>
    this.productos().length
  );

  readonly totalProductosActivos = computed(() =>
    this.productos().filter(producto => producto.activo).length
  );

  readonly totalProductosInactivos = computed(() =>
    this.productos().filter(producto => !producto.activo).length
  );

  readonly totalProductosStockBajo = computed(() =>
    this.productos().filter(producto =>
      this.tieneStockBajo(producto)
    ).length
  );

  readonly hayFiltrosActivos = computed(() =>
    this.busqueda().trim() !== '' ||
    this.filtroEstado() !== 'todos' ||
    this.filtroStock() !== 'todos'
  );

  readonly productosFiltrados = computed(() => {
    const termino = this.normalizarTexto(this.busqueda());
    const estado = this.filtroEstado();
    const stock = this.filtroStock();

    return this.productos().filter(producto => {
      const nombre = this.normalizarTexto(producto.nombre);
      const sku = this.normalizarTexto(producto.codigoSku ?? '');

      const coincideBusqueda =
        !termino ||
        nombre.includes(termino) ||
        sku.includes(termino);

      const coincideEstado =
        estado === 'todos' ||
        (estado === 'activos' && producto.activo) ||
        (estado === 'inactivos' && !producto.activo);

      const coincideStock =
        stock === 'todos' ||
        (stock === 'con-stock' && producto.stock > 0) ||
        (stock === 'stock-bajo' && this.tieneStockBajo(producto)) ||
        (stock === 'sin-stock' && producto.stock === 0);

      return coincideBusqueda && coincideEstado && coincideStock;
    });
  });

  readonly productosOrdenados = computed(() => {
    const columna = this.columnaOrden();
    const direccion = this.direccionOrden() === 'asc' ? 1 : -1;

    return [...this.productosFiltrados()].sort((a, b) => {
      const comparacion = this.compararProductos(a, b, columna);

      if (comparacion === 0) {
        return a.id - b.id;
      }

      return comparacion * direccion;
    });
  });

  readonly totalResultados = computed(() =>
    this.productosOrdenados().length
  );

  readonly totalPaginas = computed(() =>
    Math.max(
      1,
      Math.ceil(this.totalResultados() / this.tamanoPagina())
    )
  );

  readonly productosPaginados = computed(() => {
    const inicio = (this.paginaActual() - 1) * this.tamanoPagina();
    const fin = inicio + this.tamanoPagina();

    return this.productosOrdenados().slice(inicio, fin);
  });

  readonly rangoDesde = computed(() => {
    if (this.totalResultados() === 0) {
      return 0;
    }

    return (this.paginaActual() - 1) * this.tamanoPagina() + 1;
  });

  readonly rangoHasta = computed(() =>
    Math.min(
      this.paginaActual() * this.tamanoPagina(),
      this.totalResultados()
    )
  );

  readonly puedeRetroceder = computed(() =>
    this.paginaActual() > 1
  );

  readonly puedeAvanzar = computed(() =>
    this.paginaActual() < this.totalPaginas()
  );

  ngOnInit(): void {
    this.cargarProductos();
  }

  cargarProductos(): void {
    if (this.cargando()) {
      return;
    }

    this.cargando.set(true);
    this.error.set(null);

    this.productoService.obtenerProductos()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false))
      )
      .subscribe({
        next: productos => {
          this.productos.set(productos);
          this.ajustarPaginaActual();
        },
        error: (error: HttpErrorResponse) => {
          if (error.status === 403) {
            this.error.set(
              'No tienes permisos para consultar los productos.'
            );
            return;
          }

          if (error.status === 0) {
            this.error.set(
              'No se pudo establecer conexión con el servidor.'
            );
            return;
          }

          this.error.set(
            'No se pudieron cargar los productos. Intente nuevamente.'
          );
        }
      });
  }

  abrirFormulario(dialogo: HTMLDialogElement): void {
    if (
      !this.puedeGestionarProductos() ||
      dialogo.open
    ) {
      return;
    }

    dialogo.showModal();
    this.formularioAbierto.set(true);
  }

  cerrarFormulario(dialogo: HTMLDialogElement): void {
  const formulario = this.formularioProducto();

  if (formulario?.guardando()) {
    return;
  }

  if (formulario?.tieneCambiosSinGuardar()) {
    const confirmar = window.confirm(
      'Tenés cambios sin guardar. ¿Deseás cerrar el formulario y perder los datos ingresados?'
    );

    if (!confirmar) {
      return;
    }
  }

  dialogo.close();
}

  alCancelarFormulario(
    evento: Event,
    dialogo: HTMLDialogElement
  ): void {
    evento.preventDefault();

    this.cerrarFormulario(dialogo);
  }

  alCerrarFormulario(): void {
    this.formularioAbierto.set(false);
  }

  alCrearProducto(
    producto: Producto,
    dialogo: HTMLDialogElement
  ): void {
    this.mensajeExito.set(
      `El producto "${producto.nombre}" se registró correctamente.`
    );

    dialogo.close();
    this.cargarProductos();
  }

  cerrarNotificacion(): void {
    this.mensajeExito.set(null);
  }

  reintentar(): void {
    this.cargarProductos();
  }

  actualizarBusqueda(valor: string): void {
    this.busqueda.set(valor);
    this.paginaActual.set(1);
  }

  limpiarBusqueda(): void {
    this.busqueda.set('');
    this.paginaActual.set(1);
  }

  actualizarFiltroEstado(estado: string): void {
    if (
      estado === 'todos' ||
      estado === 'activos' ||
      estado === 'inactivos'
    ) {
      this.filtroEstado.set(estado);
      this.paginaActual.set(1);
    }
  }

  actualizarFiltroStock(stock: string): void {
    if (
      stock === 'todos' ||
      stock === 'con-stock' ||
      stock === 'stock-bajo' ||
      stock === 'sin-stock'
    ) {
      this.filtroStock.set(stock);
      this.paginaActual.set(1);
    }
  }

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.filtroEstado.set('todos');
    this.filtroStock.set('todos');
    this.paginaActual.set(1);
  }

  cambiarOrden(columna: ColumnaOrden): void {
    if (this.columnaOrden() === columna) {
      this.direccionOrden.update(direccion =>
        direccion === 'asc' ? 'desc' : 'asc'
      );
    } else {
      this.columnaOrden.set(columna);
      this.direccionOrden.set('asc');
    }

    this.paginaActual.set(1);
  }

  obtenerEstadoOrden(
    columna: ColumnaOrden
  ): 'ascending' | 'descending' | 'none' {
    if (this.columnaOrden() !== columna) {
      return 'none';
    }

    return this.direccionOrden() === 'asc'
      ? 'ascending'
      : 'descending';
  }

  cambiarTamanoPagina(valor: string): void {
    const tamano = Number(valor);

    if (tamano === 10 || tamano === 25 || tamano === 50) {
      this.tamanoPagina.set(tamano);
      this.paginaActual.set(1);
    }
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

  private ajustarPaginaActual(): void {
    this.paginaActual.set(
      Math.max(
        1,
        Math.min(this.paginaActual(), this.totalPaginas())
      )
    );
  }

  private compararProductos(
    a: Producto,
    b: Producto,
    columna: ColumnaOrden
  ): number {
    switch (columna) {
      case 'nombre':
        return this.comparadorTexto.compare(a.nombre, b.nombre);

      case 'codigoSku':
        return this.comparadorTexto.compare(
          a.codigoSku ?? '',
          b.codigoSku ?? ''
        );

      case 'precio':
        return a.precio - b.precio;

      case 'stock':
        return a.stock - b.stock;

      case 'stockMinimo':
        return a.stockMinimo - b.stockMinimo;

      case 'activo':
        return Number(b.activo) - Number(a.activo);

      case 'id':
        return a.id - b.id;
    }
  }

  tieneStockBajo(producto: Producto): boolean {
    return (
      producto.activo &&
      producto.stockMinimo > 0 &&
      producto.stock <= producto.stockMinimo
    );
  }

  private normalizarTexto(valor: string): string {
    return valor
      .trim()
      .toLocaleLowerCase('es-AR')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  formatearPrecio(precio: number): string {
    return this.formatoPrecio.format(precio);
  }

  formatearCantidad(cantidad: number): string {
    return this.formatoCantidad.format(cantidad);
  }
  abrirDetalle(
  producto: Producto,
  dialogo: HTMLDialogElement
): void {
  if (dialogo.open) {
    return;
  }

  dialogo.showModal();
  this.productoDetalleId.set(producto.id);
}

cerrarDetalle(dialogo: HTMLDialogElement): void {
  dialogo.close();
}

alCerrarDetalle(dialogo: HTMLDialogElement): void {
  if (!dialogo.open) {
    this.productoDetalleId.set(null);
  }
}
}
