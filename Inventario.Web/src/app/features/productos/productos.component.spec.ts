import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';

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
});