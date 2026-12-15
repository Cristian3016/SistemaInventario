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
import { finalize } from 'rxjs';
import {
  Usuario,
  UsuarioPermisosResponse,
} from '../../../models/usuario.model';
import { UsuarioService } from '../../../core/services/usuario.service';

@Component({
  selector: 'app-usuario-permisos',
  standalone: true,
  imports: [A11yModule, FormsModule],
  templateUrl: './usuario-permisos.component.html',
  styleUrl: './usuario-permisos.component.scss',
  host: {
    '(document:keydown.escape)': 'cerrar()',
  },
})
export class UsuarioPermisosComponent implements OnInit {
  private readonly usuarioService = inject(UsuarioService);
  private readonly destroyRef = inject(DestroyRef);

  readonly usuario = input.required<Usuario>();
  readonly cerrado = output<void>();

  readonly respuesta = signal<UsuarioPermisosResponse | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly busqueda = signal('');

  readonly usuarioActivo = computed(() =>
    this.respuesta()?.activo ?? this.usuario().activo,
  );

  readonly permisos = computed(() =>
    this.respuesta()?.permisos ?? [],
  );

  readonly cantidadPermisos = computed(() =>
    this.permisos().length,
  );

  readonly permisosFiltrados = computed(() => {
    const termino = this.normalizarTexto(this.busqueda());

    if (!termino) {
      return this.permisos();
    }

    return this.permisos().filter((permiso) =>
      this.normalizarTexto(permiso.nombre).includes(termino) ||
      this.normalizarTexto(permiso.codigo).includes(termino) ||
      this.normalizarTexto(permiso.descripcion).includes(termino),
    );
  });

  ngOnInit(): void {
    this.cargarPermisos();
  }

  cargarPermisos(): void {
    if (this.isLoading()) {
      return;
    }

    this.errorMessage.set(null);
    this.respuesta.set(null);
    this.isLoading.set(true);

    this.usuarioService
      .getPermisosDelUsuario(this.usuario().id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (respuesta) => {
          this.respuesta.set(respuesta);
        },
        error: (error: unknown) => {
          this.errorMessage.set(this.obtenerMensajeError(error));
        },
      });
  }

  limpiarBusqueda(): void {
    this.busqueda.set('');
  }

  cerrar(): void {
    this.cerrado.emit();
  }

  private normalizarTexto(texto: string): string {
    return texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
  }

  private obtenerMensajeError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) {
        return 'Su sesión no es válida. Inicie sesión nuevamente.';
      }

      if (error.status === 403) {
        return 'No tiene autorización para consultar estos permisos.';
      }

      if (error.status === 404) {
        return 'Usuario no encontrado.';
      }

      if (error.status === 0) {
        return 'No se pudo conectar con el servidor.';
      }
    }

    return 'No se pudieron cargar los permisos del usuario. Intente nuevamente.';
  }
}