import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { ClienteService } from '../../../core/services/cliente.service';
import {
  Cliente,
  ClienteRespuesta,
  CrearClienteDto,
  TipoDocumentoCliente,
} from '../../../models/cliente.model';

@Component({
  selector: 'app-cliente-formulario',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './cliente-formulario.component.html',
  styleUrl: './cliente-formulario.component.scss',
})
export class ClienteFormularioComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly clienteService = inject(ClienteService);
  private readonly destroyRef = inject(DestroyRef);

  readonly cliente = input<Cliente | null>(null);

  readonly clienteGuardado = output<ClienteRespuesta>();
  readonly cancelar = output<void>();

  readonly isSaving = signal(false);
  readonly errorMessage = signal('');
  readonly submitted = signal(false);

  readonly modoEdicion = computed(() => this.cliente() !== null);

  readonly titulo = computed(() =>
    this.modoEdicion() ? 'Editar cliente' : 'Nuevo cliente',
  );

  readonly descripcion = computed(() =>
    this.modoEdicion()
      ? 'Modificá los datos del cliente seleccionado.'
      : 'Completá los datos para registrar un cliente.',
  );

  readonly textoBoton = computed(() =>
    this.modoEdicion() ? 'Guardar cambios' : 'Registrar cliente',
  );

  readonly textoProcesando = computed(() =>
    this.modoEdicion() ? 'Guardando...' : 'Registrando...',
  );

  readonly tiposDocumento: TipoDocumentoCliente[] = [
    'DNI',
    'CUIT',
  ];

  readonly formulario = this.fb.nonNullable.group(
    {
      nombreRazonSocial: [
        '',
        [
          Validators.required,
          Validators.maxLength(200),
          ClienteFormularioComponent.validarNombre,
        ],
      ],
      tipoDocumento: [''],
      numeroDocumento: [''],
      email: [
        '',
        [
          Validators.email,
          Validators.maxLength(254),
          ClienteFormularioComponent.validarEmail,
        ],
      ],
      telefono: ['', Validators.maxLength(30)],
      direccion: ['', Validators.maxLength(250)],
    },
    {
      validators: ClienteFormularioComponent.validarDocumento,
    },
  );

  get campos() {
    return this.formulario.controls;
  }

  ngOnInit(): void {
    const cliente = this.cliente();

    if (cliente) {
      this.formulario.patchValue({
        nombreRazonSocial: cliente.nombreRazonSocial,
        tipoDocumento: cliente.tipoDocumento ?? '',
        numeroDocumento: cliente.numeroDocumento ?? '',
        email: cliente.email ?? '',
        telefono: cliente.telefono ?? '',
        direccion: cliente.direccion ?? '',
      });
    }
  }

  guardarCliente(): void {
    if (this.isSaving()) {
      return;
    }

    this.submitted.set(true);
    this.errorMessage.set('');

    const cliente = this.cliente();

    if (cliente && !cliente.activo) {
      this.errorMessage.set(
        'No se puede modificar un cliente inactivo. Primero debes activarlo.',
      );
      return;
    }

    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const valores = this.formulario.getRawValue();

    const datos: CrearClienteDto = {
      nombreRazonSocial: valores.nombreRazonSocial.trim(),
      tipoDocumento: valores.tipoDocumento.trim()
        ? (valores.tipoDocumento.trim() as TipoDocumentoCliente)
        : null,
      numeroDocumento: valores.numeroDocumento.trim() || null,
      email: valores.email.trim() || null,
      telefono: valores.telefono.trim() || null,
      direccion: valores.direccion.trim() || null,
    };

    this.isSaving.set(true);

    const solicitud = cliente
      ? this.clienteService.actualizarCliente(cliente.id, datos)
      : this.clienteService.crearCliente(datos);

    solicitud
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (respuesta) => {
          this.clienteGuardado.emit(respuesta);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(this.obtenerMensajeError(error));
        },
      });
  }

  cancelarFormulario(): void {
    if (this.isSaving()) {
      return;
    }

    this.cancelar.emit();
  }

  cerrarMensajeError(): void {
    this.errorMessage.set('');
  }

  campoInvalido(
    campo: keyof typeof this.formulario.controls,
  ): boolean {
    const control = this.formulario.controls[campo];

    return (
      control.invalid &&
      (control.touched || this.submitted())
    );
  }

  mostrarErrorDocumento(): boolean {
    return (
      (
        this.formulario.hasError('documentoIncompleto') ||
        this.formulario.hasError('tipoDocumentoInvalido') ||
        this.formulario.hasError('documentoNoNumerico') ||
        this.formulario.hasError('dniInvalido') ||
        this.formulario.hasError('cuitInvalido') ||
        this.formulario.hasError('cuitVerificadorInvalido')
      ) &&
      (
        this.campos.tipoDocumento.touched ||
        this.campos.numeroDocumento.touched ||
        this.submitted()
      )
    );
  }

  obtenerErrorDocumento(): string {
    if (this.formulario.hasError('documentoIncompleto')) {
      return 'Debés proporcionar el tipo y el número de documento juntos.';
    }

    if (this.formulario.hasError('tipoDocumentoInvalido')) {
      return 'El tipo de documento debe ser DNI o CUIT.';
    }

    if (this.formulario.hasError('documentoNoNumerico')) {
      return 'El documento debe contener solamente números.';
    }

    if (this.formulario.hasError('dniInvalido')) {
      return 'El DNI debe contener 7 u 8 dígitos.';
    }

    if (this.formulario.hasError('cuitInvalido')) {
      return 'El CUIT debe contener exactamente 11 dígitos.';
    }

    if (this.formulario.hasError('cuitVerificadorInvalido')) {
      return 'El CUIT tiene un dígito verificador inválido.';
    }

    return '';
  }

  private static validarNombre(
    control: AbstractControl,
  ): ValidationErrors | null {
    const valor = String(control.value ?? '').trim();

    return valor ? null : { nombreVacio: true };
  }

  private static validarEmail(
    control: AbstractControl,
  ): ValidationErrors | null {
    const email = String(control.value ?? '').trim();

    if (!email) {
      return null;
    }

    const formato = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    return formato.test(email)
      ? null
      : { emailInvalido: true };
  }

  private static validarDocumento(
    control: AbstractControl,
  ): ValidationErrors | null {
    const tipo = String(
      control.get('tipoDocumento')?.value ?? '',
    ).trim();

    const numero = String(
      control.get('numeroDocumento')?.value ?? '',
    ).trim();

    if (!tipo && !numero) {
      return null;
    }

    if (!tipo || !numero) {
      return { documentoIncompleto: true };
    }

    if (tipo !== 'DNI' && tipo !== 'CUIT') {
      return { tipoDocumentoInvalido: true };
    }

    if (!/^[0-9]+$/.test(numero)) {
      return { documentoNoNumerico: true };
    }

    if (tipo === 'DNI') {
      return numero.length >= 7 && numero.length <= 8
        ? null
        : { dniInvalido: true };
    }

    if (numero.length !== 11) {
      return { cuitInvalido: true };
    }

    if (!ClienteFormularioComponent.esCuitValido(numero)) {
      return { cuitVerificadorInvalido: true };
    }

    return null;
  }

  private static esCuitValido(cuit: string): boolean {
    if (!/^[0-9]{11}$/.test(cuit)) {
      return false;
    }

    const factores = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];

    const suma = factores.reduce(
      (total, factor, indice) =>
        total + Number(cuit[indice]) * factor,
      0,
    );

    const digitoVerificador = (11 - (suma % 11)) % 11;

    if (digitoVerificador === 10) {
      return false;
    }

    return digitoVerificador === Number(cuit[10]);
  }

  private obtenerMensajeError(
    error: HttpErrorResponse,
  ): string {
    switch (error.status) {
      case 0:
        return 'No se pudo establecer conexión con el servidor.';

      case 400:
        return typeof error.error === 'string' && error.error.trim()
          ? error.error
          : 'Los datos ingresados no son válidos.';

      case 401:
        return 'Tu sesión ha expirado.';

      case 403:
        return this.modoEdicion()
          ? 'No tenés permisos para modificar clientes.'
          : 'No tenés permisos para registrar clientes.';

      case 404:
        return 'Cliente no encontrado.';

      case 409:
        return typeof error.error === 'string' && error.error.trim()
          ? error.error
          : this.modoEdicion()
            ? 'No se pudo actualizar el cliente debido a un conflicto.'
            : 'No se pudo registrar el cliente debido a un conflicto.';

      case 429:
        return 'Demasiadas solicitudes. Intentá nuevamente más tarde.';

      case 500:
        return 'Ocurrió un error interno en el servidor.';

      default:
        return this.modoEdicion()
          ? 'No se pudo actualizar el cliente.'
          : 'No se pudo registrar el cliente.';
    }
  }
}