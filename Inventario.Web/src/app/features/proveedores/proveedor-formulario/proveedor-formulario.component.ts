import {
  Component,
  DestroyRef,
  HostListener,
  computed,
  effect,
  inject,
  input,
  output,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators
} from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { ProveedorService } from '../../../core/services/proveedor.service';
import {
  Proveedor,
  CrearProveedorRequest
} from '../../../models/proveedor.model';

@Component({
  selector: 'app-proveedor-formulario',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './proveedor-formulario.component.html',
  styleUrl: './proveedor-formulario.component.scss'
})
export class ProveedorFormularioComponent {
  private readonly fb = inject(FormBuilder);
  private readonly proveedorService = inject(ProveedorService);
  private readonly destroyRef = inject(DestroyRef);

  readonly proveedorEditar = input<Proveedor | null>(null);

  readonly proveedorCreado = output<Proveedor>();
  readonly proveedorActualizado = output<void>();
  readonly cerrarFormulario = output<void>();

  readonly guardando = signal(false);
  readonly error = signal<string | null>(null);

  readonly modoEdicion = computed(() =>
    this.proveedorEditar() !== null
  );

  readonly formulario = this.fb.nonNullable.group({
    razonSocial: [
      '',
      [
        Validators.required,
        Validators.maxLength(200)
      ]
    ],
    nombreFantasia: [
      '',
      [Validators.maxLength(200)]
    ],
    cuit: [
      '',
      [this.validarCuit]
    ],
    email: [
      '',
      [
        Validators.email,
        Validators.maxLength(254),
        this.validarDominioEmail
      ]
    ],
    telefono: [
      '',
      [Validators.maxLength(30)]
    ],
    direccion: [
      '',
      [Validators.maxLength(250)]
    ],
    contacto: [
      '',
      [Validators.maxLength(150)]
    ]
  });

  constructor() {
    effect(() => {
      const proveedor = this.proveedorEditar();

      this.formulario.reset({
        razonSocial: proveedor?.razonSocial ?? '',
        nombreFantasia: proveedor?.nombreFantasia ?? '',
        cuit: proveedor?.cuit ?? '',
        email: proveedor?.email ?? '',
        telefono: proveedor?.telefono ?? '',
        direccion: proveedor?.direccion ?? '',
        contacto: proveedor?.contacto ?? ''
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

    const datos: CrearProveedorRequest = {
      razonSocial: valores.razonSocial.trim(),
      nombreFantasia: valores.nombreFantasia.trim(),
      cuit: valores.cuit.trim() || null,
      email: valores.email.trim() || null,
      telefono: valores.telefono.trim() || null,
      direccion: valores.direccion.trim() || null,
      contacto: valores.contacto.trim() || null
    };

    if (!datos.razonSocial) {
      this.error.set('La razón social es obligatoria.');
      return;
    }

    const proveedor = this.proveedorEditar();

    if (proveedor && !proveedor.activo) {
      this.error.set(
        'No se puede modificar un proveedor inactivo.'
      );
      return;
    }

    this.guardando.set(true);
    this.formulario.disable();

    if (proveedor) {
      this.proveedorService
        .actualizarProveedor(proveedor.id, datos)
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
            this.proveedorActualizado.emit();
          },
          error: (error: HttpErrorResponse) => {
            this.error.set(this.obtenerMensajeError(error));
          }
        });

      return;
    }

    this.proveedorService
      .crearProveedor(datos)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.guardando.set(false);
          this.formulario.enable();
        })
      )
      .subscribe({
        next: proveedorCreado => {
          this.formulario.markAsPristine();
          this.proveedorCreado.emit(proveedorCreado);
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

  obtenerErrorCampo(
    campo: keyof typeof this.formulario.controls
  ): string | null {
    const control = this.formulario.controls[campo];

    if (!control.touched || !control.errors) {
      return null;
    }

    if (control.hasError('required')) {
      return 'Este campo es obligatorio.';
    }

    if (control.hasError('maxlength')) {
      const longitud = control.getError('maxlength').requiredLength;

      return `No puede superar los ${longitud} caracteres.`;
    }

    if (control.hasError('email') ||
        control.hasError('dominioEmail')) {
      return 'Ingresá un correo electrónico válido.';
    }

    if (control.hasError('formatoCuit')) {
      return 'El CUIT debe contener 11 dígitos sin guiones.';
    }

    if (control.hasError('cuitInvalido')) {
      return 'El CUIT ingresado tiene un dígito verificador inválido.';
    }

    return 'El valor ingresado no es válido.';
  }

  private validarCuit(
    control: AbstractControl
  ): ValidationErrors | null {
    const cuit = String(control.value ?? '').trim();

    if (!cuit) {
      return null;
    }

    if (!/^[0-9]{11}$/.test(cuit)) {
      return { formatoCuit: true };
    }

    const factores = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];

    const suma = factores.reduce(
      (total, factor, indice) =>
        total + Number(cuit[indice]) * factor,
      0
    );

    const digitoVerificador = (11 - (suma % 11)) % 11;

    if (
      digitoVerificador === 10 ||
      digitoVerificador !== Number(cuit[10])
    ) {
      return { cuitInvalido: true };
    }

    return null;
  }

  private validarDominioEmail(
    control: AbstractControl
  ): ValidationErrors | null {
    const email = String(control.value ?? '').trim();

    if (!email) {
      return null;
    }

    const dominio = email.split('@')[1];

    return dominio && dominio.includes('.')
      ? null
      : { dominioEmail: true };
  }

  private obtenerMensajeError(
    error: HttpErrorResponse
  ): string {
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
          : 'Existe un conflicto con los datos ingresados.';

      default:
        return 'Ocurrió un error inesperado. Intente nuevamente.';
    }
  }
}