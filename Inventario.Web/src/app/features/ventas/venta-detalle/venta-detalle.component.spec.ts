import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { VentaDetalleComponent } from './venta-detalle.component';
import { VentaService } from '../../../core/services/venta.service';
import { AuthService } from '../../../core/services/auth.service';
import { PagoVentaService } from '../../../core/services/pago-venta.service';
import { MetodoPagoService } from '../../../core/services/metodo-pago.service';
import { VentaCobrosComponent } from '../venta-cobros/venta-cobros.component';
import { PagosVentaResponse } from '../../../models/pago-venta.model';
import { By } from '@angular/platform-browser';

import {
  VentaDetalle,
  EstadoVenta,
  ProductoVenta,
  AgregarDetalleVentaResponse,
} from '../../../models/venta.model';

describe('VentaDetalleComponent', () => {
  let component: VentaDetalleComponent;
  let fixture: ComponentFixture<VentaDetalleComponent>;

  const permisos = signal<string[]>([
    'VENTAS_VER',
    'VENTAS_GESTIONAR',
    'COBROS_REGISTRAR',
  ]);

  const ventaMock: VentaDetalle = {
    id: 1,
    clienteId: 2,
    cliente: 'Carlos Rodríguez',
    fechaVenta: '2026-12-09T15:00:00Z',
    numeroComprobante: 'V-TEST-001',
    estado: 'Borrador',
    total: 32126.25,
    detalles: [
      {
        id: 1,
        productoId: 12,
        producto: 'Martillo de acero',
        cantidad: 2,
        precioUnitario: 15000,
        subtotal: 30000,
      },
      {
        id: 2,
        productoId: 7,
        producto: 'Cable unipolar 2,5 mm',
        cantidad: 2.5,
        precioUnitario: 850.50,
        subtotal: 2126.25,
      },
    ],
  };

  const productosMock: ProductoVenta[] = [
    { id: 22, nombre: 'Alicate de corte', codigoSku: 'HER-ALI-001', precio: 14200, stock: 18, unidadMedida: 'Unidad', permiteFracciones: false },
    { id: 40, nombre: 'Cable unipolar 4 mm', codigoSku: 'ELE-CAB-002', precio: 850.5, stock: 12.625, unidadMedida: 'Metro', permiteFracciones: true },
    { id: 12, nombre: 'Martillo de acero', codigoSku: 'HER-MAR-001', precio: 15000, stock: 30, unidadMedida: 'Unidad', permiteFracciones: false },
    { id: 16, nombre: 'Cinta aisladora', codigoSku: 'ELE-CIN-001', precio: 2500, stock: 0, unidadMedida: 'Unidad', permiteFracciones: false },
  ];

  const respuestaAgregarMock: AgregarDetalleVentaResponse = {
    mensaje: 'Producto agregado correctamente.',
    id: 3,
    ventaId: 1,
    productoId: 22,
    nombre: 'Alicate de corte',
    cantidad: 1,
    precioUnitario: 14200,
    subtotal: 14200,
    totalVenta: 46326.25,
  };

  const ventaServiceMock = {
  getVentaPorId: vi.fn(),
  getProductosVenta: vi.fn(),
  agregarDetalle: vi.fn(),
  actualizarDetalle: vi.fn(),
  eliminarDetalle: vi.fn(),
  confirmarVenta: vi.fn(),
  anularVenta: vi.fn(),
};
const resumenCobrosMock: PagosVentaResponse = {
  ventaId: 1,
  estadoVenta: 'Confirmada',
  totalVenta: 32126.25,
  totalPagado: 0,
  saldoPendiente: 32126.25,
  estadoPago: 'Pendiente',
  cantidadPagos: 0,
  pagos: [],
};

const pagoVentaServiceMock = {
  getPagosVenta: vi.fn(),
  registrarPago: vi.fn(),
};

const metodoPagoServiceMock = {
  getMetodosPago: vi.fn(),
};
describe('Eliminación de productos', () => {
  const respuestaEliminacion = {
    mensaje: 'Producto eliminado correctamente.',
    ventaId: 1,
    detalleId: 1,
    totalVenta: 2126.25,
  };

  beforeEach(() => {
  ventaServiceMock.eliminarDetalle.mockReturnValue(
    of(respuestaEliminacion),
  );

  fixture.detectChanges();
});
describe('Confirmación de ventas', () => {
  const respuestaConfirmacion = {
    mensaje: 'Venta confirmada correctamente.',
    ventaId: 1,
    estado: 'Confirmada' as const,
    movimientosRegistrados: 2,
  };

  beforeEach(() => {
    ventaServiceMock.confirmarVenta.mockReturnValue(
      of(respuestaConfirmacion),
    );

    fixture.detectChanges();
  });

  it('debe iniciar sin una confirmación pendiente', () => {
    expect(component.mostrarConfirmacionVenta()).toBe(false);
    expect(component.puedeConfirmarVenta()).toBe(false);
  });

  it('debe permitir solicitar la confirmación de una venta borrador', () => {
    expect(component.puedeSolicitarConfirmacionVenta()).toBe(true);
  });

  it('debe abrir el panel de confirmación', () => {
    component.solicitarConfirmacionVenta();

    expect(component.mostrarConfirmacionVenta()).toBe(true);
    expect(component.puedeConfirmarVenta()).toBe(true);
  });

  it('no debe confirmar inmediatamente al solicitar confirmación', () => {
    component.solicitarConfirmacionVenta();

    expect(
      ventaServiceMock.confirmarVenta,
    ).not.toHaveBeenCalled();
  });

  it('no debe confirmar sin una confirmación pendiente', () => {
    component.confirmarVenta();

    expect(
      ventaServiceMock.confirmarVenta,
    ).not.toHaveBeenCalled();
  });

  it('debe cancelar la confirmación', () => {
    component.solicitarConfirmacionVenta();
    component.cancelarConfirmacionVenta();

    expect(component.mostrarConfirmacionVenta()).toBe(false);
    expect(component.puedeConfirmarVenta()).toBe(false);
  });

  it('debe conservar el estado borrador al cancelar', () => {
    component.solicitarConfirmacionVenta();
    component.cancelarConfirmacionVenta();

    expect(component.esBorrador()).toBe(true);

    expect(
      ventaServiceMock.confirmarVenta,
    ).not.toHaveBeenCalled();
  });

  it.each(['Confirmada', 'Anulada'] as const)(
    'no debe permitir confirmar una venta en estado %s',
    estado => {
      component.venta.set({
        ...ventaMock,
        estado,
      });

      component.solicitarConfirmacionVenta();

      expect(component.puedeSolicitarConfirmacionVenta()).toBe(false);
      expect(component.mostrarConfirmacionVenta()).toBe(false);
    },
  );

  it('no debe permitir confirmar una venta sin productos', () => {
    component.venta.set({
      ...ventaMock,
      detalles: [],
      total: 0,
    });

    component.solicitarConfirmacionVenta();

    expect(component.puedeSolicitarConfirmacionVenta()).toBe(false);
    expect(component.mostrarConfirmacionVenta()).toBe(false);
  });

  it.each([0, -100])(
    'no debe permitir confirmar una venta con total inválido: %s',
    total => {
      component.venta.set({
        ...ventaMock,
        total,
      });

      component.solicitarConfirmacionVenta();

      expect(component.mostrarConfirmacionVenta()).toBe(false);
    },
  );

  it('no debe permitir confirmar sin permiso de gestión', () => {
    permisos.set(['VENTAS_VER']);

    component.solicitarConfirmacionVenta();

    expect(component.puedeSolicitarConfirmacionVenta()).toBe(false);
    expect(component.mostrarConfirmacionVenta()).toBe(false);
  });

  it('no debe permitir confirmar sin permiso de consulta', () => {
    permisos.set(['VENTAS_GESTIONAR']);

    component.solicitarConfirmacionVenta();

    expect(component.mostrarConfirmacionVenta()).toBe(false);
  });

  it('no debe permitir solicitar confirmación durante la carga', () => {
    component.isLoading.set(true);

    component.solicitarConfirmacionVenta();

    expect(component.mostrarConfirmacionVenta()).toBe(false);
  });

  it('no debe permitir solicitar confirmación durante el guardado', () => {
    component.isSaving.set(true);

    component.solicitarConfirmacionVenta();

    expect(component.mostrarConfirmacionVenta()).toBe(false);
  });

  it('no debe permitir solicitar confirmación si existe un error de carga', () => {
    component.errorCarga.set(true);

    component.solicitarConfirmacionVenta();

    expect(component.mostrarConfirmacionVenta()).toBe(false);
  });

  it('no debe permitir confirmar con el formulario de productos abierto', () => {
    component.mostrarFormularioProducto.set(true);

    component.solicitarConfirmacionVenta();

    expect(component.mostrarConfirmacionVenta()).toBe(false);
  });

  it('no debe permitir confirmar con una eliminación pendiente', () => {
    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    component.solicitarConfirmacionVenta();

    expect(component.mostrarConfirmacionVenta()).toBe(false);
  });

  it('no debe permitir agregar productos durante la confirmación', () => {
    component.solicitarConfirmacionVenta();

    component.abrirFormularioProducto();

    expect(component.mostrarFormularioProducto()).toBe(false);
  });

  it('no debe permitir editar productos durante la confirmación', () => {
    component.solicitarConfirmacionVenta();

    component.abrirEdicionProducto(
      ventaMock.detalles[0],
    );

    expect(component.mostrarFormularioProducto()).toBe(false);
  });

  it('no debe permitir eliminar productos durante la confirmación', () => {
    component.solicitarConfirmacionVenta();

    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    expect(component.detalleEliminandoId()).toBeNull();
  });

  it('no debe recargar la venta durante la confirmación', () => {
    ventaServiceMock.getVentaPorId.mockClear();

    component.solicitarConfirmacionVenta();
    component.cargarVenta();

    expect(
      ventaServiceMock.getVentaPorId,
    ).not.toHaveBeenCalled();
  });

  it('debe llamar al servicio con el ID correcto', () => {
    component.solicitarConfirmacionVenta();
    component.confirmarVenta();

    expect(
      ventaServiceMock.confirmarVenta,
    ).toHaveBeenCalledWith(1);
  });

  it('debe actualizar el estado de la venta a Confirmada', () => {
    component.solicitarConfirmacionVenta();
    component.confirmarVenta();

    expect(component.venta()?.estado).toBe('Confirmada');
    expect(component.esConfirmada()).toBe(true);
    expect(component.esBorrador()).toBe(false);
  });

  it('debe conservar los productos de la venta confirmada', () => {
    component.solicitarConfirmacionVenta();
    component.confirmarVenta();

    expect(component.venta()?.detalles).toEqual(
      ventaMock.detalles,
    );
  });

  it('debe conservar el total de la venta confirmada', () => {
    component.solicitarConfirmacionVenta();
    component.confirmarVenta();

    expect(component.totalVenta()).toBe(
      ventaMock.total,
    );
  });

  it('debe cerrar el panel después de confirmar', () => {
    component.solicitarConfirmacionVenta();
    component.confirmarVenta();

    expect(component.mostrarConfirmacionVenta()).toBe(false);
  });

  it('debe mostrar el mensaje de confirmación exitosa', () => {
    component.solicitarConfirmacionVenta();
    component.confirmarVenta();

    expect(component.successMessage()).toBe(
      respuestaConfirmacion.mensaje,
    );
  });

  it('debe emitir el evento ventaActualizada', () => {
    const emitSpy = vi.spyOn(
      component.ventaActualizada,
      'emit',
    );

    component.solicitarConfirmacionVenta();
    component.confirmarVenta();

    expect(emitSpy).toHaveBeenCalledWith(
      respuestaConfirmacion.mensaje,
    );
  });

  it('debe finalizar el estado de guardado', () => {
    component.solicitarConfirmacionVenta();
    component.confirmarVenta();

    expect(component.isSaving()).toBe(false);
  });

  it('no debe permitir modificar una venta después de confirmarla', () => {
    component.solicitarConfirmacionVenta();
    component.confirmarVenta();

    expect(component.puedeModificarVenta()).toBe(false);
  });

  it('debe habilitar el registro de cobros después de confirmar', () => {
    component.solicitarConfirmacionVenta();
    component.confirmarVenta();

    expect(component.puedeCobrarVenta()).toBe(true);
  });

  it('no debe permitir cobrar sin el permiso correspondiente', () => {
    permisos.set([
      'VENTAS_VER',
      'VENTAS_GESTIONAR',
    ]);

    component.solicitarConfirmacionVenta();
    component.confirmarVenta();

    expect(component.esConfirmada()).toBe(true);
    expect(component.puedeCobrarVenta()).toBe(false);
  });

  it('debe bloquear solicitudes duplicadas durante la confirmación', () => {
    const solicitud = new Subject<
      typeof respuestaConfirmacion
    >();

    ventaServiceMock.confirmarVenta.mockReturnValue(
      solicitud.asObservable(),
    );

    component.solicitarConfirmacionVenta();
    component.confirmarVenta();
    component.confirmarVenta();

    expect(component.isSaving()).toBe(true);

    expect(
      ventaServiceMock.confirmarVenta,
    ).toHaveBeenCalledTimes(1);

    solicitud.next(respuestaConfirmacion);
    solicitud.complete();

    expect(component.isSaving()).toBe(false);
  });

  it('no debe permitir cancelar mientras se confirma la venta', () => {
    const solicitud = new Subject<
      typeof respuestaConfirmacion
    >();

    ventaServiceMock.confirmarVenta.mockReturnValue(
      solicitud.asObservable(),
    );

    component.solicitarConfirmacionVenta();
    component.confirmarVenta();
    component.cancelarConfirmacionVenta();

    expect(component.mostrarConfirmacionVenta()).toBe(true);

    solicitud.next(respuestaConfirmacion);
    solicitud.complete();

    expect(component.mostrarConfirmacionVenta()).toBe(false);
  });

  it('no debe permitir cerrar el detalle durante la confirmación', () => {
    const emitSpy = vi.spyOn(
      component.cerrar,
      'emit',
    );

    const solicitud = new Subject<
      typeof respuestaConfirmacion
    >();

    ventaServiceMock.confirmarVenta.mockReturnValue(
      solicitud.asObservable(),
    );

    component.solicitarConfirmacionVenta();
    component.confirmarVenta();
    component.cerrarDetalle();

    expect(emitSpy).not.toHaveBeenCalled();

    solicitud.next(respuestaConfirmacion);
    solicitud.complete();
  });

  it('debe cancelar primero la confirmación al cerrar el detalle', () => {
    const emitSpy = vi.spyOn(
      component.cerrar,
      'emit',
    );

    component.solicitarConfirmacionVenta();
    component.cerrarDetalle();

    expect(component.mostrarConfirmacionVenta()).toBe(false);
    expect(emitSpy).not.toHaveBeenCalled();
  });

  it.each([
    [0, 'No se pudo establecer conexión con el servidor.'],
    [401, 'Tu sesión ha expirado.'],
    [403, 'No tenés permisos para realizar esta operación.'],
    [404, 'No se encontró la información solicitada.'],
    [429, 'Demasiadas solicitudes. Intentá nuevamente más tarde.'],
    [500, 'Ocurrió un error interno en el servidor.'],
    [503, 'No se pudo confirmar la venta.'],
  ] as const)(
    'debe manejar un error HTTP %s durante la confirmación',
    (status, mensaje) => {
      ventaServiceMock.confirmarVenta.mockReturnValue(
        throwError(() =>
          new HttpErrorResponse({ status }),
        ),
      );

      component.solicitarConfirmacionVenta();
      component.confirmarVenta();

      expect(component.errorMessage()).toBe(mensaje);
      expect(component.isSaving()).toBe(false);
      expect(component.esBorrador()).toBe(true);
      expect(component.mostrarConfirmacionVenta()).toBe(true);
    },
  );

  it.each([400, 409])(
    'debe mostrar el mensaje del servidor ante un error %s',
    status => {
      const mensaje = 'Stock insuficiente para confirmar la venta.';

      ventaServiceMock.confirmarVenta.mockReturnValue(
        throwError(() =>
          new HttpErrorResponse({
            status,
            error: mensaje,
          }),
        ),
      );

      component.solicitarConfirmacionVenta();
      component.confirmarVenta();

      expect(component.errorMessage()).toBe(mensaje);
      expect(component.esBorrador()).toBe(true);
    },
  );

  it('no debe emitir ventaActualizada si falla la confirmación', () => {
    const emitSpy = vi.spyOn(
      component.ventaActualizada,
      'emit',
    );

    ventaServiceMock.confirmarVenta.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({ status: 500 }),
      ),
    );

    component.solicitarConfirmacionVenta();
    component.confirmarVenta();

    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('debe permitir reintentar una confirmación fallida', () => {
    ventaServiceMock.confirmarVenta.mockReturnValueOnce(
      throwError(() =>
        new HttpErrorResponse({ status: 500 }),
      ),
    );

    component.solicitarConfirmacionVenta();
    component.confirmarVenta();

    expect(component.esBorrador()).toBe(true);

    component.confirmarVenta();

    expect(component.esConfirmada()).toBe(true);
    expect(component.errorMessage()).toBe('');
  });

  it('debe mostrar el botón Confirmar venta', () => {
    const boton = fixture.nativeElement.querySelector(
      '.btn-confirmar-venta',
    ) as HTMLButtonElement;

    expect(boton).toBeTruthy();
    expect(boton.disabled).toBe(false);
  });

  it.each(['Confirmada', 'Anulada'] as const)(
    'debe ocultar el botón Confirmar venta en estado %s',
    estado => {
      component.venta.set({
        ...ventaMock,
        estado,
      });

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector(
          '.btn-confirmar-venta',
        ),
      ).toBeNull();
    },
  );

  it('debe ocultar el botón Confirmar venta sin permiso de gestión', () => {
    permisos.set(['VENTAS_VER']);

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        '.btn-confirmar-venta',
      ),
    ).toBeNull();
  });

  it('debe deshabilitar Confirmar venta cuando no existen productos', () => {
    component.venta.set({
      ...ventaMock,
      detalles: [],
      total: 0,
    });

    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      '.btn-confirmar-venta',
    ) as HTMLButtonElement;

    expect(boton.disabled).toBe(true);
  });

  it('debe abrir la confirmación desde la interfaz', () => {
    const boton = fixture.nativeElement.querySelector(
      '.btn-confirmar-venta',
    ) as HTMLButtonElement;

    boton.click();

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        '.sale-confirmation',
      ),
    ).toBeTruthy();

    expect(boton.disabled).toBe(true);
  });

  it('debe confirmar la venta desde la interfaz', () => {
    component.solicitarConfirmacionVenta();

    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      '.btn-confirmar-operacion',
    ) as HTMLButtonElement;

    boton.click();

    fixture.detectChanges();

    expect(component.esConfirmada()).toBe(true);

    expect(
      fixture.nativeElement.querySelector(
        '.sale-confirmation',
      ),
    ).toBeNull();

    expect(
      fixture.nativeElement.querySelector(
        '.btn-confirmar-venta',
      ),
    ).toBeNull();
  });
});

  it('debe iniciar sin una eliminación seleccionada', () => {
    expect(component.detalleEliminandoId()).toBeNull();
    expect(component.detalleEliminando()).toBeNull();
    expect(component.mostrarConfirmacionEliminar()).toBe(false);
  });

  it('debe permitir solicitar una eliminación en una venta borrador', () => {
    expect(component.puedeSolicitarEliminacion()).toBe(true);
  });

  it('debe seleccionar el detalle que se desea eliminar', () => {
    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    expect(component.detalleEliminandoId()).toBe(1);
    expect(component.detalleEliminando()).toEqual(
      ventaMock.detalles[0],
    );
  });

  it('debe mostrar la confirmación de eliminación', () => {
    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    expect(component.mostrarConfirmacionEliminar()).toBe(true);
    expect(component.puedeEliminarProducto()).toBe(true);
  });

  it('no debe eliminar inmediatamente al solicitar confirmación', () => {
    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    expect(
      ventaServiceMock.eliminarDetalle,
    ).not.toHaveBeenCalled();
  });

  it('no debe permitir eliminar sin seleccionar un detalle', () => {
    expect(component.puedeEliminarProducto()).toBe(false);

    component.eliminarProducto();

    expect(
      ventaServiceMock.eliminarDetalle,
    ).not.toHaveBeenCalled();
  });

  it('no debe seleccionar un detalle inexistente', () => {
    component.solicitarEliminarProducto({
      ...ventaMock.detalles[0],
      id: 999,
    });

    expect(component.detalleEliminandoId()).toBeNull();
  });

  it.each([0, -1, 1.5, NaN, Infinity])(
    'no debe seleccionar un detalle con ID inválido: %s',
    id => {
      component.solicitarEliminarProducto({
        ...ventaMock.detalles[0],
        id,
      });

      expect(component.detalleEliminandoId()).toBeNull();
    },
  );

  it('no debe permitir eliminar productos de una venta confirmada', () => {
    component.venta.set({
      ...ventaMock,
      estado: 'Confirmada',
    });

    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    expect(component.detalleEliminandoId()).toBeNull();
    expect(component.puedeSolicitarEliminacion()).toBe(false);
  });

  it('no debe permitir eliminar productos de una venta anulada', () => {
    component.venta.set({
      ...ventaMock,
      estado: 'Anulada',
    });

    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    expect(component.detalleEliminandoId()).toBeNull();
    expect(component.puedeSolicitarEliminacion()).toBe(false);
  });

  it('no debe permitir solicitar eliminación durante la carga', () => {
    component.isLoading.set(true);

    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    expect(component.detalleEliminandoId()).toBeNull();
  });

  it('no debe permitir solicitar eliminación durante el guardado', () => {
    component.isSaving.set(true);

    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    expect(component.detalleEliminandoId()).toBeNull();
  });

  it('no debe permitir eliminar mientras el formulario está abierto', () => {
    component.mostrarFormularioProducto.set(true);

    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    expect(component.detalleEliminandoId()).toBeNull();
  });

  it('no debe reemplazar una eliminación pendiente', () => {
    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    component.solicitarEliminarProducto(
      ventaMock.detalles[1],
    );

    expect(component.detalleEliminandoId()).toBe(1);
  });

  it('debe cancelar la confirmación de eliminación', () => {
    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    component.cancelarEliminarProducto();

    expect(component.detalleEliminandoId()).toBeNull();
    expect(component.mostrarConfirmacionEliminar()).toBe(false);
  });

  it('no debe llamar al servicio al cancelar la eliminación', () => {
    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    component.cancelarEliminarProducto();

    expect(
      ventaServiceMock.eliminarDetalle,
    ).not.toHaveBeenCalled();
  });

  it('no debe cancelar la eliminación durante el guardado', () => {
    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    component.isSaving.set(true);
    component.cancelarEliminarProducto();

    expect(component.detalleEliminandoId()).toBe(1);
  });

  it('debe llamar al servicio con los identificadores correctos', () => {
    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    component.eliminarProducto();

    expect(
      ventaServiceMock.eliminarDetalle,
    ).toHaveBeenCalledWith(1, 1);
  });

  it('debe quitar el producto del detalle de la venta', () => {
    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    component.eliminarProducto();

    expect(component.venta()?.detalles).toEqual([
      ventaMock.detalles[1],
    ]);
  });

  it('debe actualizar el total de la venta', () => {
    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    component.eliminarProducto();

    expect(component.totalVenta()).toBe(2126.25);
  });

  it('debe actualizar la cantidad de productos', () => {
    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    component.eliminarProducto();

    expect(component.cantidadProductos()).toBe(1);
  });

  it('debe cerrar la confirmación después de eliminar', () => {
    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    component.eliminarProducto();

    expect(component.detalleEliminandoId()).toBeNull();
    expect(component.mostrarConfirmacionEliminar()).toBe(false);
  });

  it('debe mostrar el mensaje de eliminación exitosa', () => {
    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    component.eliminarProducto();

    expect(component.successMessage()).toBe(
      respuestaEliminacion.mensaje,
    );
  });

  it('debe emitir el evento ventaActualizada', () => {
    const emitSpy = vi.spyOn(
      component.ventaActualizada,
      'emit',
    );

    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    component.eliminarProducto();

    expect(emitSpy).toHaveBeenCalledWith(
      respuestaEliminacion.mensaje,
    );
  });

  it('debe finalizar el estado de guardado', () => {
    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    component.eliminarProducto();

    expect(component.isSaving()).toBe(false);
  });

  it('debe permitir eliminar el último producto de una venta', () => {
    component.venta.set({
      ...ventaMock,
      detalles: [ventaMock.detalles[0]],
      total: 30000,
    });

    ventaServiceMock.eliminarDetalle.mockReturnValue(
      of({
        ...respuestaEliminacion,
        totalVenta: 0,
      }),
    );

    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    component.eliminarProducto();

    expect(component.venta()?.detalles).toEqual([]);
    expect(component.totalVenta()).toBe(0);
    expect(component.cantidadProductos()).toBe(0);
  });

  it('no debe permitir agregar productos durante la confirmación', () => {
    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    component.abrirFormularioProducto();

    expect(component.mostrarFormularioProducto()).toBe(false);
  });

  it('no debe permitir editar productos durante la confirmación', () => {
    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    component.abrirEdicionProducto(
      ventaMock.detalles[1],
    );

    expect(component.mostrarFormularioProducto()).toBe(false);
  });

  it('no debe recargar la venta durante la confirmación', () => {
    ventaServiceMock.getVentaPorId.mockClear();

    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    component.cargarVenta();

    expect(
      ventaServiceMock.getVentaPorId,
    ).not.toHaveBeenCalled();
  });

  it('debe cancelar primero la eliminación al cerrar el detalle', () => {
    const emitSpy = vi.spyOn(
      component.cerrar,
      'emit',
    );

    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    component.cerrarDetalle();

    expect(component.detalleEliminandoId()).toBeNull();
    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('no debe permitir cerrar el detalle durante la eliminación', () => {
    const emitSpy = vi.spyOn(
      component.cerrar,
      'emit',
    );

    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    component.isSaving.set(true);
    component.cerrarDetalle();

    expect(component.detalleEliminandoId()).toBe(1);
    expect(emitSpy).not.toHaveBeenCalled();
  });

  it.each([
    [0, 'No se pudo establecer conexión con el servidor.'],
    [401, 'Tu sesión ha expirado.'],
    [403, 'No tenés permisos para realizar esta operación.'],
    [404, 'No se encontró la información solicitada.'],
    [429, 'Demasiadas solicitudes. Intentá nuevamente más tarde.'],
    [500, 'Ocurrió un error interno en el servidor.'],
    [503, 'No se pudo eliminar el producto de la venta.'],
  ])(
    'debe manejar un error HTTP %s al eliminar',
    (status, mensaje) => {
      ventaServiceMock.eliminarDetalle.mockReturnValue(
        throwError(() =>
          new HttpErrorResponse({ status }),
        ),
      );

      component.solicitarEliminarProducto(
        ventaMock.detalles[0],
      );

      component.eliminarProducto();

      expect(component.errorMessage()).toBe(mensaje);
      expect(component.isSaving()).toBe(false);
      expect(component.detalleEliminandoId()).toBe(1);
      expect(component.venta()?.detalles).toEqual(
        ventaMock.detalles,
      );
    },
  );

  it.each([400, 409])(
    'debe mostrar el mensaje del servidor ante un error %s',
    status => {
      const mensaje = 'No se puede eliminar el producto.';

      ventaServiceMock.eliminarDetalle.mockReturnValue(
        throwError(() =>
          new HttpErrorResponse({
            status,
            error: mensaje,
          }),
        ),
      );

      component.solicitarEliminarProducto(
        ventaMock.detalles[0],
      );

      component.eliminarProducto();

      expect(component.errorMessage()).toBe(mensaje);
    },
  );

  it('no debe modificar el total si falla la eliminación', () => {
    ventaServiceMock.eliminarDetalle.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({ status: 500 }),
      ),
    );

    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    component.eliminarProducto();

    expect(component.totalVenta()).toBe(ventaMock.total);
  });

  it('no debe emitir ventaActualizada si falla la eliminación', () => {
    const emitSpy = vi.spyOn(
      component.ventaActualizada,
      'emit',
    );

    ventaServiceMock.eliminarDetalle.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({ status: 500 }),
      ),
    );

    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    component.eliminarProducto();

    expect(emitSpy).not.toHaveBeenCalled();
  });
});

  const authServiceMock = {
    hasPermission: vi.fn(
      (codigo: string) => permisos().includes(codigo),
    ),
  };

  function configurarEstado(estado: EstadoVenta): void {
    ventaServiceMock.getVentaPorId.mockReturnValue(
      of({
        ...ventaMock,
        estado,
      }),
    );
  }

