import { Overlay } from '@angular/cdk/overlay';
import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Auditoria } from '../../../models/auditoria.model';
import { AuditoriaDetalleComponent } from './auditoria-detalle.component';

describe('AuditoriaDetalleComponent', () => {
  let fixture: ComponentFixture<AuditoriaDetalleComponent>;
  let component: AuditoriaDetalleComponent;

  const scrollStrategyMock = {
    enable: vi.fn(),
    disable: vi.fn(),
  };

  const overlayMock = {
    scrollStrategies: {
      block: vi.fn(),
    },
  };

  const auditoria: Auditoria = {
    id: 10385,
    usuarioId: 2,
    accion: 'INICIAR_SESION',
    entidad: 'SesionUsuario',
    entidadId: '793f3774-5b4d-4047-910b-f5c5de61ab82',
    descripcion: 'Inicio de sesión exitoso.',
    fechaUtc: '2026-12-15T22:26:11.7957159Z',
  };

  function actualizarAuditoria(
    cambios: Partial<Auditoria>,
  ): void {
    fixture.componentRef.setInput('auditoria', {
      ...auditoria,
      ...cambios,
    });

    fixture.detectChanges();
  }

  beforeEach(async () => {
    vi.resetAllMocks();

    overlayMock.scrollStrategies.block.mockReturnValue(
      scrollStrategyMock,
    );

    await TestBed.configureTestingModule({
      imports: [AuditoriaDetalleComponent],
      providers: [
        {
          provide: Overlay,
          useValue: overlayMock,
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(
      AuditoriaDetalleComponent,
    );

    component = fixture.componentInstance;

    fixture.componentRef.setInput('auditoria', auditoria);

    fixture.detectChanges();

    await fixture.whenStable();
  });

  it('debería crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debería recibir el registro de auditoría', () => {
    expect(component.auditoria()).toEqual(auditoria);
  });

  it('debería mostrar el título del modal', () => {
    expect(fixture.nativeElement.textContent).toContain(
      'Detalle de auditoría',
    );
  });

  it('debería mostrar el identificador de auditoría', () => {
    expect(fixture.nativeElement.textContent).toContain(
      '#10385',
    );
  });

  it('debería mostrar el usuario responsable', () => {
    expect(component.usuario()).toBe('Usuario #2');
  });

  it('debería admitir un usuario nulo', () => {
    actualizarAuditoria({
      usuarioId: null,
    });

    expect(component.usuario()).toBe('Sistema');
  });

  it('debería formatear la acción registrada', () => {
    expect(component.accionFormateada()).toBe(
      'Iniciar sesion',
    );
  });

  it('debería normalizar los espacios de la acción', () => {
    actualizarAuditoria({
      accion: '  QUITAR_PERMISO  ',
    });

    expect(component.accionFormateada()).toBe(
      'Quitar permiso',
    );
  });

  it('debería admitir una acción vacía', () => {
    actualizarAuditoria({
      accion: '',
    });

    expect(component.accionFormateada()).toBe(
      'Sin acción',
    );
  });

  it('debería mostrar el código original de la acción', () => {
    expect(fixture.nativeElement.textContent).toContain(
      'INICIAR_SESION',
    );
  });

  it('debería mostrar la entidad registrada', () => {
    expect(fixture.nativeElement.textContent).toContain(
      'SesionUsuario',
    );
  });

  it('debería admitir una entidad vacía', () => {
    actualizarAuditoria({
      entidad: '',
    });

    expect(fixture.nativeElement.textContent).toContain(
      'Sin entidad',
    );
  });

  it('debería mostrar el identificador completo de entidad', () => {
    expect(component.entidadId()).toBe(
      auditoria.entidadId,
    );

    expect(fixture.nativeElement.textContent).toContain(
      auditoria.entidadId,
    );
  });

  it('debería admitir un identificador nulo', () => {
    actualizarAuditoria({
      entidadId: null,
    });

    expect(component.entidadId()).toBe(
      'Sin identificador',
    );
  });

  it('debería admitir un identificador vacío', () => {
    actualizarAuditoria({
      entidadId: '',
    });

    expect(component.entidadId()).toBe(
      'Sin identificador',
    );
  });

  it('debería mostrar la descripción original', () => {
    expect(component.descripcion()).toBe(
      auditoria.descripcion,
    );
  });

  it('debería mostrar una descripción extensa', () => {
    const descripcion = 'Operación registrada. '.repeat(100);

    actualizarAuditoria({
      descripcion,
    });

    expect(component.descripcion()).toBe(descripcion);

    expect(fixture.nativeElement.textContent).toContain(
      descripcion.trim(),
    );
  });

  it('debería admitir una descripción nula', () => {
    actualizarAuditoria({
      descripcion: null,
    });

    expect(component.descripcion()).toBe(
      'Sin descripción',
    );
  });

  it('debería admitir una descripción vacía', () => {
    actualizarAuditoria({
      descripcion: '',
    });

    expect(component.descripcion()).toBe(
      'Sin descripción',
    );
  });

  it('debería formatear la fecha local', () => {
    const fechaEsperada = new Intl.DateTimeFormat('es-AR', {
      dateStyle: 'short',
      timeStyle: 'medium',
      hourCycle: 'h23',
    }).format(new Date(auditoria.fechaUtc));

    expect(component.fechaFormateada()).toBe(
      fechaEsperada,
    );
  });

  it('debería conservar la fecha UTC original', () => {
    expect(component.fechaUtc()).toBe(
      auditoria.fechaUtc,
    );
  });

  it('debería admitir una fecha inválida', () => {
    actualizarAuditoria({
      fechaUtc: 'fecha-invalida',
    });

    expect(component.fechaFormateada()).toBe(
      'Fecha no disponible',
    );
  });

  it('debería admitir una fecha vacía', () => {
    actualizarAuditoria({
      fechaUtc: '',
    });

    expect(component.fechaUtc()).toBe(
      'Fecha no disponible',
    );
  });

  it('debería indicar que el modal es de solo lectura', () => {
    expect(fixture.nativeElement.textContent).toContain(
      'Solo lectura',
    );
  });

  it('debería bloquear el desplazamiento al abrirse', () => {
    expect(
      overlayMock.scrollStrategies.block,
    ).toHaveBeenCalledOnce();

    expect(
      scrollStrategyMock.enable,
    ).toHaveBeenCalledOnce();
  });

  it('debería restaurar el desplazamiento al destruirse', () => {
    fixture.destroy();

    expect(
      scrollStrategyMock.disable,
    ).toHaveBeenCalledOnce();
  });

  it('debería emitir el evento de cierre', () => {
    const cerrar = vi.fn();

    component.cerrar.subscribe(cerrar);

    component.cerrarModal();

    expect(cerrar).toHaveBeenCalledOnce();
  });

  it('debería cerrar al presionar el botón Cerrar', () => {
    const cerrar = vi.fn();

    component.cerrar.subscribe(cerrar);

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        '.modal-footer button',
      );

    boton.click();

    expect(cerrar).toHaveBeenCalledOnce();
  });

  it('debería cerrar al presionar Escape', () => {
    const cerrar = vi.fn();

    component.cerrar.subscribe(cerrar);

    const evento = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });

    document.dispatchEvent(evento);

    expect(cerrar).toHaveBeenCalledOnce();
    expect(evento.defaultPrevented).toBe(true);
  });

  it('no debería cerrar al presionar otra tecla', () => {
    const cerrar = vi.fn();

    component.cerrar.subscribe(cerrar);

    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
      }),
    );

    expect(cerrar).not.toHaveBeenCalled();
  });

  it('no debería cerrar al presionar el fondo', () => {
    const cerrar = vi.fn();

    component.cerrar.subscribe(cerrar);

    const fondo: HTMLElement =
      fixture.nativeElement.querySelector(
        '.modal-backdrop',
      );

    fondo.click();

    expect(cerrar).not.toHaveBeenCalled();
  });

  it('debería tener atributos de accesibilidad', () => {
    const modal = fixture.nativeElement.querySelector(
      '[role="dialog"]',
    );

    expect(modal).not.toBeNull();
    expect(modal.getAttribute('aria-modal')).toBe('true');

    expect(modal.getAttribute('aria-labelledby')).toBe(
      'auditoriaDetalleTitulo',
    );

    expect(modal.getAttribute('aria-describedby')).toBe(
      'auditoriaDetalleDescripcion',
    );
  });

  it('no debería contener campos editables', () => {
    const campos = fixture.nativeElement.querySelectorAll(
      'input, textarea, select, [contenteditable="true"]',
    );

    expect(campos.length).toBe(0);
  });

  it('debería tener únicamente el botón Cerrar', () => {
    const botones = fixture.nativeElement.querySelectorAll(
      'button',
    );

    expect(botones.length).toBe(1);
    expect(botones[0].textContent.trim()).toBe('Cerrar');
  });
});