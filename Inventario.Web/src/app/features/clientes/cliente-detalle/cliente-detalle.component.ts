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
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { ClienteService } from '../../../core/services/cliente.service';
import { Cliente } from '../../../models/cliente.model';

@Component({
  selector: 'app-cliente-detalle',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cliente-detalle.component.html',
  styleUrl: './cliente-detalle.component.scss',
})
export class ClienteDetalleComponent implements OnInit {
  private readonly clienteService = inject(ClienteService);
  private readonly destroyRef = inject(DestroyRef);

  readonly clienteId = input.required<number>();
  readonly cerrar = output<void>();

  readonly cliente = signal<Cliente | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');

  readonly iniciales = computed(() => {
    const nombre = this.cliente()?.nombreRazonSocial.trim();

    if (!nombre) {
      return '';
    }

    return nombre
      .split(/\s+/)
      .slice(0, 2)
      .map((palabra) => palabra.charAt(0).toUpperCase())
      .join('');
  });

    readonly fechaCreacionFormateada = computed(() => {
    const fecha = this.cliente()?.fechaCreacion;

    if (!fecha) {
      return 'Sin información';
    }

    const fechaRegistro = new Date(fecha);

    if (Number.isNaN(fechaRegistro.getTime())) {
      return 'Sin información';
    }

    return new Intl.DateTimeFormat('es-AR', {
      dateStyle: 'short',
      timeStyle: 'short',
      hourCycle: 'h23',
      timeZone: 'America/Argentina/Cordoba',
    }).format(fechaRegistro);
  });

  ngOnInit(): void {
    this.cargarCliente();
  }

  cargarCliente(): void {
    if (this.isLoading()) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.cliente.set(null);

    this.clienteService
      .getClientePorId(this.clienteId())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (cliente) => {
          this.cliente.set(cliente);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(this.obtenerMensajeError(error));
        },
      });
  }

  cerrarDetalle(): void {
    this.cerrar.emit();
  }

  private obtenerMensajeError(error: HttpErrorResponse): string {
    switch (error.status) {
      case 0:
        return 'No se pudo establecer conexión con el servidor.';

      case 401:
        return 'Tu sesión ha expirado.';

      case 403:
        return 'No tenés permisos para consultar clientes.';

      case 404:
        return 'El cliente solicitado no existe.';

      case 429:
        return 'Demasiadas solicitudes. Intentá nuevamente más tarde.';

      case 500:
        return 'Ocurrió un error interno en el servidor.';

      default:
        return 'No se pudo obtener la información del cliente.';
    }
  }
}