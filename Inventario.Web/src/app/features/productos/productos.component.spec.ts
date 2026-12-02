import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { ProductosComponent } from './productos.component';
import { AuthService } from '../../core/services/auth.service';
import { ProductoService } from '../../core/services/producto.service';
import { Permisos } from '../../core/constants/permisos.constants';
import { Producto } from '../../models/producto.model';

describe('ProductosComponent', () => {
  let component: ProductosComponent;
  let fixture: ComponentFixture<ProductosComponent>;

  const permisosMock = signal<readonly string[]>([]);

  const authServiceMock = {
    hasPermission: vi.fn((codigo: string): boolean =>
      permisosMock().includes(codigo)
    )
  };

  const productoServiceMock = {
    obtenerProductos: vi.fn(() => of<Producto[]>([]))
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    permisosMock.set([
      Permisos.ProductosVer,
      Permisos.ProductosGestionar
    ]);

    await TestBed.configureTestingModule({
      imports: [ProductosComponent],
      providers: [
        {
          provide: AuthService,
          useValue: authServiceMock
        },
        {
          provide: ProductoService,
          useValue: productoServiceMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductosComponent);
    component = fixture.componentInstance;
  });

  it('debe crear el componente', () => {
    fixture.detectChanges();

    expect(component).toBeTruthy();
  });

  it('debe cargar los productos al inicializarse', () => {
    fixture.detectChanges();

    expect(
      productoServiceMock.obtenerProductos
    ).toHaveBeenCalledTimes(1);

    expect(component.cargando()).toBe(false);
    expect(component.error()).toBeNull();
  });

  it('debe mostrar el botón Nuevo producto cuando tiene permiso de gestión', () => {
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    const boton = elemento.querySelector<HTMLButtonElement>(
      '.header-actions .btn-primary'
    );

    expect(component.puedeGestionarProductos()).toBe(true);
    expect(boton).not.toBeNull();
    expect(boton?.textContent).toContain('Nuevo producto');
    expect(boton?.disabled).toBe(false);
  });

  it('debe ocultar el botón Nuevo producto para usuarios de solo consulta', () => {
    permisosMock.set([
      Permisos.ProductosVer
    ]);

    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    const boton = elemento.querySelector(
      '.header-actions .btn-primary'
    );

    expect(component.puedeGestionarProductos()).toBe(false);
    expect(boton).toBeNull();

    expect(
      productoServiceMock.obtenerProductos
    ).toHaveBeenCalledTimes(1);
  });

  it('debe permitir abrir el formulario cuando tiene permiso de gestión', () => {
    const dialogo = {
      open: false,
      showModal: vi.fn()
    } as unknown as HTMLDialogElement;

    component.abrirFormulario(dialogo);

    expect(dialogo.showModal).toHaveBeenCalledTimes(1);
    expect(component.formularioAbierto()).toBe(true);
  });

  it('debe impedir abrir el formulario sin permiso de gestión', () => {
    permisosMock.set([
      Permisos.ProductosVer
    ]);

    const dialogo = {
      open: false,
      showModal: vi.fn()
    } as unknown as HTMLDialogElement;

    component.abrirFormulario(dialogo);

    expect(dialogo.showModal).not.toHaveBeenCalled();
    expect(component.formularioAbierto()).toBe(false);
  });
  describe('Protección de cambios sin guardar', () => {
  const simularFormulario = (
    guardando: boolean,
    cambios: boolean
  ): void => {
    vi.spyOn(component, 'formularioProducto').mockReturnValue({
      guardando: () => guardando,
      tieneCambiosSinGuardar: () => cambios
    } as ReturnType<typeof component.formularioProducto>);
  };

  const crearDialogo = (): HTMLDialogElement => {
    return {
      open: true,
      close: vi.fn()
    } as unknown as HTMLDialogElement;
  };

  beforeEach(() => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('debe cerrar el formulario sin solicitar confirmacion cuando no hay cambios', () => {
    simularFormulario(false, false);

    const dialogo = crearDialogo();

    component.cerrarFormulario(dialogo);

    expect(window.confirm).not.toHaveBeenCalled();
    expect(dialogo.close).toHaveBeenCalledTimes(1);
  });

  it('debe conservar el formulario cuando el usuario cancela la confirmacion', () => {
    simularFormulario(false, true);

    vi.mocked(window.confirm).mockReturnValue(false);

    const dialogo = crearDialogo();

    component.cerrarFormulario(dialogo);

    expect(window.confirm).toHaveBeenCalledTimes(1);
    expect(dialogo.close).not.toHaveBeenCalled();
  });

  it('debe cerrar el formulario cuando el usuario confirma el descarte', () => {
    simularFormulario(false, true);

    const dialogo = crearDialogo();

    component.cerrarFormulario(dialogo);

    expect(window.confirm).toHaveBeenCalledTimes(1);
    expect(dialogo.close).toHaveBeenCalledTimes(1);
  });

  it('debe impedir el cierre mientras se guarda un producto', () => {
    simularFormulario(true, true);

    const dialogo = crearDialogo();

    component.cerrarFormulario(dialogo);

    expect(window.confirm).not.toHaveBeenCalled();
    expect(dialogo.close).not.toHaveBeenCalled();
  });

  it('debe solicitar confirmacion al intentar cerrar mediante Escape', () => {
    simularFormulario(false, true);

    vi.mocked(window.confirm).mockReturnValue(false);

    const dialogo = crearDialogo();

    const evento = new Event('cancel', {
      cancelable: true
    });

    component.alCancelarFormulario(evento, dialogo);

    expect(evento.defaultPrevented).toBe(true);
    expect(window.confirm).toHaveBeenCalledTimes(1);
    expect(dialogo.close).not.toHaveBeenCalled();
  });
});
  describe('Ventana de detalle del producto', () => {
    const producto = {
      id: 32
    } as Producto;

    const crearDialogo = (
      abierto: boolean = false
    ): HTMLDialogElement => {
      return {
        open: abierto,
        showModal: vi.fn(),
        close: vi.fn()
      } as unknown as HTMLDialogElement;
    };

    it('debe iniciar sin un producto seleccionado para el detalle', () => {
      expect(component.productoDetalleId()).toBeNull();
    });

    it('debe abrir la ventana de detalle y seleccionar el producto', () => {
      const dialogo = crearDialogo();

      component.abrirDetalle(producto, dialogo);

      expect(dialogo.showModal).toHaveBeenCalledTimes(1);
      expect(component.productoDetalleId()).toBe(32);
    });

    it('debe permitir consultar el detalle a usuarios de solo consulta', () => {
      permisosMock.set([
        Permisos.ProductosVer
      ]);

      const dialogo = crearDialogo();

      component.abrirDetalle(producto, dialogo);

      expect(component.puedeGestionarProductos()).toBe(false);
      expect(dialogo.showModal).toHaveBeenCalledTimes(1);
      expect(component.productoDetalleId()).toBe(32);
    });

    it('debe impedir abrir otra ventana cuando el detalle ya esta abierto', () => {
      component.productoDetalleId.set(15);

      const dialogo = crearDialogo(true);

      component.abrirDetalle(producto, dialogo);

      expect(dialogo.showModal).not.toHaveBeenCalled();
      expect(component.productoDetalleId()).toBe(15);
    });

    it('debe cerrar la ventana de detalle', () => {
      const dialogo = crearDialogo(true);

      component.cerrarDetalle(dialogo);

      expect(dialogo.close).toHaveBeenCalledTimes(1);
    });

    it('debe limpiar el producto seleccionado cuando se cierra la ventana', () => {
      component.productoDetalleId.set(32);

      const dialogo = crearDialogo(false);

      component.alCerrarDetalle(dialogo);

      expect(component.productoDetalleId()).toBeNull();
    });

    it('debe conservar el producto seleccionado si la ventana sigue abierta', () => {
      component.productoDetalleId.set(32);

      const dialogo = crearDialogo(true);

      component.alCerrarDetalle(dialogo);

      expect(component.productoDetalleId()).toBe(32);
    });
  });
});