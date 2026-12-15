import { A11yModule } from '@angular/cdk/a11y';
import { Overlay, ScrollStrategy } from '@angular/cdk/overlay';
import {
  Component,
  computed,
  HostListener,
  inject,
  input,
  OnDestroy,
  OnInit,
  output,
} from '@angular/core';

import { Auditoria } from '../../../models/auditoria.model';

@Component({
  selector: 'app-auditoria-detalle',
  standalone: true,
  imports: [A11yModule],
  templateUrl: './auditoria-detalle.component.html',
  styleUrl: './auditoria-detalle.component.scss',
})
export class AuditoriaDetalleComponent implements OnInit, OnDestroy {
  private readonly overlay = inject(Overlay);

  private scrollStrategy: ScrollStrategy | null = null;

  readonly auditoria = input.required<Auditoria>();
  readonly cerrar = output<void>();

  readonly usuario = computed(() => {
    const usuarioId = this.auditoria().usuarioId;

    return usuarioId === null
      ? 'Sistema'
      : `Usuario #${usuarioId}`;
  });

  readonly accionFormateada = computed(() => {
    const texto = this.auditoria()
      .accion
      .trim()
      .replace(/_/g, ' ')
      .toLocaleLowerCase('es-AR');

    return texto
      ? texto.charAt(0).toLocaleUpperCase('es-AR') + texto.slice(1)
      : 'Sin acción';
  });

  readonly fechaFormateada = computed(() => {
    const fecha = new Date(this.auditoria().fechaUtc);

    if (Number.isNaN(fecha.getTime())) {
      return 'Fecha no disponible';
    }

    return new Intl.DateTimeFormat('es-AR', {
      dateStyle: 'short',
      timeStyle: 'medium',
      hourCycle: 'h23',
    }).format(fecha);
  });

  readonly fechaUtc = computed(
    () => this.auditoria().fechaUtc || 'Fecha no disponible',
  );

  readonly entidadId = computed(
    () => this.auditoria().entidadId || 'Sin identificador',
  );

  readonly descripcion = computed(
    () => this.auditoria().descripcion || 'Sin descripción',
  );

  ngOnInit(): void {
    this.scrollStrategy = this.overlay.scrollStrategies.block();
    this.scrollStrategy.enable();
  }

  ngOnDestroy(): void {
    this.scrollStrategy?.disable();
    this.scrollStrategy = null;
  }

  cerrarModal(): void {
    this.cerrar.emit();
  }

@HostListener('document:keydown.escape', ['$event'])
manejarEscape(event: Event): void {
  event.preventDefault();
  event.stopPropagation();

  this.cerrarModal();
}
}