beforeEach(async () => {
  vi.clearAllMocks();

  permisos.set([
    'VENTAS_VER',
    'VENTAS_GESTIONAR',
    'COBROS_REGISTRAR',
  ]);

  ventaServiceMock.getVentaPorId.mockReturnValue(
    of(ventaMock),
  );

  ventaServiceMock.getProductosVenta.mockReturnValue(
    of(productosMock),
  );

  ventaServiceMock.agregarDetalle.mockReturnValue(
    of(respuestaAgregarMock),
  );

  pagoVentaServiceMock.getPagosVenta.mockReturnValue(
    of(resumenCobrosMock),
  );

  metodoPagoServiceMock.getMetodosPago.mockReturnValue(
    of([]),
  );

  await TestBed.configureTestingModule({
    imports: [VentaDetalleComponent],
    providers: [
      {
        provide: VentaService,
        useValue: ventaServiceMock,
      },
      {
        provide: AuthService,
        useValue: authServiceMock,
      },
      {
        provide: PagoVentaService,
        useValue: pagoVentaServiceMock,
      },
      {
        provide: MetodoPagoService,
        useValue: metodoPagoServiceMock,
      },
    ],
  }).compileComponents();

  fixture = TestBed.createComponent(
    VentaDetalleComponent,
  );

  component = fixture.componentInstance;

  fixture.componentRef.setInput('ventaId', 1);
});

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debe recibir el ID de la venta', () => {
    expect(component.ventaId()).toBe(1);
  });

  it('debe cargar la venta al inicializar', () => {
    fixture.detectChanges();

    expect(
      ventaServiceMock.getVentaPorId,
    ).toHaveBeenCalledTimes(1);

    expect(
      ventaServiceMock.getVentaPorId,
    ).toHaveBeenCalledWith(1);
  });

  it('debe almacenar la venta obtenida', () => {
    fixture.detectChanges();

    expect(component.venta()).toEqual(ventaMock);
  });

  it('debe finalizar el estado de carga correctamente', () => {
    fixture.detectChanges();

    expect(component.isLoading()).toBe(false);
    expect(component.errorCarga()).toBe(false);
    expect(component.errorMessage()).toBe('');
  });

  it('debe iniciar sin operaciones de guardado', () => {
    expect(component.isSaving()).toBe(false);
  });

  it('debe calcular la cantidad de productos diferentes', () => {
    fixture.detectChanges();

    expect(component.cantidadProductos()).toBe(2);
  });

  it('debe obtener el total de la venta', () => {
    fixture.detectChanges();

    expect(component.totalVenta()).toBe(32126.25);
  });

  it('debe iniciar con cantidad y total iguales a cero', () => {
    expect(component.cantidadProductos()).toBe(0);
    expect(component.totalVenta()).toBe(0);
  });

  it('debe admitir una venta sin productos', () => {
    ventaServiceMock.getVentaPorId.mockReturnValue(
      of({
        ...ventaMock,
        total: 0,
        detalles: [],
      }),
    );

    fixture.detectChanges();

    expect(component.cantidadProductos()).toBe(0);
    expect(component.totalVenta()).toBe(0);
  });

  it.each([
    0,
    -1,
    1.5,
    NaN,
    Infinity,
    Number.MAX_SAFE_INTEGER + 1,
  ])(
    'debe rechazar un ID inválido: %s',
    id => {
      fixture.componentRef.setInput('ventaId', id);

      fixture.detectChanges();

      expect(
        ventaServiceMock.getVentaPorId,
      ).not.toHaveBeenCalled();

      expect(component.errorCarga()).toBe(true);

      expect(component.errorMessage()).toBe(
        'El ID de la venta no es válido.',
      );
    },
  );

  it('debe aceptar un ID entero positivo', () => {
    fixture.componentRef.setInput('ventaId', 25);

    fixture.detectChanges();

    expect(
      ventaServiceMock.getVentaPorId,
    ).toHaveBeenCalledWith(25);
  });

  it('debe reconocer una venta en borrador', () => {
    configurarEstado('Borrador');

    fixture.detectChanges();

    expect(component.esBorrador()).toBe(true);
    expect(component.esConfirmada()).toBe(false);
    expect(component.esAnulada()).toBe(false);
  });

  it('debe reconocer una venta confirmada', () => {
    configurarEstado('Confirmada');

    fixture.detectChanges();

    expect(component.esBorrador()).toBe(false);
    expect(component.esConfirmada()).toBe(true);
    expect(component.esAnulada()).toBe(false);
  });

  it('debe reconocer una venta anulada', () => {
    configurarEstado('Anulada');

    fixture.detectChanges();

    expect(component.esBorrador()).toBe(false);
    expect(component.esConfirmada()).toBe(false);
    expect(component.esAnulada()).toBe(true);
  });

  it('debe reconocer los permisos de ventas', () => {
    expect(component.puedeVerVentas()).toBe(true);
    expect(component.puedeGestionarVentas()).toBe(true);
    expect(component.puedeRegistrarCobros()).toBe(true);
  });

  it('debe admitir usuarios de solo lectura', () => {
    permisos.set(['VENTAS_VER']);

    fixture.detectChanges();

    expect(component.venta()).toEqual(ventaMock);
    expect(component.puedeVerVentas()).toBe(true);
    expect(component.puedeGestionarVentas()).toBe(false);
    expect(component.puedeRegistrarCobros()).toBe(false);
  });

  it('no debe consultar una venta sin permisos', () => {
    permisos.set([]);

    fixture.detectChanges();

    expect(
      ventaServiceMock.getVentaPorId,
    ).not.toHaveBeenCalled();

    expect(component.venta()).toBeNull();
  });

  it('debe permitir modificar una venta en borrador', () => {
    fixture.detectChanges();

    expect(component.puedeModificarVenta()).toBe(true);
  });

  it('no debe permitir modificar una venta confirmada', () => {
    configurarEstado('Confirmada');

    fixture.detectChanges();

    expect(component.puedeModificarVenta()).toBe(false);
  });

  it('no debe permitir modificar una venta anulada', () => {
    configurarEstado('Anulada');

    fixture.detectChanges();

    expect(component.puedeModificarVenta()).toBe(false);
  });

  it('no debe permitir modificar una venta sin permiso de gestión', () => {
    permisos.set(['VENTAS_VER']);

    fixture.detectChanges();

    expect(component.puedeModificarVenta()).toBe(false);
  });

  it('no debe permitir modificar una venta sin permiso de consulta', () => {
    fixture.detectChanges();

    permisos.set(['VENTAS_GESTIONAR']);

    expect(component.puedeModificarVenta()).toBe(false);
  });

  it('debe bloquear modificaciones durante la carga', () => {
    fixture.detectChanges();

    component.isLoading.set(true);

    expect(component.puedeModificarVenta()).toBe(false);
  });

  it('debe bloquear modificaciones durante el guardado', () => {
    fixture.detectChanges();

    component.isSaving.set(true);

    expect(component.puedeModificarVenta()).toBe(false);
  });

  it('debe bloquear modificaciones si existe un error de carga', () => {
    fixture.detectChanges();

    component.errorCarga.set(true);

    expect(component.puedeModificarVenta()).toBe(false);
  });

  it('debe reconocer la posibilidad de cobrar una venta confirmada', () => {
    configurarEstado('Confirmada');

    fixture.detectChanges();

    expect(component.puedeCobrarVenta()).toBe(true);
  });

  it('no debe permitir cobrar una venta en borrador', () => {
    configurarEstado('Borrador');

    fixture.detectChanges();

    expect(component.puedeCobrarVenta()).toBe(false);
  });

  it('no debe permitir cobrar una venta anulada', () => {
    configurarEstado('Anulada');

    fixture.detectChanges();

    expect(component.puedeCobrarVenta()).toBe(false);
  });

  it('no debe permitir cobros sin el permiso correspondiente', () => {
    permisos.set([
      'VENTAS_VER',
      'VENTAS_GESTIONAR',
    ]);

    configurarEstado('Confirmada');

    fixture.detectChanges();

    expect(component.puedeCobrarVenta()).toBe(false);
  });

  it('debe reconocer el permiso de cobros sin permiso de gestión', () => {
    permisos.set([
      'VENTAS_VER',
      'COBROS_REGISTRAR',
    ]);

    configurarEstado('Confirmada');

    fixture.detectChanges();

    expect(component.puedeCobrarVenta()).toBe(true);
    expect(component.puedeModificarVenta()).toBe(false);
  });

  it('debe bloquear cobros durante la carga', () => {
    configurarEstado('Confirmada');

    fixture.detectChanges();

    component.isLoading.set(true);

    expect(component.puedeCobrarVenta()).toBe(false);
  });

  it('debe bloquear cobros durante el guardado', () => {
    configurarEstado('Confirmada');

    fixture.detectChanges();

    component.isSaving.set(true);

    expect(component.puedeCobrarVenta()).toBe(false);
  });

  it('debe bloquear cobros si existe un error de carga', () => {
    configurarEstado('Confirmada');

    fixture.detectChanges();

    component.errorCarga.set(true);

    expect(component.puedeCobrarVenta()).toBe(false);
  });

  it('debe actualizar el detalle de la venta', () => {
    fixture.detectChanges();

    component.cargarVenta();

    expect(
      ventaServiceMock.getVentaPorId,
    ).toHaveBeenCalledTimes(2);
  });

  it('debe actualizar el estado de una venta consultada nuevamente', () => {
    fixture.detectChanges();

    configurarEstado('Confirmada');

    component.cargarVenta();

    expect(component.esConfirmada()).toBe(true);
    expect(component.esBorrador()).toBe(false);
  });

  it('debe activar el estado de carga', () => {
    const respuesta$ = new Subject<VentaDetalle>();

    ventaServiceMock.getVentaPorId.mockReturnValue(
      respuesta$,
    );

    fixture.detectChanges();

    expect(component.isLoading()).toBe(true);

    respuesta$.next(ventaMock);
    respuesta$.complete();

    expect(component.isLoading()).toBe(false);
    expect(component.venta()).toEqual(ventaMock);
  });

  it('debe evitar solicitudes simultáneas', () => {
    const respuesta$ = new Subject<VentaDetalle>();

    ventaServiceMock.getVentaPorId.mockReturnValue(
      respuesta$,
    );

    fixture.detectChanges();

    component.cargarVenta();
    component.cargarVenta();

    expect(
      ventaServiceMock.getVentaPorId,
    ).toHaveBeenCalledTimes(1);

    respuesta$.complete();
  });

  it('no debe actualizar durante el guardado', () => {
    fixture.detectChanges();

    component.isSaving.set(true);
    component.cargarVenta();

    expect(
      ventaServiceMock.getVentaPorId,
    ).toHaveBeenCalledTimes(1);
  });

  it('debe emitir el evento cerrar', () => {
    fixture.detectChanges();

    const emitSpy = vi.spyOn(
      component.cerrar,
      'emit',
    );

    component.cerrarDetalle();

    expect(emitSpy).toHaveBeenCalledTimes(1);
  });

  it('no debe cerrar el detalle durante el guardado', () => {
    fixture.detectChanges();

    const emitSpy = vi.spyOn(
      component.cerrar,
      'emit',
    );

    component.isSaving.set(true);
    component.cerrarDetalle();

    expect(emitSpy).not.toHaveBeenCalled();
  });

  it.each([
    [
      0,
      'No se pudo establecer conexión con el servidor.',
    ],
    [
      400,
      'Los datos enviados no son válidos.',
    ],
    [
      401,
      'Tu sesión ha expirado.',
    ],
    [
      403,
      'No tenés permisos para consultar ventas.',
    ],
    [
      404,
      'Venta no encontrada.',
    ],
    [
      409,
      'No se pudo completar la operación debido a un conflicto.',
    ],
    [
      429,
      'Demasiadas solicitudes. Intentá nuevamente más tarde.',
    ],
    [
      500,
      'Ocurrió un error interno en el servidor.',
    ],
    [
      503,
      'No se pudo cargar el detalle de la venta.',
    ],
  ] as const)(
    'debe manejar el error HTTP %s',
    (status, mensaje) => {
      ventaServiceMock.getVentaPorId.mockReturnValue(
        throwError(() =>
          new HttpErrorResponse({
            status,
          }),
        ),
      );

      fixture.detectChanges();

      expect(component.errorMessage()).toBe(mensaje);
      expect(component.errorCarga()).toBe(true);
      expect(component.isLoading()).toBe(false);
      expect(component.venta()).toBeNull();
    },
  );

  it.each([400, 409])(
    'debe mostrar el mensaje del backend para el error %s',
    status => {
      ventaServiceMock.getVentaPorId.mockReturnValue(
        throwError(() =>
          new HttpErrorResponse({
            status,
            error: 'Mensaje personalizado del backend.',
          }),
        ),
      );

      fixture.detectChanges();

      expect(component.errorMessage()).toBe(
        'Mensaje personalizado del backend.',
      );
    },
  );

  it('debe eliminar los datos anteriores si falla la actualización', () => {
    fixture.detectChanges();

    ventaServiceMock.getVentaPorId.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 404,
        }),
      ),
    );

    component.cargarVenta();

    expect(component.venta()).toBeNull();
    expect(component.cantidadProductos()).toBe(0);
    expect(component.totalVenta()).toBe(0);
  });

  it('debe permitir cerrar el mensaje de error', () => {
    component.errorMessage.set('Error de prueba');

    component.cerrarMensajeError();

    expect(component.errorMessage()).toBe('');
  });

  it('debe conservar el estado de error al cerrar el mensaje', () => {
    component.errorCarga.set(true);
    component.errorMessage.set('Error de prueba');

    component.cerrarMensajeError();

    expect(component.errorCarga()).toBe(true);
  });

  it('debe recuperarse de un error al reintentar', () => {
    ventaServiceMock.getVentaPorId.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 500,
        }),
      ),
    );

    fixture.detectChanges();

    ventaServiceMock.getVentaPorId.mockReturnValue(
      of(ventaMock),
    );

    component.cargarVenta();

    expect(component.venta()).toEqual(ventaMock);
    expect(component.errorCarga()).toBe(false);
    expect(component.errorMessage()).toBe('');
  });

  it.each([0, 850.50, 15000, 32126.25])(
    'debe formatear el importe %s en pesos argentinos',
    importe => {
      const esperado = new Intl.NumberFormat('es-AR', {
        style: 'currency',
        currency: 'ARS',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(importe);

      expect(component.formatearMoneda(importe)).toBe(
        esperado,
      );
    },
  );

  it.each([
    [0, '0'],
    [2, '2'],
    [2.5, '2,5'],
    [12.625, '12,625'],
  ] as const)(
    'debe formatear la cantidad %s',
    (cantidad, esperado) => {
      expect(
        component.formatearCantidad(cantidad),
      ).toBe(esperado);
    },
  );

  it('debe formatear la fecha en horario argentino', () => {
    const fecha = '2026-12-09T15:00:00Z';

    const esperado = new Intl.DateTimeFormat('es-AR', {
      dateStyle: 'short',
      timeStyle: 'short',
      hourCycle: 'h23',
      timeZone: 'America/Argentina/Cordoba',
    }).format(new Date(fecha));

    expect(component.formatearFecha(fecha)).toBe(
      esperado,
    );
  });

  it('debe interpretar como UTC una fecha sin zona horaria', () => {
    expect(
      component.formatearFecha(
        '2026-12-09T15:00:00',
      ),
    ).toBe(
      component.formatearFecha(
        '2026-12-09T15:00:00Z',
      ),
    );
  });

  it('debe respetar una zona horaria explícita', () => {
    expect(
      component.formatearFecha(
        '2026-12-09T12:00:00-03:00',
      ),
    ).toBe(
      component.formatearFecha(
        '2026-12-09T15:00:00Z',
      ),
    );
  });

  it.each(['', 'fecha-invalida'])(
    'debe manejar una fecha inválida: %s',
    fecha => {
      expect(component.formatearFecha(fecha)).toBe(
        'Sin información',
      );
    },
  );

  it('debe mostrar el título con el ID de la venta', () => {
    fixture.detectChanges();

    const titulo = fixture.nativeElement.querySelector(
      '#venta-detalle-titulo',
    ) as HTMLElement;

    expect(titulo.textContent?.trim()).toBe(
      'Detalle de venta #1',
    );
  });

  it('debe mostrar la información del cliente', () => {
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Carlos Rodríguez',
    );
  });

  it('debe mostrar consumidor final y la ausencia de cliente asociado', () => {
    ventaServiceMock.getVentaPorId.mockReturnValue(
      of({
        ...ventaMock,
        clienteId: null,
        cliente: 'Consumidor final',
      }),
    );

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Consumidor final',
    );

    expect(fixture.nativeElement.textContent).toContain(
      'Sin cliente asociado',
    );
  });

  it('debe mostrar el número de comprobante', () => {
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'V-TEST-001',
    );
  });

  it('debe mostrar Sin comprobante cuando no existe comprobante', () => {
    ventaServiceMock.getVentaPorId.mockReturnValue(
      of({
        ...ventaMock,
        numeroComprobante: null,
      }),
    );

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Sin comprobante',
    );
  });

  it('debe renderizar las cuatro tarjetas de información', () => {
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll(
        '.information-card',
      ),
    ).toHaveLength(4);
  });

  it('debe renderizar las dos tarjetas de resumen', () => {
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll(
        '.summary-card',
      ),
    ).toHaveLength(2);
  });

  it('debe mostrar los productos de la venta', () => {
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelectorAll(
        '.products-table tbody tr',
      ),
    ).toHaveLength(2);

    expect(fixture.nativeElement.textContent).toContain(
      'Martillo de acero',
    );

    expect(fixture.nativeElement.textContent).toContain(
      'Cable unipolar 2,5 mm',
    );
  });

  it('debe mostrar cantidades fraccionadas', () => {
    fixture.detectChanges();

    const cantidades = fixture.nativeElement.querySelectorAll(
      '.quantity-cell',
    );

    expect(cantidades[1].textContent?.trim()).toBe('2,5');
  });

  it('debe mostrar el total en el pie de la tabla', () => {
    fixture.detectChanges();

    const total = fixture.nativeElement.querySelector(
      '.products-table tfoot .total-cell',
    ) as HTMLElement;

    expect(total.textContent?.trim()).toBe(
      component.formatearMoneda(32126.25),
    );
  });

  it.each([
    ['Borrador', '.status-draft', 'Venta en borrador'],
    ['Confirmada', '.status-confirmed', 'Venta confirmada'],
    ['Anulada', '.status-cancelled', 'Venta anulada'],
  ] as const)(
    'debe renderizar correctamente el estado %s',
    (estado, selector, mensaje) => {
      configurarEstado(estado);

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector(selector),
      ).toBeTruthy();

      expect(fixture.nativeElement.textContent).toContain(
        mensaje,
      );
    },
  );

  it('debe mostrar un mensaje cuando no hay productos', () => {
    ventaServiceMock.getVentaPorId.mockReturnValue(
      of({
        ...ventaMock,
        total: 0,
        detalles: [],
      }),
    );

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'No hay productos agregados',
    );

    expect(
      fixture.nativeElement.querySelector(
        '.products-table',
      ),
    ).toBeNull();
  });

  it('debe mostrar el indicador de carga', () => {
    const respuesta$ = new Subject<VentaDetalle>();

    ventaServiceMock.getVentaPorId.mockReturnValue(
      respuesta$,
    );

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        '.loading-spinner',
      ),
    ).toBeTruthy();

    respuesta$.complete();
  });

  it('debe mostrar el botón Reintentar ante errores', () => {
    ventaServiceMock.getVentaPorId.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 500,
        }),
      ),
    );

    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Reintentar',
    );
  });

  it('debe ocultar la información sin permiso de consulta', () => {
    permisos.set([]);

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        '.information-section',
      ),
    ).toBeNull();

    expect(
      fixture.nativeElement.querySelector(
        '.products-section',
      ),
    ).toBeNull();

    expect(fixture.nativeElement.textContent).toContain(
      'No tenés permisos para consultar ventas.',
    );
  });

  it('no debe mostrar una X en el encabezado', () => {
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        '.modal-header button',
      ),
    ).toBeNull();
  });

  it('debe mostrar el botón Cerrar', () => {
    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      '.btn-close',
    ) as HTMLButtonElement;

    expect(boton.textContent?.trim()).toBe('Cerrar');
  });

  it('debe emitir cerrar al pulsar el botón Cerrar', () => {
    fixture.detectChanges();

    const emitSpy = vi.spyOn(
      component.cerrar,
      'emit',
    );

    const boton = fixture.nativeElement.querySelector(
      '.btn-close',
    ) as HTMLButtonElement;

    boton.click();

    expect(emitSpy).toHaveBeenCalledTimes(1);
  });

  it('debe deshabilitar Cerrar durante el guardado', () => {
    fixture.detectChanges();

    component.isSaving.set(true);

    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      '.btn-close',
    ) as HTMLButtonElement;

    expect(boton.disabled).toBe(true);
  });

  it('debe consultar nuevamente la venta al pulsar Actualizar', () => {
    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      '.btn-refresh',
    ) as HTMLButtonElement;

    boton.click();

    expect(
      ventaServiceMock.getVentaPorId,
    ).toHaveBeenCalledTimes(2);
  });

  it('debe deshabilitar Actualizar durante la carga', () => {
    const respuesta$ = new Subject<VentaDetalle>();

    ventaServiceMock.getVentaPorId.mockReturnValue(
      respuesta$,
    );

    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      '.btn-refresh',
    ) as HTMLButtonElement;

    expect(boton.disabled).toBe(true);

    respuesta$.complete();
  });

  it('debe deshabilitar Actualizar durante el guardado', () => {
    fixture.detectChanges();

    component.isSaving.set(true);

    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      '.btn-refresh',
    ) as HTMLButtonElement;

    expect(boton.disabled).toBe(true);
  });

  it('debe cancelar una solicitud pendiente al destruirse', () => {
    const respuesta$ = new Subject<VentaDetalle>();

    ventaServiceMock.getVentaPorId.mockReturnValue(
      respuesta$,
    );

    fixture.detectChanges();

    fixture.destroy();

    respuesta$.next(ventaMock);
    respuesta$.complete();

    expect(component.venta()).toBeNull();
    expect(component.isLoading()).toBe(false);
  });

  describe('Agregar productos a la venta', () => {
    function abrirFormulario(): void {
      fixture.detectChanges();
      component.abrirFormularioProducto();
    }

    function seleccionarProducto(): void {
      abrirFormulario();
      component.seleccionarProducto(22);
    }

    it('debe iniciar con el formulario cerrado', () => {
      expect(component.mostrarFormularioProducto()).toBe(false);
      expect(component.productos()).toEqual([]);
    });

    it('debe abrir el formulario y consultar productos', () => {
      abrirFormulario();

      expect(component.mostrarFormularioProducto()).toBe(true);
      expect(ventaServiceMock.getProductosVenta).toHaveBeenCalledTimes(1);
      expect(component.productos()).toEqual(productosMock);
    });

    it('no debe consultar productos dos veces al abrir el formulario', () => {
      abrirFormulario();
      component.abrirFormularioProducto();

      expect(ventaServiceMock.getProductosVenta).toHaveBeenCalledTimes(1);
    });

    it.each(['Confirmada', 'Anulada'] as EstadoVenta[])(
      'no debe abrir el formulario en estado %s',
      estado => {
        configurarEstado(estado);
        abrirFormulario();

        expect(component.mostrarFormularioProducto()).toBe(false);
        expect(ventaServiceMock.getProductosVenta).not.toHaveBeenCalled();
      },
    );

    it('no debe abrir el formulario sin permiso de gestión', () => {
      permisos.set(['VENTAS_VER']);
      abrirFormulario();

      expect(component.mostrarFormularioProducto()).toBe(false);
      expect(ventaServiceMock.getProductosVenta).not.toHaveBeenCalled();
    });

    it('no debe abrir el formulario sin permiso de lectura', () => {
      permisos.set(['VENTAS_GESTIONAR']);
      abrirFormulario();

      expect(component.mostrarFormularioProducto()).toBe(false);
    });

    it('debe excluir productos duplicados y productos sin stock', () => {
      abrirFormulario();

      expect(component.productosDisponibles().map(p => p.id)).toEqual([22, 40]);
    });

    it('debe buscar por nombre sin distinguir mayúsculas', () => {
      abrirFormulario();
      component.actualizarBusquedaProducto('  ALICATE  ');

      expect(component.productosFiltrados().map(p => p.id)).toEqual([22]);
    });

    it('debe buscar por SKU', () => {
      abrirFormulario();
      component.actualizarBusquedaProducto('ELE-CAB-002');

      expect(component.productosFiltrados().map(p => p.id)).toEqual([40]);
    });

    it('debe devolver una búsqueda sin coincidencias', () => {
      abrirFormulario();
      component.actualizarBusquedaProducto('inexistente');

      expect(component.productosFiltrados()).toEqual([]);
    });

    it('debe seleccionar cantidad y precio iniciales', () => {
      seleccionarProducto();

      expect(component.productoSeleccionado()?.id).toBe(22);
      expect(component.cantidad()).toBe(1);
      expect(component.precioUnitario()).toBe(14200);
      expect(component.stockDisponible()).toBe(18);
      expect(component.pasoCantidad()).toBe(1);
    });

    it('debe permitir tres decimales en productos fraccionados', () => {
      abrirFormulario();
      component.seleccionarProducto(40);
      component.actualizarCantidad(2.125);

      expect(component.permiteFracciones()).toBe(true);
      expect(component.pasoCantidad()).toBe(0.001);
      expect(component.formularioProductoValido()).toBe(true);
    });

    it('debe utilizar el stock inicial cuando es menor que una unidad fraccionable', () => {
      ventaServiceMock.getProductosVenta.mockReturnValue(
        of([{ ...productosMock[1], stock: 0.625 }]),
      );
      abrirFormulario();
      component.seleccionarProducto(40);

      expect(component.cantidad()).toBe(0.625);
    });

    it.each([null, 12, 16, 999])(
      'no debe seleccionar un producto no disponible: %s',
      id => {
        seleccionarProducto();
        component.seleccionarProducto(id);

        expect(component.productoSeleccionado()).toBeNull();
        expect(component.cantidad()).toBeNull();
        expect(component.precioUnitario()).toBeNull();
      },
    );

    it.each([null, 0, -1, NaN, Infinity, 1.5, 19, 1e15])(
      'debe rechazar una cantidad inválida: %s',
      cantidad => {
        seleccionarProducto();
        component.actualizarCantidad(cantidad);
        component.agregarProducto();

        expect(component.formularioProductoValido()).toBe(false);
        expect(component.errorFormularioProducto()).not.toBe('');
        expect(ventaServiceMock.agregarDetalle).not.toHaveBeenCalled();
      },
    );

    it('debe rechazar más de tres decimales en la cantidad', () => {
      abrirFormulario();
      component.seleccionarProducto(40);
      component.actualizarCantidad(1.2345);
      component.agregarProducto();

      expect(component.errorFormularioProducto()).toContain('tres decimales');
      expect(ventaServiceMock.agregarDetalle).not.toHaveBeenCalled();
    });

    it.each([null, 0, -1, NaN, Infinity, 10.123, 1e16])(
      'debe rechazar un precio inválido: %s',
      precio => {
        seleccionarProducto();
        component.actualizarPrecioUnitario(precio);
        component.agregarProducto();

        expect(component.formularioProductoValido()).toBe(false);
        expect(ventaServiceMock.agregarDetalle).not.toHaveBeenCalled();
      },
    );

    it('debe calcular el subtotal actualizado', () => {
      seleccionarProducto();
      component.actualizarCantidad(2);
      component.actualizarPrecioUnitario(14200.25);

      expect(component.subtotalProducto()).toBe(28400.5);
      expect(component.puedeAgregarProducto()).toBe(true);
    });

    it('debe validar la selección antes de enviar', () => {
      abrirFormulario();
      component.agregarProducto();

      expect(component.errorFormularioProducto()).toContain('producto válido');
      expect(ventaServiceMock.agregarDetalle).not.toHaveBeenCalled();
    });

    it('debe agregar el producto y actualizar el total con la respuesta', () => {
      seleccionarProducto();

      const emit = vi.spyOn(component.ventaActualizada, 'emit');
      component.agregarProducto();

      expect(ventaServiceMock.agregarDetalle).toHaveBeenCalledWith(1, {
        productoId: 22,
        cantidad: 1,
        precioUnitario: 14200,
      });
      expect(component.cantidadProductos()).toBe(3);
      expect(component.totalVenta()).toBe(46326.25);
      expect(component.venta()?.detalles[2]).toEqual({
        id: 3,
        productoId: 22,
        producto: 'Alicate de corte',
        cantidad: 1,
        precioUnitario: 14200,
        subtotal: 14200,
      });
      expect(component.mostrarFormularioProducto()).toBe(false);
      expect(component.productoSeleccionadoId()).toBeNull();
      expect(component.successMessage()).toBe(respuestaAgregarMock.mensaje);
      expect(emit).toHaveBeenCalledWith(respuestaAgregarMock.mensaje);
      expect(component.isSaving()).toBe(false);
    });

    it('debe bloquear envíos duplicados y cierres durante el guardado', () => {
      const respuesta$ = new Subject<AgregarDetalleVentaResponse>();
      ventaServiceMock.agregarDetalle.mockReturnValue(respuesta$);
      seleccionarProducto();

      const emit = vi.spyOn(component.cerrar, 'emit');
      component.agregarProducto();
      component.agregarProducto();
      component.cerrarFormularioProducto();
      component.cerrarDetalle();

      expect(component.isSaving()).toBe(true);
      expect(component.mostrarFormularioProducto()).toBe(true);
      expect(ventaServiceMock.agregarDetalle).toHaveBeenCalledTimes(1);
      expect(emit).not.toHaveBeenCalled();

      respuesta$.next(respuestaAgregarMock);
      respuesta$.complete();

      expect(component.isSaving()).toBe(false);
    });

    it('debe mantener el formulario y los datos si el servidor rechaza la operación', () => {
      ventaServiceMock.agregarDetalle.mockReturnValue(
        throwError(() => new HttpErrorResponse({
          status: 409,
          error: { mensaje: 'Stock insuficiente.' },
        })),
      );
      seleccionarProducto();
      component.agregarProducto();

      expect(component.errorFormularioProducto()).toBe('Stock insuficiente.');
      expect(component.mostrarFormularioProducto()).toBe(true);
      expect(component.productoSeleccionadoId()).toBe(22);
      expect(component.venta()).toEqual(ventaMock);
      expect(component.isSaving()).toBe(false);
    });

    it('debe mostrar un error al cargar productos y permitir reintentar', () => {
      ventaServiceMock.getProductosVenta.mockReturnValueOnce(
        throwError(() => new HttpErrorResponse({ status: 500 })),
      );
      abrirFormulario();

      expect(component.errorProductos()).toContain('error interno');
      expect(component.isLoadingProductos()).toBe(false);

      component.cargarProductos();

      expect(component.errorProductos()).toBe('');
      expect(component.productos()).toEqual(productosMock);
    });

    it('debe impedir otra consulta mientras se cargan productos', () => {
      const respuesta$ = new Subject<ProductoVenta[]>();
      ventaServiceMock.getProductosVenta.mockReturnValue(respuesta$);
      abrirFormulario();
      component.cargarProductos();

      expect(component.isLoadingProductos()).toBe(true);
      expect(ventaServiceMock.getProductosVenta).toHaveBeenCalledTimes(1);

      respuesta$.next(productosMock);
      respuesta$.complete();

      expect(component.isLoadingProductos()).toBe(false);
    });

    it('debe cancelar el formulario y limpiar sus campos', () => {
      seleccionarProducto();
      component.actualizarBusquedaProducto('alicate');
      component.cerrarFormularioProducto();

      expect(component.mostrarFormularioProducto()).toBe(false);
      expect(component.busquedaProducto()).toBe('');
      expect(component.productoSeleccionadoId()).toBeNull();
      expect(component.cantidad()).toBeNull();
      expect(component.precioUnitario()).toBeNull();
    });

    it('debe cerrar primero el formulario y después el detalle', () => {
      seleccionarProducto();
      const emit = vi.spyOn(component.cerrar, 'emit');

      component.cerrarDetalle();

      expect(component.mostrarFormularioProducto()).toBe(false);
      expect(emit).not.toHaveBeenCalled();

      component.cerrarDetalle();

      expect(emit).toHaveBeenCalledTimes(1);
    });

    it('debe mostrar el formulario al pulsar Agregar producto', () => {
      fixture.detectChanges();

      const boton = fixture.nativeElement.querySelector('.btn-agregar-producto') as HTMLButtonElement;
      boton.click();
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('.product-form-panel')).toBeTruthy();
      expect(fixture.nativeElement.querySelector('#productoVenta')).toBeTruthy();
      expect(boton.disabled).toBe(true);
    });

    it('debe ocultar el botón Agregar producto sin permiso de gestión', () => {
      permisos.set(['VENTAS_VER']);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('.btn-agregar-producto')).toBeNull();
    });

    it('debe deshabilitar Actualizar mientras el formulario está abierto', () => {
      abrirFormulario();
      fixture.detectChanges();

      const boton = fixture.nativeElement.querySelector('.btn-refresh') as HTMLButtonElement;
      expect(boton.disabled).toBe(true);
    });

    it('debe mostrar el subtotal y la información del producto seleccionado', () => {
      seleccionarProducto();
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('.selected-product-information')?.textContent).toContain('HER-ALI-001');
      expect(fixture.nativeElement.querySelector('.product-subtotal-preview')?.textContent).toContain(component.formatearMoneda(14200));
    });

    it('debe enviar el formulario desde la interfaz', () => {
      seleccionarProducto();
      fixture.detectChanges();

      const formulario = fixture.nativeElement.querySelector('.product-form') as HTMLFormElement;
      formulario.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      fixture.detectChanges();

      expect(ventaServiceMock.agregarDetalle).toHaveBeenCalledTimes(1);
      expect(fixture.nativeElement.querySelector('.product-form-panel')).toBeNull();
      expect(fixture.nativeElement.querySelector('.alert-success')?.textContent).toContain(respuestaAgregarMock.mensaje);
    });
      describe('Editar productos de la venta', () => {
    const respuestaActualizarMock = {
      mensaje: 'Producto actualizado correctamente.',
      id: 1,
      ventaId: 1,
      productoId: 12,
      cantidad: 3,
      precioUnitario: 16000,
      subtotal: 48000,
      totalVenta: 50126.25,
    };

    const catalogoEdicion: ProductoVenta[] = [
      ...productosMock,
      {
        id: 7,
        nombre: 'Cable unipolar 2,5 mm',
        codigoSku: 'ELE-CAB-001',
        precio: 850.5,
        stock: 12.625,
        unidadMedida: 'Metro',
        permiteFracciones: true,
      },
    ];

    beforeEach(() => {
      ventaServiceMock.getProductosVenta.mockReturnValue(
        of(catalogoEdicion),
      );

      ventaServiceMock.actualizarDetalle.mockReset();

      ventaServiceMock.actualizarDetalle.mockReturnValue(
        of(respuestaActualizarMock),
      );
    });

    function abrirEdicion(indice = 0): void {
      fixture.detectChanges();

      component.abrirEdicionProducto(
        ventaMock.detalles[indice],
      );
    }

    function modificarProducto(): void {
      abrirEdicion();

      component.actualizarCantidad(3);
      component.actualizarPrecioUnitario(16000);
    }

    it('debe iniciar sin un producto en edición', () => {
      expect(component.esEdicionProducto()).toBe(false);
      expect(component.detalleEditandoId()).toBeNull();
      expect(component.detalleEditando()).toBeNull();
    });

    it('debe abrir el formulario de edición', () => {
      abrirEdicion();

      expect(component.mostrarFormularioProducto()).toBe(true);
      expect(component.esEdicionProducto()).toBe(true);
      expect(component.detalleEditandoId()).toBe(1);
      expect(component.detalleEditando()).toEqual(
        ventaMock.detalles[0],
      );
    });

    it('debe consultar el catálogo al iniciar la edición', () => {
      abrirEdicion();

      expect(
        ventaServiceMock.getProductosVenta,
      ).toHaveBeenCalledTimes(1);

      expect(component.productos()).toEqual(catalogoEdicion);
    });

    it('debe cargar los valores actuales del detalle', () => {
      abrirEdicion();

      expect(component.productoSeleccionadoId()).toBe(12);
      expect(component.productoSeleccionado()?.id).toBe(12);
      expect(component.cantidad()).toBe(2);
      expect(component.precioUnitario()).toBe(15000);
      expect(component.subtotalProducto()).toBe(30000);
    });

    it('debe reconocer un producto agregado durante la edición', () => {
      abrirEdicion();

      expect(
        component.productosDisponibles().some(p => p.id === 12),
      ).toBe(false);

      expect(component.productoSeleccionado()?.id).toBe(12);
      expect(component.formularioProductoValido()).toBe(true);
    });

    it('no debe detectar cambios al abrir la edición', () => {
      abrirEdicion();

      expect(component.hayCambiosProducto()).toBe(false);
      expect(component.puedeActualizarProducto()).toBe(false);
      expect(component.puedeAgregarProducto()).toBe(false);
    });

    it('debe detectar cambios en la cantidad', () => {
      abrirEdicion();

      component.actualizarCantidad(3);

      expect(component.hayCambiosProducto()).toBe(true);
      expect(component.puedeActualizarProducto()).toBe(true);
    });

    it('debe detectar cambios en el precio unitario', () => {
      abrirEdicion();

      component.actualizarPrecioUnitario(16000);

      expect(component.hayCambiosProducto()).toBe(true);
      expect(component.puedeActualizarProducto()).toBe(true);
    });

    it('debe dejar de detectar cambios al restaurar los valores', () => {
      modificarProducto();

      component.actualizarCantidad(2);
      component.actualizarPrecioUnitario(15000);

      expect(component.hayCambiosProducto()).toBe(false);
      expect(component.puedeActualizarProducto()).toBe(false);
    });

    it('no debe permitir cambiar el producto asociado', () => {
      abrirEdicion();

      component.seleccionarProducto(22);

      expect(component.productoSeleccionadoId()).toBe(12);
      expect(component.cantidad()).toBe(2);
      expect(component.precioUnitario()).toBe(15000);
    });

    it('no debe permitir buscar otro producto durante la edición', () => {
      abrirEdicion();

      component.actualizarBusquedaProducto('alicate');

      expect(component.busquedaProducto()).toBe('');
    });

    it('no debe abrir otro formulario durante la edición', () => {
      abrirEdicion();

      component.abrirFormularioProducto();
      component.abrirEdicionProducto(ventaMock.detalles[1]);

      expect(component.detalleEditandoId()).toBe(1);

      expect(
        ventaServiceMock.getProductosVenta,
      ).toHaveBeenCalledTimes(1);
    });

    it.each([0, -1, 1.5, NaN, Infinity, 999])(
      'no debe editar un detalle inválido: %s',
      id => {
        fixture.detectChanges();

        component.abrirEdicionProducto({
          ...ventaMock.detalles[0],
          id,
        });

        expect(component.mostrarFormularioProducto()).toBe(false);
        expect(component.detalleEditandoId()).toBeNull();

        expect(
          ventaServiceMock.getProductosVenta,
        ).not.toHaveBeenCalled();
      },
    );

    it.each(['Confirmada', 'Anulada'] as EstadoVenta[])(
      'no debe permitir editar una venta en estado %s',
      estado => {
        configurarEstado(estado);

        abrirEdicion();

        expect(component.mostrarFormularioProducto()).toBe(false);
        expect(component.esEdicionProducto()).toBe(false);
      },
    );

    it('no debe permitir editar sin permiso de gestión', () => {
      permisos.set(['VENTAS_VER']);

      abrirEdicion();

      expect(component.mostrarFormularioProducto()).toBe(false);
      expect(component.esEdicionProducto()).toBe(false);
    });

    it('no debe permitir editar sin permiso de consulta', () => {
      permisos.set(['VENTAS_GESTIONAR']);

      abrirEdicion();

      expect(component.mostrarFormularioProducto()).toBe(false);
    });

    it('no debe permitir editar durante el guardado', () => {
      fixture.detectChanges();

      component.isSaving.set(true);

      component.abrirEdicionProducto(ventaMock.detalles[0]);

      expect(component.mostrarFormularioProducto()).toBe(false);
    });

    it.each([null, 0, -1, NaN, Infinity, 1.5, 31, 1e15])(
      'debe rechazar una cantidad inválida al editar: %s',
      cantidad => {
        abrirEdicion();

        component.actualizarCantidad(cantidad);
        component.actualizarProducto();

        expect(component.formularioProductoValido()).toBe(false);
        expect(component.puedeActualizarProducto()).toBe(false);
        expect(component.errorFormularioProducto()).not.toBe('');

        expect(
          ventaServiceMock.actualizarDetalle,
        ).not.toHaveBeenCalled();
      },
    );

    it.each([null, 0, -1, NaN, Infinity, 10.123, 1e16])(
      'debe rechazar un precio inválido al editar: %s',
      precio => {
        abrirEdicion();

        component.actualizarPrecioUnitario(precio);
        component.actualizarProducto();

        expect(component.formularioProductoValido()).toBe(false);

        expect(
          ventaServiceMock.actualizarDetalle,
        ).not.toHaveBeenCalled();
      },
    );

    it('debe permitir cantidades fraccionadas durante la edición', () => {
      abrirEdicion(1);

      component.actualizarCantidad(3.125);

      expect(component.permiteFracciones()).toBe(true);
      expect(component.pasoCantidad()).toBe(0.001);
      expect(component.formularioProductoValido()).toBe(true);
      expect(component.puedeActualizarProducto()).toBe(true);
    });

    it('debe rechazar más de tres decimales durante la edición', () => {
      abrirEdicion(1);

      component.actualizarCantidad(3.1255);
      component.actualizarProducto();

      expect(component.errorFormularioProducto()).toContain(
        'tres decimales',
      );

      expect(
        ventaServiceMock.actualizarDetalle,
      ).not.toHaveBeenCalled();
    });

    it('debe rechazar cantidades superiores al stock', () => {
      abrirEdicion();

      component.actualizarCantidad(31);
      component.actualizarProducto();

      expect(component.errorFormularioProducto()).toContain(
        'stock disponible',
      );

      expect(
        ventaServiceMock.actualizarDetalle,
      ).not.toHaveBeenCalled();
    });

    it('debe calcular el nuevo subtotal', () => {
      modificarProducto();

      expect(component.subtotalProducto()).toBe(48000);
      expect(component.detalleEditando()?.subtotal).toBe(30000);
    });

    it('no debe enviar una actualización sin cambios', () => {
      abrirEdicion();

      component.actualizarProducto();

      expect(
        ventaServiceMock.actualizarDetalle,
      ).not.toHaveBeenCalled();
    });

    it('no debe agregar un producto mientras está editando', () => {
      modificarProducto();

      component.agregarProducto();

      expect(
        ventaServiceMock.agregarDetalle,
      ).not.toHaveBeenCalled();
    });

    it('debe enviar los datos correctos al actualizar', () => {
      modificarProducto();

      component.actualizarProducto();

      expect(
        ventaServiceMock.actualizarDetalle,
      ).toHaveBeenCalledWith(1, 1, {
        cantidad: 3,
        precioUnitario: 16000,
      });
    });

    it('debe actualizar el detalle y el total de la venta', () => {
      modificarProducto();

      component.actualizarProducto();

      expect(component.cantidadProductos()).toBe(2);
      expect(component.totalVenta()).toBe(50126.25);

      expect(component.venta()?.detalles[0]).toEqual({
        id: 1,
        productoId: 12,
        producto: 'Martillo de acero',
        cantidad: 3,
        precioUnitario: 16000,
        subtotal: 48000,
      });

      expect(component.venta()?.detalles[1]).toEqual(
        ventaMock.detalles[1],
      );
    });

    it('debe emitir el evento de venta actualizada', () => {
      modificarProducto();

      const emit = vi.spyOn(
        component.ventaActualizada,
        'emit',
      );

      component.actualizarProducto();

      expect(emit).toHaveBeenCalledWith(
        respuestaActualizarMock.mensaje,
      );

      expect(component.successMessage()).toBe(
        respuestaActualizarMock.mensaje,
      );
    });

    it('debe cerrar y limpiar el formulario al actualizar', () => {
      modificarProducto();

      component.actualizarProducto();

      expect(component.mostrarFormularioProducto()).toBe(false);
      expect(component.esEdicionProducto()).toBe(false);
      expect(component.detalleEditandoId()).toBeNull();
      expect(component.productoSeleccionadoId()).toBeNull();
      expect(component.cantidad()).toBeNull();
      expect(component.precioUnitario()).toBeNull();
      expect(component.isSaving()).toBe(false);
    });

    it('debe utilizar la actualización al guardar en modo edición', () => {
      modificarProducto();

      component.guardarProducto();

      expect(
        ventaServiceMock.actualizarDetalle,
      ).toHaveBeenCalledTimes(1);

      expect(
        ventaServiceMock.agregarDetalle,
      ).not.toHaveBeenCalled();
    });

    it('debe cancelar la edición sin modificar la venta', () => {
      modificarProducto();

      component.cerrarFormularioProducto();

      expect(component.venta()).toEqual(ventaMock);
      expect(component.mostrarFormularioProducto()).toBe(false);
      expect(component.esEdicionProducto()).toBe(false);
      expect(component.detalleEditandoId()).toBeNull();
      expect(component.cantidad()).toBeNull();
      expect(component.precioUnitario()).toBeNull();

      expect(
        ventaServiceMock.actualizarDetalle,
      ).not.toHaveBeenCalled();
    });

    it('debe bloquear solicitudes duplicadas durante el guardado', () => {
      const respuesta$ = new Subject<
        typeof respuestaActualizarMock
      >();

      ventaServiceMock.actualizarDetalle.mockReturnValue(
        respuesta$,
      );

      modificarProducto();

      component.actualizarProducto();
      component.actualizarProducto();

      expect(component.isSaving()).toBe(true);

      expect(
        ventaServiceMock.actualizarDetalle,
      ).toHaveBeenCalledTimes(1);

      respuesta$.next(respuestaActualizarMock);
      respuesta$.complete();

      expect(component.isSaving()).toBe(false);
    });

    it('debe bloquear cambios y cierres durante el guardado', () => {
      const respuesta$ = new Subject<
        typeof respuestaActualizarMock
      >();

      ventaServiceMock.actualizarDetalle.mockReturnValue(
        respuesta$,
      );

      modificarProducto();

      const emit = vi.spyOn(component.cerrar, 'emit');

      component.actualizarProducto();
      component.actualizarCantidad(5);
      component.actualizarPrecioUnitario(20000);
      component.cerrarFormularioProducto();
      component.cerrarDetalle();

      expect(component.cantidad()).toBe(3);
      expect(component.precioUnitario()).toBe(16000);
      expect(component.mostrarFormularioProducto()).toBe(true);
      expect(emit).not.toHaveBeenCalled();

      respuesta$.next(respuestaActualizarMock);
      respuesta$.complete();
    });

    it('debe conservar los datos si falla la actualización', () => {
      ventaServiceMock.actualizarDetalle.mockReturnValue(
        throwError(() =>
          new HttpErrorResponse({
            status: 409,
            error: {
              mensaje: 'Stock insuficiente.',
            },
          }),
        ),
      );

      modificarProducto();

      component.actualizarProducto();

      expect(component.errorFormularioProducto()).toBe(
        'Stock insuficiente.',
      );

      expect(component.mostrarFormularioProducto()).toBe(true);
      expect(component.esEdicionProducto()).toBe(true);
      expect(component.cantidad()).toBe(3);
      expect(component.precioUnitario()).toBe(16000);
      expect(component.venta()).toEqual(ventaMock);
      expect(component.isSaving()).toBe(false);
    });

    it('debe manejar un producto que ya no está disponible', () => {
      ventaServiceMock.getProductosVenta.mockReturnValue(
        of(productosMock.filter(p => p.id !== 12)),
      );

      abrirEdicion();

      expect(component.productoSeleccionado()).toBeNull();

      expect(component.errorProductos()).toContain(
        'ya no está disponible',
      );

      expect(component.puedeActualizarProducto()).toBe(false);
    });

    it('debe permitir reintentar la carga del producto', () => {
      ventaServiceMock.getProductosVenta.mockReturnValueOnce(
        throwError(() =>
          new HttpErrorResponse({
            status: 500,
          }),
        ),
      );

      abrirEdicion();

      expect(component.errorProductos()).not.toBe('');

      component.cargarProductos();

      expect(component.errorProductos()).toBe('');
      expect(component.productoSeleccionado()?.id).toBe(12);
      expect(component.cantidad()).toBe(2);
    });

    it('debe cerrar la edición si la venta deja de estar en borrador', () => {
      abrirEdicion();

      configurarEstado('Confirmada');

      component.cargarVenta();

      expect(component.esConfirmada()).toBe(true);
      expect(component.mostrarFormularioProducto()).toBe(false);
      expect(component.esEdicionProducto()).toBe(false);
    });

    it('debe cerrar la edición si el detalle ya no existe', () => {
      abrirEdicion();

      ventaServiceMock.getVentaPorId.mockReturnValue(
        of({
          ...ventaMock,
          total: 2126.25,
          detalles: [ventaMock.detalles[1]],
        }),
      );

      component.cargarVenta();

      expect(component.mostrarFormularioProducto()).toBe(false);
      expect(component.detalleEditandoId()).toBeNull();
    });

    it('debe mostrar los botones de edición en borradores', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelectorAll(
          '.btn-editar-producto',
        ),
      ).toHaveLength(2);
    });

    it.each(['Confirmada', 'Anulada'] as EstadoVenta[])(
      'debe ocultar los botones de edición en estado %s',
      estado => {
        configurarEstado(estado);

        fixture.detectChanges();

        expect(
          fixture.nativeElement.querySelectorAll(
            '.btn-editar-producto',
          ),
        ).toHaveLength(0);
      },
    );

    it('debe ocultar los botones de edición sin permiso de gestión', () => {
      permisos.set(['VENTAS_VER']);

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelectorAll(
          '.btn-editar-producto',
        ),
      ).toHaveLength(0);
    });

    it('debe abrir la edición desde el botón Editar', () => {
      fixture.detectChanges();

      const boton = fixture.nativeElement.querySelector(
        '.btn-editar-producto',
      ) as HTMLButtonElement;

      boton.click();

      fixture.detectChanges();

      expect(component.esEdicionProducto()).toBe(true);

      expect(
        fixture.nativeElement.querySelector(
          '.product-form-editing',
        ),
      ).toBeTruthy();

      expect(
        fixture.nativeElement.querySelector(
          '.editing-row',
        ),
      ).toBeTruthy();
    });

    it('debe ocultar el buscador y selector durante la edición', () => {
      abrirEdicion();

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('#buscarProductoVenta'),
      ).toBeNull();

      expect(
        fixture.nativeElement.querySelector('#productoVenta'),
      ).toBeNull();

      expect(
        fixture.nativeElement.querySelector(
          '.editing-product-information',
        )?.textContent,
      ).toContain('Martillo de acero');
    });

    it('debe deshabilitar Guardar cambios si no hay modificaciones', () => {
      abrirEdicion();

      fixture.detectChanges();

      const boton = fixture.nativeElement.querySelector(
        '.btn-guardar-producto',
      ) as HTMLButtonElement;

      expect(boton.disabled).toBe(true);
    });

    it('debe habilitar Guardar cambios al modificar el detalle', () => {
      modificarProducto();

      fixture.detectChanges();

      const boton = fixture.nativeElement.querySelector(
        '.btn-guardar-producto',
      ) as HTMLButtonElement;

      expect(boton.disabled).toBe(false);

      expect(boton.textContent).toContain(
        'Guardar cambios',
      );
    });

    it('debe mostrar el subtotal anterior y el nuevo subtotal', () => {
      modificarProducto();

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector(
          '.previous-subtotal',
        )?.textContent,
      ).toContain(component.formatearMoneda(30000));

      expect(
        fixture.nativeElement.querySelector(
          '.product-subtotal-preview',
        )?.textContent,
      ).toContain(component.formatearMoneda(48000));
    });

    it('debe guardar la edición desde la interfaz', () => {
      modificarProducto();

      fixture.detectChanges();

      const formulario = fixture.nativeElement.querySelector(
        '.product-form',
      ) as HTMLFormElement;

      formulario.dispatchEvent(
        new Event('submit', {
          bubbles: true,
          cancelable: true,
        }),
      );

      fixture.detectChanges();

      expect(
        ventaServiceMock.actualizarDetalle,
      ).toHaveBeenCalledTimes(1);

      expect(
        fixture.nativeElement.querySelector(
          '.product-form-panel',
        ),
      ).toBeNull();

      expect(
        fixture.nativeElement.querySelector(
          '.alert-success',
        )?.textContent,
      ).toContain(respuestaActualizarMock.mensaje);
    });
  });
});

