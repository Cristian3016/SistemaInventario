import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  output,
  HostListener,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { UnidadMedidaService } from '../../../core/services/unidad-medida.service';
import {
  UnidadMedida,
  CrearUnidadMedidaRequest
} from '../../../models/unidad-medida.model';

@Component({
  selector: 'app-unidad-medida-formulario',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './unidad-medida-formulario.component.html',
  styleUrl: './unidad-medida-formulario.component.scss'
})
export class UnidadMedidaFormularioComponent {
  private readonly fb = inject(FormBuilder);
  private readonly unidadMedidaService = inject(UnidadMedidaService);
  private readonly destroyRef = inject(DestroyRef);

  readonly unidadEditar = input<UnidadMedida | null>(null);

  readonly unidadCreada = output<UnidadMedida>();
  readonly unidadActualizada = output<void>();
  readonly cerrarFormulario = output<void>();

  readonly guardando = signal(false);
  readonly error = signal<string | null>(null);

  readonly modoEdicion = computed(() =>
    this.unidadEditar() !== null
  );

  readonly formulario = this.fb.nonNullable.group({
    nombre: ['', [Validators.required]],
    abreviatura: ['', [Validators.required]],
    permiteFracciones: [false]
  });

  constructor() {
    effect(() => {
      const unidad = this.unidadEditar();

      this.formulario.reset({
        nombre: unidad?.nombre ?? '',
        abreviatura: unidad?.abreviatura ?? '',
        permiteFracciones: unidad?.permiteFracciones ?? false
      });

      this.error.set(null);
    });
  }

  guardar(): void {
    if (this.guardando()) {
      return;
    }

    this.formulario.markAllAsTouched();
    this.error.set(null);

    if (this.formulario.invalid) {
      return;
    }

    const valores = this.formulario.getRawValue();

    const datos: CrearUnidadMedidaRequest = {
      nombre: valores.nombre.trim(),
      abreviatura: valores.abreviatura.trim(),
      permiteFracciones: valores.permiteFracciones
    };

    if (!datos.nombre || !datos.abreviatura) {
      this.error.set(
        'El nombre y la abreviatura son obligatorios.'
      );
      return;
    }

    const unidad = this.unidadEditar();

    this.guardando.set(true);
    this.formulario.disable();

    if (unidad) {
      this.unidadMedidaService
        .actualizarUnidadMedida(unidad.id, datos)
        .pipe(
          takeUntilDestroyed(this.destroyRef),
          finalize(() => {
            this.guardando.set(false);
            this.formulario.enable();
          })
        )
        .subscribe({
          next: () => {
            this.formulario.markAsPristine();
            this.unidadActualizada.emit();
          },
          error: (error: HttpErrorResponse) => {
            this.error.set(this.obtenerMensajeError(error));
          }
        });

      return;
    }

    this.unidadMedidaService
      .crearUnidadMedida(datos)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.guardando.set(false);
          this.formulario.enable();
        })
      )
      .subscribe({
        next: unidadCreada => {
          this.formulario.markAsPristine();
          this.unidadCreada.emit(unidadCreada);
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(this.obtenerMensajeError(error));
        }
      });
  }
  @HostListener('document:keydown.escape', ['$event'])
manejarEscape(event: Event): void {
  event.preventDefault();
  event.stopPropagation();

  this.cancelar();
}

  cancelar(): void {
    if (this.guardando()) {
      return;
    }

    if (this.formulario.dirty) {
      const confirmado = window.confirm(
        'Hay cambios sin guardar. ¿Desea salir del formulario?'
      );

      if (!confirmado) {
        return;
      }
    }

    this.cerrarFormulario.emit();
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
        return 'La unidad de medida no fue encontrada.';

      case 409:
        return typeof error.error === 'string'
          ? error.error
          : 'Existe un conflicto con los datos ingresados.';

      default:
        return 'Ocurrió un error inesperado. Intente nuevamente.';
    }
  }
}