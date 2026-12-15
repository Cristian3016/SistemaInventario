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
import { finalize } from 'rxjs';
import { Usuario } from '../../../models/usuario.model';
import { UsuarioService } from '../../../core/services/usuario.service';

@Component({
  selector: 'app-usuario-detalle',
  standalone: true,
  imports: [A11yModule],
  templateUrl: './usuario-detalle.component.html',
  styleUrl: './usuario-detalle.component.scss',
  host: {
    '(document:keydown.escape)': 'cerrar()',
  },
})
export class UsuarioDetalleComponent implements OnInit {
  private readonly usuarioService = inject(UsuarioService);
  private readonly destroyRef = inject(DestroyRef);

  readonly usuarioId = input.required<number>();
  readonly cerrado = output<void>();

  readonly usuario = signal<Usuario | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly iniciales = computed(() => {
    const usuario = this.usuario();

    if (!usuario) {
      return '';
    }

    return (
      usuario.nombre.charAt(0) +
      usuario.apellido.charAt(0)
    ).toUpperCase();
  });

  readonly nombreCompleto = computed(() => {
    const usuario = this.usuario();

    return usuario
      ? `${usuario.nombre} ${usuario.apellido}`
      : '';
  });

  private readonly formatoFecha = new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'short',
    timeStyle: 'short',
    hourCycle: 'h23',
    timeZone: 'America/Argentina/Cordoba',
  });

  ngOnInit(): void {
    this.cargarUsuario();
  }

  cargarUsuario(): void {
    if (this.isLoading()) {
      return;
    }

    this.errorMessage.set(null);
    this.usuario.set(null);

    const id = this.usuarioId();

    if (!Number.isInteger(id) || id <= 0) {
      this.errorMessage.set('El ID del usuario no es válido.');
      return;
    }

    this.isLoading.set(true);

    this.usuarioService
      .getUsuarioPorId(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (usuario) => {
          this.usuario.set(usuario);
        },
        error: (error: unknown) => {
          this.errorMessage.set(this.obtenerMensajeError(error));
        },
      });
  }

  formatearFecha(fecha: string | null): string {
    if (!fecha) {
      return 'Sin registro';
    }

    const fechaNormalizada = /(?:Z|[+-]\d{2}:\d{2})$/i.test(fecha)
      ? fecha
      : `${fecha}Z`;

    const valor = new Date(fechaNormalizada);

    if (Number.isNaN(valor.getTime())) {
      return 'Sin registro';
    }

    return this.formatoFecha.format(valor);
  }

  cerrar(): void {
    this.cerrado.emit();
  }

  private obtenerMensajeError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 404) {
        return 'Usuario no encontrado.';
      }

      if (error.status === 403) {
        return 'No tiene autorización para consultar este usuario.';
      }

      if (error.status === 401) {
        return 'Su sesión no es válida. Inicie sesión nuevamente.';
      }

      if (error.status === 0) {
        return 'No se pudo conectar con el servidor.';
      }
    }

    return 'No se pudo cargar el usuario. Intente nuevamente.';
  }
}