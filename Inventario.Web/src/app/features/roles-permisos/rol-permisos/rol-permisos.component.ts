import { A11yModule } from '@angular/cdk/a11y';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize, forkJoin, Observable } from 'rxjs';
import { Permisos } from '../../../core/constants/permisos.constants';
import { AuthService } from '../../../core/services/auth.service';
import { PermisoService } from '../../../core/services/permiso.service';
import { RolService } from '../../../core/services/rol.service';
import {
  Permiso,
  PermisoAsignado,
  PermisoBase,
} from '../../../models/permiso.model';
import {
  Rol,
  RolPermisoRespuesta,
  RolPermisos,
} from '../../../models/rol.model';

@Component({
  selector: 'app-rol-permisos',
  standalone: true,
  imports: [A11yModule, FormsModule],
  templateUrl: './rol-permisos.component.html',
  styleUrl: './rol-permisos.component.scss',
  host: {
    '(document:keydown.escape)': 'cerrar()',
  },
})
export class RolPermisosComponent implements OnInit {
  private readonly rolService = inject(RolService);
  private readonly permisoService = inject(PermisoService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly rol = input.required<Rol>();

  readonly cerrado = output<void>();

  readonly detalle = signal<RolPermisos | null>(null);
  readonly catalogo = signal<Permiso[]>([]);

  readonly isLoading = signal(false);
  readonly isSaving = signal(false);

  readonly errorCarga = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly busqueda = signal('');
  readonly permisoParaQuitar = signal<PermisoAsignado | null>(null);

  readonly puedeConsultar = computed(() =>
    this.authService.hasPermission(
      Permisos.PermisosGestionar,
    ),
  );

  readonly puedeModificar = computed(
    () =>
      this.puedeConsultar() &&
      this.authService.hasRole('Administrador'),
  );

  readonly rolProtegido = computed(
    () => this.rol().id === 1,
  );

  readonly rolActivo = computed(
    () => this.detalle()?.activo ?? this.rol().activo,
  );

  readonly permisosAsignados = computed(
    () => this.detalle()?.permisos ?? [],
  );

  readonly permisosDisponibles = computed(() => {
    const asignados = new Set(
      this.permisosAsignados().map((permiso) => permiso.id),
    );

    return this.catalogo().filter(
      (permiso) => !asignados.has(permiso.id),
    );
  });

  readonly cantidadAsignados = computed(
    () => this.permisosAsignados().length,
  );

  readonly cantidadDisponibles = computed(
    () => this.permisosDisponibles().length,
  );

  readonly asignadosFiltrados = computed(() =>
    this.filtrarPermisos(this.permisosAsignados()),
  );

  readonly disponiblesFiltrados = computed(() =>
    this.filtrarPermisos(this.permisosDisponibles()),
  );

  readonly operacionBloqueada = computed(
    () =>
      this.isLoading() ||
      this.isSaving() ||
      this.errorCarga() !== null ||
      this.detalle() === null,
  );

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    if (
      this.isLoading() ||
      this.isSaving() ||
      this.permisoParaQuitar()
    ) {
      return;
    }

    if (!this.puedeConsultar()) {
      this.errorCarga.set(
        'No tiene autorización para consultar los permisos.',
      );

      return;
    }

    this.isLoading.set(true);
    this.errorCarga.set(null);

    forkJoin({
      detalle: this.rolService.getPermisosDelRol(this.rol().id),
      catalogo: this.permisoService.getPermisos(),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ detalle, catalogo }) => {
          this.detalle.set(detalle);
          this.catalogo.set(catalogo);
        },
        error: (error: unknown) => {
          this.detalle.set(null);
          this.catalogo.set([]);

          this.errorCarga.set(
            this.obtenerMensajeError(
              error,
              'No se pudieron cargar los permisos. Intente nuevamente.',
            ),
          );
        },
      });
  }

  puedeAsignarPermiso(permiso: Permiso): boolean {
    return (
      this.puedeModificar() &&
      !this.operacionBloqueada() &&
      this.permisoParaQuitar() === null &&
      this.rolActivo() &&
      this.permisosDisponibles().some(
        (disponible) =>
          disponible.id === permiso.id && disponible.activo,
      )
    );
  }

  puedeQuitarPermiso(permiso: PermisoAsignado): boolean {
    return (
      this.puedeModificar() &&
      !this.operacionBloqueada() &&
      !this.rolProtegido() &&
      this.permisoParaQuitar() === null &&
      this.permisosAsignados().some(
        (asignado) => asignado.id === permiso.id,
      )
    );
  }

  asignarPermiso(permiso: Permiso): void {
    if (!this.puedeAsignarPermiso(permiso)) {
      return;
    }

    this.ejecutarOperacion(
      this.rolService.asignarPermiso(
        this.rol().id,
        permiso.id,
      ),
    );
  }

  solicitarQuitarPermiso(permiso: PermisoAsignado): void {
    if (!this.puedeQuitarPermiso(permiso)) {
      return;
    }

    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.permisoParaQuitar.set(permiso);
  }

  cancelarQuitarPermiso(): void {
    if (this.isSaving()) {
      return;
    }

    this.permisoParaQuitar.set(null);
  }

  confirmarQuitarPermiso(): void {
    const permiso = this.permisoParaQuitar();

    if (
      !permiso ||
      !this.puedeModificar() ||
      this.operacionBloqueada() ||
      this.rolProtegido() ||
      !this.permisosAsignados().some(
        (asignado) => asignado.id === permiso.id,
      )
    ) {
      return;
    }

    this.permisoParaQuitar.set(null);

    this.ejecutarOperacion(
      this.rolService.quitarPermiso(
        this.rol().id,
        permiso.id,
      ),
    );
  }

  cerrar(): void {
    if (this.isSaving()) {
      return;
    }

    this.cerrado.emit();
  }

  private ejecutarOperacion(
    solicitud: Observable<RolPermisoRespuesta>,
  ): void {
    this.isSaving.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    solicitud
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (respuesta) => {
          this.successMessage.set(respuesta.mensaje);

          this.isSaving.set(false);
          this.cargarDatos();
        },
        error: (error: unknown) => {
          this.errorMessage.set(
            this.obtenerMensajeError(
              error,
              'No se pudo completar la operación. Intente nuevamente.',
            ),
          );
        },
      });
  }

  private filtrarPermisos<T extends PermisoBase>(
    permisos: T[],
  ): T[] {
    const termino = this.busqueda().trim().toLowerCase();

    if (!termino) {
      return permisos;
    }

    return permisos.filter(
      (permiso) =>
        permiso.nombre.toLowerCase().includes(termino) ||
        permiso.codigo.toLowerCase().includes(termino) ||
        permiso.descripcion.toLowerCase().includes(termino),
    );
  }

  private obtenerMensajeError(
    error: unknown,
    mensajePredeterminado: string,
  ): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) {
        return 'Su sesión no es válida. Inicie sesión nuevamente.';
      }

      if (error.status === 403) {
        return 'No tiene autorización para realizar esta operación.';
      }

      if (error.status === 0) {
        return 'No se pudo conectar con el servidor.';
      }

      if ([400, 404, 409].includes(error.status)) {
        if (
          typeof error.error === 'string' &&
          error.error.trim()
        ) {
          return error.error;
        }

        if (
          typeof error.error?.mensaje === 'string' &&
          error.error.mensaje.trim()
        ) {
          return error.error.mensaje;
        }
      }
    }

    return mensajePredeterminado;
  }
}