describe('Integración de cobros', () => {
  beforeEach(() => {
    fixture.detectChanges();
  });

  function mostrarVentaConfirmada(): void {
    component.venta.set({
      ...ventaMock,
      estado: 'Confirmada',
    });

    fixture.detectChanges();
  }

  it('debe iniciar sin un formulario de cobro abierto', () => {
    expect(component.mostrarFormularioCobro()).toBe(false);
  });

  it('debe iniciar sin un cobro en curso', () => {
    expect(component.isSavingCobro()).toBe(false);
  });

  it('debe iniciar sin operaciones en curso', () => {
    expect(component.operacionEnCurso()).toBe(false);
  });

  it('debe detectar una operación de venta en curso', () => {
    component.isSaving.set(true);

    expect(component.operacionEnCurso()).toBe(true);
  });

  it('debe detectar un cobro en curso', () => {
    component.onGuardadoCobroEnCurso(true);

    expect(component.isSavingCobro()).toBe(true);
    expect(component.operacionEnCurso()).toBe(true);
  });

  it('debe finalizar el estado de guardado del cobro', () => {
    component.onGuardadoCobroEnCurso(true);
    component.onGuardadoCobroEnCurso(false);

    expect(component.isSavingCobro()).toBe(false);
    expect(component.operacionEnCurso()).toBe(false);
  });

  it('debe mantener el bloqueo si existe otra operación en curso', () => {
    component.isSaving.set(true);
    component.onGuardadoCobroEnCurso(true);
    component.onGuardadoCobroEnCurso(false);

    expect(component.operacionEnCurso()).toBe(true);
  });

  it('debe detectar la apertura del formulario de cobro', () => {
    component.onFormularioCobroAbierto(true);

    expect(component.mostrarFormularioCobro()).toBe(true);
  });

  it('debe detectar el cierre del formulario de cobro', () => {
    component.onFormularioCobroAbierto(true);
    component.onFormularioCobroAbierto(false);

    expect(component.mostrarFormularioCobro()).toBe(false);
  });

  it('debe emitir ventaActualizada cuando se registra un cobro', () => {
    const emitSpy = vi.spyOn(
      component.ventaActualizada,
      'emit',
    );

    component.onCobroRegistrado(
      'Cobro registrado correctamente.',
    );

    expect(emitSpy).toHaveBeenCalledWith(
      'Cobro registrado correctamente.',
    );
  });

  it('no debe modificar el total de la venta al recibir un cobro', () => {
    component.onCobroRegistrado(
      'Cobro registrado correctamente.',
    );

    expect(component.totalVenta()).toBe(
      ventaMock.total,
    );
  });

  it('no debe mostrar cobros en una venta borrador', () => {
    expect(
      fixture.debugElement.query(
        By.directive(VentaCobrosComponent),
      ),
    ).toBeNull();
  });

  it('no debe mostrar cobros en una venta anulada', () => {
    component.venta.set({
      ...ventaMock,
      estado: 'Anulada',
    });

    fixture.detectChanges();

    expect(
      fixture.debugElement.query(
        By.directive(VentaCobrosComponent),
      ),
    ).toBeNull();
  });

  it('debe mostrar cobros en una venta confirmada', () => {
    mostrarVentaConfirmada();

    expect(
      fixture.debugElement.query(
        By.directive(VentaCobrosComponent),
      ),
    ).toBeTruthy();
  });

  it('debe transmitir el ID de la venta al componente de cobros', () => {
    mostrarVentaConfirmada();

    const cobros = fixture.debugElement.query(
      By.directive(VentaCobrosComponent),
    ).componentInstance as VentaCobrosComponent;

    expect(cobros.ventaId()).toBe(1);
  });

  it('debe consultar los cobros de la venta confirmada', () => {
    mostrarVentaConfirmada();

    expect(
      pagoVentaServiceMock.getPagosVenta,
    ).toHaveBeenCalledWith(1);
  });

  it('debe permitir consultar cobros sin permiso de registro', () => {
    permisos.set(['VENTAS_VER']);

    mostrarVentaConfirmada();

    expect(
      fixture.debugElement.query(
        By.directive(VentaCobrosComponent),
      ),
    ).toBeTruthy();

    expect(
      pagoVentaServiceMock.getPagosVenta,
    ).toHaveBeenCalledWith(1);
  });

  it('no debe mostrar cobros sin permiso de consulta', () => {
    permisos.set(['COBROS_REGISTRAR']);

    mostrarVentaConfirmada();

    expect(
      fixture.debugElement.query(
        By.directive(VentaCobrosComponent),
      ),
    ).toBeNull();
  });

  it('no debe actualizar la venta durante el registro de un cobro', () => {
    ventaServiceMock.getVentaPorId.mockClear();

    component.onGuardadoCobroEnCurso(true);
    component.cargarVenta();

    expect(
      ventaServiceMock.getVentaPorId,
    ).not.toHaveBeenCalled();
  });

  it('no debe actualizar la venta con el formulario de cobro abierto', () => {
    ventaServiceMock.getVentaPorId.mockClear();

    component.onFormularioCobroAbierto(true);
    component.cargarVenta();

    expect(
      ventaServiceMock.getVentaPorId,
    ).not.toHaveBeenCalled();
  });

  it('no debe cerrar el detalle durante el registro de un cobro', () => {
    const emitSpy = vi.spyOn(
      component.cerrar,
      'emit',
    );

    component.onGuardadoCobroEnCurso(true);
    component.cerrarDetalle();

    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('debe deshabilitar el botón Cerrar durante un cobro', () => {
    component.onGuardadoCobroEnCurso(true);

    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      '.btn-close',
    ) as HTMLButtonElement;

    expect(boton.disabled).toBe(true);
  });

  it('debe deshabilitar Actualizar durante un cobro', () => {
    component.onGuardadoCobroEnCurso(true);

    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      '.btn-refresh',
    ) as HTMLButtonElement;

    expect(boton.disabled).toBe(true);
  });

  it('debe deshabilitar Actualizar con el formulario de cobro abierto', () => {
    component.onFormularioCobroAbierto(true);

    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      '.btn-refresh',
    ) as HTMLButtonElement;

    expect(boton.disabled).toBe(true);
  });

  it('debe habilitar Cerrar después de finalizar el cobro', () => {
    component.onGuardadoCobroEnCurso(true);
    component.onGuardadoCobroEnCurso(false);

    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      '.btn-close',
    ) as HTMLButtonElement;

    expect(boton.disabled).toBe(false);
  });

  it('debe recibir la apertura del formulario desde el componente hijo', () => {
    mostrarVentaConfirmada();

    const cobros = fixture.debugElement.query(
      By.directive(VentaCobrosComponent),
    ).componentInstance as VentaCobrosComponent;

    cobros.abrirFormulario();

    expect(component.mostrarFormularioCobro()).toBe(true);
  });

  it('debe recibir el cierre del formulario desde el componente hijo', () => {
    mostrarVentaConfirmada();

    const cobros = fixture.debugElement.query(
      By.directive(VentaCobrosComponent),
    ).componentInstance as VentaCobrosComponent;

    cobros.abrirFormulario();
    cobros.cerrarFormulario();

    expect(component.mostrarFormularioCobro()).toBe(false);
  });

  it('debe cerrar primero el formulario de cobro al solicitar el cierre del detalle', () => {
    mostrarVentaConfirmada();

    const emitSpy = vi.spyOn(
      component.cerrar,
      'emit',
    );

    const cobros = fixture.debugElement.query(
      By.directive(VentaCobrosComponent),
    ).componentInstance as VentaCobrosComponent;

    cobros.abrirFormulario();

    component.cerrarDetalle();

    expect(cobros.mostrarFormulario()).toBe(false);
    expect(component.mostrarFormularioCobro()).toBe(false);
    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('debe recibir la notificación de cobro registrado desde el componente hijo', () => {
    mostrarVentaConfirmada();

    const emitSpy = vi.spyOn(
      component.ventaActualizada,
      'emit',
    );

    const cobros = fixture.debugElement.query(
      By.directive(VentaCobrosComponent),
    ).componentInstance as VentaCobrosComponent;

    cobros.cobroRegistrado.emit(
      'Cobro registrado correctamente.',
    );

    expect(emitSpy).toHaveBeenCalledWith(
      'Cobro registrado correctamente.',
    );
  });

  it('debe recibir el estado de guardado desde el componente hijo', () => {
    mostrarVentaConfirmada();

    const cobros = fixture.debugElement.query(
      By.directive(VentaCobrosComponent),
    ).componentInstance as VentaCobrosComponent;

    cobros.guardadoEnCurso.emit(true);

    expect(component.operacionEnCurso()).toBe(true);

    cobros.guardadoEnCurso.emit(false);

    expect(component.operacionEnCurso()).toBe(false);
  });
});
  describe('Anulación de ventas', () => {
  const respuestaAnulacion = {
    mensaje: 'Venta anulada correctamente.',
    ventaId: 1,
    estado: 'Anulada' as const,
  };

  beforeEach(() => {
    ventaServiceMock.anularVenta.mockReturnValue(
      of(respuestaAnulacion),
    );

    fixture.detectChanges();
  });

  it('debe iniciar sin una anulación pendiente', () => {
    expect(component.mostrarConfirmacionAnulacion()).toBe(false);
    expect(component.puedeAnularVenta()).toBe(false);
  });

  it('debe permitir solicitar la anulación de una venta borrador', () => {
    expect(component.puedeSolicitarAnulacionVenta()).toBe(true);
  });

  it('debe abrir el panel de anulación', () => {
    component.solicitarAnulacionVenta();

    expect(component.mostrarConfirmacionAnulacion()).toBe(true);
    expect(component.puedeAnularVenta()).toBe(true);
  });

  it('no debe anular inmediatamente al solicitar confirmación', () => {
    component.solicitarAnulacionVenta();

    expect(
      ventaServiceMock.anularVenta,
    ).not.toHaveBeenCalled();
  });

  it('no debe anular sin una confirmación pendiente', () => {
    component.anularVenta();

    expect(
      ventaServiceMock.anularVenta,
    ).not.toHaveBeenCalled();
  });

  it('debe cancelar la confirmación de anulación', () => {
    component.solicitarAnulacionVenta();
    component.cancelarAnulacionVenta();

    expect(component.mostrarConfirmacionAnulacion()).toBe(false);
    expect(component.puedeAnularVenta()).toBe(false);
  });

  it('debe conservar el estado borrador al cancelar', () => {
    component.solicitarAnulacionVenta();
    component.cancelarAnulacionVenta();

    expect(component.esBorrador()).toBe(true);

    expect(
      ventaServiceMock.anularVenta,
    ).not.toHaveBeenCalled();
  });

  it.each(['Confirmada', 'Anulada'] as const)(
    'no debe permitir anular una venta en estado %s',
    estado => {
      component.venta.set({
        ...ventaMock,
        estado,
      });

      component.solicitarAnulacionVenta();

      expect(component.puedeSolicitarAnulacionVenta()).toBe(false);
      expect(component.mostrarConfirmacionAnulacion()).toBe(false);
    },
  );

  it('debe permitir anular una venta sin productos', () => {
    component.venta.set({
      ...ventaMock,
      detalles: [],
      total: 0,
    });

    component.solicitarAnulacionVenta();

    expect(component.mostrarConfirmacionAnulacion()).toBe(true);
    expect(component.puedeAnularVenta()).toBe(true);
  });

  it('no debe permitir anular sin permiso de gestión', () => {
    permisos.set(['VENTAS_VER']);

    component.solicitarAnulacionVenta();

    expect(component.puedeSolicitarAnulacionVenta()).toBe(false);
    expect(component.mostrarConfirmacionAnulacion()).toBe(false);
  });

  it('no debe permitir anular sin permiso de consulta', () => {
    permisos.set(['VENTAS_GESTIONAR']);

    component.solicitarAnulacionVenta();

    expect(component.mostrarConfirmacionAnulacion()).toBe(false);
  });

  it('no debe permitir anular durante la carga', () => {
    component.isLoading.set(true);

    component.solicitarAnulacionVenta();

    expect(component.mostrarConfirmacionAnulacion()).toBe(false);
  });

  it('no debe permitir anular durante el guardado', () => {
    component.isSaving.set(true);

    component.solicitarAnulacionVenta();

    expect(component.mostrarConfirmacionAnulacion()).toBe(false);
  });

  it('no debe permitir anular si existe un error de carga', () => {
    component.errorCarga.set(true);

    component.solicitarAnulacionVenta();

    expect(component.mostrarConfirmacionAnulacion()).toBe(false);
  });

  it('no debe permitir anular con el formulario de productos abierto', () => {
    component.mostrarFormularioProducto.set(true);

    component.solicitarAnulacionVenta();

    expect(component.mostrarConfirmacionAnulacion()).toBe(false);
  });

  it('no debe permitir anular con una eliminación pendiente', () => {
    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    component.solicitarAnulacionVenta();

    expect(component.mostrarConfirmacionAnulacion()).toBe(false);
  });

  it('no debe permitir anular con una confirmación de venta pendiente', () => {
    component.solicitarConfirmacionVenta();

    component.solicitarAnulacionVenta();

    expect(component.mostrarConfirmacionAnulacion()).toBe(false);
  });

  it('no debe permitir agregar productos durante la anulación', () => {
    component.solicitarAnulacionVenta();

    component.abrirFormularioProducto();

    expect(component.mostrarFormularioProducto()).toBe(false);
  });

  it('no debe permitir editar productos durante la anulación', () => {
    component.solicitarAnulacionVenta();

    component.abrirEdicionProducto(
      ventaMock.detalles[0],
    );

    expect(component.mostrarFormularioProducto()).toBe(false);
  });

  it('no debe permitir eliminar productos durante la anulación', () => {
    component.solicitarAnulacionVenta();

    component.solicitarEliminarProducto(
      ventaMock.detalles[0],
    );

    expect(component.detalleEliminandoId()).toBeNull();
  });

  it('no debe permitir confirmar la venta durante la anulación', () => {
    component.solicitarAnulacionVenta();

    component.solicitarConfirmacionVenta();

    expect(component.mostrarConfirmacionVenta()).toBe(false);
  });

  it('no debe recargar la venta durante la anulación', () => {
    ventaServiceMock.getVentaPorId.mockClear();

    component.solicitarAnulacionVenta();
    component.cargarVenta();

    expect(
      ventaServiceMock.getVentaPorId,
    ).not.toHaveBeenCalled();
  });

  it('debe llamar al servicio con el ID correcto', () => {
    component.solicitarAnulacionVenta();
    component.anularVenta();

    expect(
      ventaServiceMock.anularVenta,
    ).toHaveBeenCalledWith(1);
  });

  it('debe actualizar el estado de la venta a Anulada', () => {
    component.solicitarAnulacionVenta();
    component.anularVenta();

    expect(component.venta()?.estado).toBe('Anulada');
    expect(component.esAnulada()).toBe(true);
    expect(component.esBorrador()).toBe(false);
  });

  it('debe conservar los productos de la venta anulada', () => {
    component.solicitarAnulacionVenta();
    component.anularVenta();

    expect(component.venta()?.detalles).toEqual(
      ventaMock.detalles,
    );
  });

  it('debe conservar el total de la venta anulada', () => {
    component.solicitarAnulacionVenta();
    component.anularVenta();

    expect(component.totalVenta()).toBe(
      ventaMock.total,
    );
  });

  it('debe cerrar el panel después de anular', () => {
    component.solicitarAnulacionVenta();
    component.anularVenta();

    expect(component.mostrarConfirmacionAnulacion()).toBe(false);
  });

  it('debe mostrar el mensaje de anulación exitosa', () => {
    component.solicitarAnulacionVenta();
    component.anularVenta();

    expect(component.successMessage()).toBe(
      respuestaAnulacion.mensaje,
    );
  });

  it('debe emitir el evento ventaActualizada', () => {
    const emitSpy = vi.spyOn(
      component.ventaActualizada,
      'emit',
    );

    component.solicitarAnulacionVenta();
    component.anularVenta();

    expect(emitSpy).toHaveBeenCalledWith(
      respuestaAnulacion.mensaje,
    );
  });

  it('debe finalizar el estado de guardado', () => {
    component.solicitarAnulacionVenta();
    component.anularVenta();

    expect(component.isSaving()).toBe(false);
  });

  it('no debe permitir modificar una venta anulada', () => {
    component.solicitarAnulacionVenta();
    component.anularVenta();

    expect(component.puedeModificarVenta()).toBe(false);
  });

  it('no debe permitir confirmar una venta anulada', () => {
    component.solicitarAnulacionVenta();
    component.anularVenta();

    expect(component.puedeSolicitarConfirmacionVenta()).toBe(false);
  });

  it('no debe permitir cobrar una venta anulada', () => {
    component.solicitarAnulacionVenta();
    component.anularVenta();

    expect(component.puedeCobrarVenta()).toBe(false);
  });

  it('no debe permitir anular nuevamente una venta anulada', () => {
    component.solicitarAnulacionVenta();
    component.anularVenta();

    component.solicitarAnulacionVenta();
    component.anularVenta();

    expect(
      ventaServiceMock.anularVenta,
    ).toHaveBeenCalledTimes(1);
  });

  it('debe bloquear solicitudes duplicadas durante la anulación', () => {
    const solicitud = new Subject<
      typeof respuestaAnulacion
    >();

    ventaServiceMock.anularVenta.mockReturnValue(
      solicitud.asObservable(),
    );

    component.solicitarAnulacionVenta();
    component.anularVenta();
    component.anularVenta();

    expect(component.isSaving()).toBe(true);

    expect(
      ventaServiceMock.anularVenta,
    ).toHaveBeenCalledTimes(1);

    solicitud.next(respuestaAnulacion);
    solicitud.complete();

    expect(component.isSaving()).toBe(false);
  });

  it('no debe permitir cancelar mientras se anula la venta', () => {
    const solicitud = new Subject<
      typeof respuestaAnulacion
    >();

    ventaServiceMock.anularVenta.mockReturnValue(
      solicitud.asObservable(),
    );

    component.solicitarAnulacionVenta();
    component.anularVenta();
    component.cancelarAnulacionVenta();

    expect(component.mostrarConfirmacionAnulacion()).toBe(true);

    solicitud.next(respuestaAnulacion);
    solicitud.complete();

    expect(component.mostrarConfirmacionAnulacion()).toBe(false);
  });

  it('no debe permitir cerrar el detalle durante la anulación', () => {
    const emitSpy = vi.spyOn(
      component.cerrar,
      'emit',
    );

    const solicitud = new Subject<
      typeof respuestaAnulacion
    >();

    ventaServiceMock.anularVenta.mockReturnValue(
      solicitud.asObservable(),
    );

    component.solicitarAnulacionVenta();
    component.anularVenta();
    component.cerrarDetalle();

    expect(emitSpy).not.toHaveBeenCalled();

    solicitud.next(respuestaAnulacion);
    solicitud.complete();
  });

  it('debe cancelar primero la anulación al cerrar el detalle', () => {
    const emitSpy = vi.spyOn(
      component.cerrar,
      'emit',
    );

    component.solicitarAnulacionVenta();
    component.cerrarDetalle();

    expect(component.mostrarConfirmacionAnulacion()).toBe(false);
    expect(emitSpy).not.toHaveBeenCalled();
  });

  it.each([
    [0, 'No se pudo establecer conexión con el servidor.'],
    [401, 'Tu sesión ha expirado.'],
    [403, 'No tenés permisos para realizar esta operación.'],
    [404, 'No se encontró la información solicitada.'],
    [429, 'Demasiadas solicitudes. Intentá nuevamente más tarde.'],
    [500, 'Ocurrió un error interno en el servidor.'],
    [503, 'No se pudo anular la venta.'],
  ] as const)(
    'debe manejar un error HTTP %s durante la anulación',
    (status, mensaje) => {
      ventaServiceMock.anularVenta.mockReturnValue(
        throwError(() =>
          new HttpErrorResponse({ status }),
        ),
      );

      component.solicitarAnulacionVenta();
      component.anularVenta();

      expect(component.errorMessage()).toBe(mensaje);
      expect(component.isSaving()).toBe(false);
      expect(component.esBorrador()).toBe(true);
      expect(component.mostrarConfirmacionAnulacion()).toBe(true);
    },
  );

  it.each([400, 409])(
    'debe mostrar el mensaje del servidor ante un error %s',
    status => {
      const mensaje = 'No se puede anular la venta.';

      ventaServiceMock.anularVenta.mockReturnValue(
        throwError(() =>
          new HttpErrorResponse({
            status,
            error: mensaje,
          }),
        ),
      );

      component.solicitarAnulacionVenta();
      component.anularVenta();

      expect(component.errorMessage()).toBe(mensaje);
      expect(component.esBorrador()).toBe(true);
    },
  );

  it('no debe emitir ventaActualizada si falla la anulación', () => {
    const emitSpy = vi.spyOn(
      component.ventaActualizada,
      'emit',
    );

    ventaServiceMock.anularVenta.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({ status: 500 }),
      ),
    );

    component.solicitarAnulacionVenta();
    component.anularVenta();

    expect(emitSpy).not.toHaveBeenCalled();
  });

  it('debe permitir reintentar una anulación fallida', () => {
    ventaServiceMock.anularVenta.mockReturnValueOnce(
      throwError(() =>
        new HttpErrorResponse({ status: 500 }),
      ),
    );

    component.solicitarAnulacionVenta();
    component.anularVenta();

    expect(component.esBorrador()).toBe(true);

    component.anularVenta();

    expect(component.esAnulada()).toBe(true);
    expect(component.errorMessage()).toBe('');
  });

  it('debe mostrar el botón Anular venta', () => {
    const boton = fixture.nativeElement.querySelector(
      '.btn-anular-venta',
    ) as HTMLButtonElement;

    expect(boton).toBeTruthy();
    expect(boton.disabled).toBe(false);
  });

  it.each(['Confirmada', 'Anulada'] as const)(
    'debe ocultar el botón Anular venta en estado %s',
    estado => {
      component.venta.set({
        ...ventaMock,
        estado,
      });

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector(
          '.btn-anular-venta',
        ),
      ).toBeNull();
    },
  );

  it('debe ocultar el botón Anular venta sin permiso de gestión', () => {
    permisos.set(['VENTAS_VER']);

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        '.btn-anular-venta',
      ),
    ).toBeNull();
  });

  it('debe habilitar Anular venta cuando no existen productos', () => {
    component.venta.set({
      ...ventaMock,
      detalles: [],
      total: 0,
    });

    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      '.btn-anular-venta',
    ) as HTMLButtonElement;

    expect(boton.disabled).toBe(false);
  });

  it('debe abrir la anulación desde la interfaz', () => {
    const boton = fixture.nativeElement.querySelector(
      '.btn-anular-venta',
    ) as HTMLButtonElement;

    boton.click();

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        '.sale-cancellation',
      ),
    ).toBeTruthy();

    expect(boton.disabled).toBe(true);
  });

  it('debe anular la venta desde la interfaz', () => {
    component.solicitarAnulacionVenta();

    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      '.btn-confirmar-anulacion',
    ) as HTMLButtonElement;

    boton.click();

    fixture.detectChanges();

    expect(component.esAnulada()).toBe(true);

    expect(
      fixture.nativeElement.querySelector(
        '.sale-cancellation',
      ),
    ).toBeNull();

    expect(
      fixture.nativeElement.querySelector(
        '.btn-anular-venta',
      ),
    ).toBeNull();

    expect(
      fixture.nativeElement.querySelector(
        '.btn-confirmar-venta',
      ),
    ).toBeNull();
  });
});
});
