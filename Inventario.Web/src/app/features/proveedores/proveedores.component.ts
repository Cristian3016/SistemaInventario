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
import { ProveedorService } from '../../core/services/proveedor.service';
import { Proveedor } from '../../models/proveedor.model';
import { ProveedorFormularioComponent } from './proveedor-formulario/proveedor-formulario.component';
import { ProveedorDetalleComponent } from './proveedor-detalle/proveedor-detalle.component';

@Component({
  selector: 'app-proveedores',
  standalone: true,
  imports: [
  CommonModule,
  FormsModule,
  ProveedorFormularioComponent,
  ProveedorDetalleComponent
],
  templateUrl: './proveedores.component.html',
  styleUrl: './proveedores.component.scss'
})
export class ProveedoresComponent implements OnInit {
  private readonly proveedorService = inject(ProveedorService);
  private readonly destroyRef = inject(DestroyRef);

  readonly proveedores = signal<Proveedor[]>([]);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);

  readonly busqueda = signal('');
  readonly filtroEstado = signal('todos');
  readonly paginaActual = signal(1);
  readonly tamanoPagina = signal(10);
  readonly opcionesTamanoPagina = [5, 10, 20, 50];

  readonly formularioAbierto = signal(false);
  readonly detalleAbierto = signal(false);
  readonly proveedorSeleccionado = signal<Proveedor | null>(null);

  readonly mensajeExito = signal<string | null>(null);
  readonly errorOperacion = signal<string | null>(null);
  readonly cambiandoEstado = signal<number | null>(null);

  readonly totalProveedores = computed(() =>
    this.proveedores().length
  );

  readonly totalActivos = computed(() =>
    this.proveedores().filter(p => p.activo).length
  );

  readonly totalInactivos = computed(() =>
    this.proveedores().filter(p => !p.activo).length
  );

  readonly hayFiltrosActivos = computed(() =>
    this.busqueda().trim() !== '' ||
    this.filtroEstado() !== 'todos'
  );

  readonly proveedoresFiltrados = computed(() => {
    const termino = this.normalizarTexto(this.busqueda());
    const estado = this.filtroEstado();

    return this.proveedores()
      .filter(proveedor => {
        const campos = [
          proveedor.razonSocial,
          proveedor.nombreFantasia,
          proveedor.cuit,
          proveedor.email,
          proveedor.telefono,
          proveedor.direccion,
          proveedor.contacto
        ];

        const coincideBusqueda = campos.some(campo =>
          this.normalizarTexto(campo ?? '').includes(termino)
        );

        const coincideEstado =
          estado === 'todos' ||
          (estado === 'activos' && proveedor.activo) ||
          (estado === 'inactivos' && !proveedor.activo);

        return coincideBusqueda && coincideEstado;
      })
      .sort((a, b) =>
        a.razonSocial.localeCompare(b.razonSocial, 'es-AR')
      );
  });

  readonly totalFiltrados = computed(() =>
    this.proveedoresFiltrados().length
  );

  readonly totalPaginas = computed(() =>
    Math.max(
      1,
      Math.ceil(this.totalFiltrados() / this.tamanoPagina())
    )
  );

  readonly proveedoresPaginados = computed(() => {
    const inicio = (this.paginaActual() - 1) * this.tamanoPagina();

    return this.proveedoresFiltrados().slice(
      inicio,
      inicio + this.tamanoPagina()
    );
  });

  readonly registroInicial = computed(() =>
    this.totalFiltrados() === 0
      ? 0
      : (this.paginaActual() - 1) * this.tamanoPagina() + 1
  );

  readonly registroFinal = computed(() =>
    Math.min(
      this.paginaActual() * this.tamanoPagina(),
      this.totalFiltrados()
    )
  );

  ngOnInit(): void {
    this.cargarProveedores();
  }

  cargarProveedores(): void {
    if (this.cargando()) {
      return;
    }

    this.cargando.set(true);
    this.error.set(null);

    this.proveedorService
      .obtenerProveedores()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false))
      )
      .subscribe({
        next: proveedores => {
          this.proveedores.set(proveedores);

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

  cambiarFiltroEstado(valor: string): void {
    if (!['todos', 'activos', 'inactivos'].includes(valor)) {
      return;
    }

    this.filtroEstado.set(valor);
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
    this.filtroEstado.set('todos');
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
    if (this.operacionBloqueada()) {
      return;
    }

    this.proveedorSeleccionado.set(null);
    this.mensajeExito.set(null);
    this.errorOperacion.set(null);
    this.formularioAbierto.set(true);
  }

  editarProveedor(proveedor: Proveedor): void {
    if (this.operacionBloqueada() || !proveedor.activo) {
      return;
    }

    this.proveedorSeleccionado.set(proveedor);
    this.mensajeExito.set(null);
    this.errorOperacion.set(null);
    this.formularioAbierto.set(true);
  }

  alCerrarFormulario(): void {
    this.formularioAbierto.set(false);
    this.proveedorSeleccionado.set(null);
  }

  alProveedorCreado(): void {
    this.alCerrarFormulario();
    this.limpiarFiltros();

    this.mensajeExito.set(
      'Proveedor creado correctamente.'
    );

    this.cargarProveedores();
  }

  alProveedorActualizado(): void {
    this.alCerrarFormulario();

    this.mensajeExito.set(
      'Proveedor actualizado correctamente.'
    );

    this.cargarProveedores();
  }

  verDetalle(proveedor: Proveedor): void {
    if (this.operacionBloqueada()) {
      return;
    }

    this.proveedorSeleccionado.set(proveedor);
    this.detalleAbierto.set(true);
  }

  cerrarDetalle(): void {
    this.detalleAbierto.set(false);
    this.proveedorSeleccionado.set(null);
  }

  cambiarEstadoProveedor(proveedor: Proveedor): void {
    if (this.operacionBloqueada()) {
      return;
    }

    const activar = !proveedor.activo;
    const accion = activar ? 'activar' : 'desactivar';

    const confirmado = window.confirm(
      `¿Está seguro de ${accion} al proveedor "${proveedor.razonSocial}"?`
    );

    if (!confirmado) {
      return;
    }

    this.cambiandoEstado.set(proveedor.id);
    this.mensajeExito.set(null);
    this.errorOperacion.set(null);

    const solicitud = activar
      ? this.proveedorService.activarProveedor(proveedor.id)
      : this.proveedorService.desactivarProveedor(proveedor.id);

    solicitud
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cambiandoEstado.set(null))
      )
      .subscribe({
        next: respuesta => {
          this.proveedores.update(proveedores =>
            proveedores.map(p =>
              p.id === proveedor.id
                ? { ...p, activo: respuesta.activo }
                : p
            )
          );

          if (this.paginaActual() > this.totalPaginas()) {
            this.paginaActual.set(this.totalPaginas());
          }

          this.mensajeExito.set(respuesta.mensaje);
        },
        error: (error: HttpErrorResponse) => {
          this.errorOperacion.set(
            this.obtenerMensajeError(error)
          );
        }
      });
  }

  cerrarMensajeExito(): void {
    this.mensajeExito.set(null);
  }

  cerrarErrorOperacion(): void {
    this.errorOperacion.set(null);
  }

  readonly operacionBloqueada = computed(() =>
    this.cargando() ||
    this.cambiandoEstado() !== null ||
    this.formularioAbierto() ||
    this.detalleAbierto()
  );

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
        return 'El proveedor no fue encontrado.';

      case 409:
        return typeof error.error === 'string'
          ? error.error
          : 'No se pudo completar la operación debido a un conflicto.';

      default:
        return 'Ocurrió un error inesperado. Intente nuevamente.';
    }
  }
}