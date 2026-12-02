import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, of, Subject, throwError } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';

import { ProductoDetalleComponent } from './producto-detalle.component';
import { ProductoService } from '../../../core/services/producto.service';
import { Producto } from '../../../models/producto.model';

describe('ProductoDetalleComponent', () => {
  let component: ProductoDetalleComponent;
  let fixture: ComponentFixture<ProductoDetalleComponent>;

  const productoMock: Producto = {
    id: 32,
    nombre: 'Amoladora angular Makita',
    descripcion: 'Amoladora angular de 115 mm',
    codigoSku: 'HER-AMO-001',
    precio: 95000.50,
    stock: 10,
    stockMinimo: 5,
    fechaCreacion: '2026-11-28T18:55:47.4874548',
    activo: true,
    categoriaId: 1043,
    unidadMedidaId: 1,
    marcaId: 5,
    categoria: {
      id: 1043,
      nombre: 'Amoladoras'
    },
    unidadMedida: {
      id: 1,
      nombre: 'Unidad',
      abreviatura: 'un',
      permiteFracciones: false
    },
    marca: {
      id: 5,
      nombre: 'Makita',
      descripcion: 'Herramientas eléctricas'
    }
  };

  const productoServiceMock = {
    obtenerProductoPorId: vi.fn(
      (id: number): Observable<Producto> => of(productoMock)
    )
  };

  beforeEach(async () => {
    productoServiceMock.obtenerProductoPorId.mockReset();

    productoServiceMock.obtenerProductoPorId.mockReturnValue(
      of(productoMock)
    );

    await TestBed.configureTestingModule({
      imports: [ProductoDetalleComponent],
      providers: [
        {
          provide: ProductoService,
          useValue: productoServiceMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ProductoDetalleComponent);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('productoId', 32);
  });

  it('debe crear el componente y cargar el producto solicitado', () => {
    fixture.detectChanges();

    expect(component).toBeTruthy();

    expect(
      productoServiceMock.obtenerProductoPorId
    ).toHaveBeenCalledWith(32);

    expect(component.producto()).toEqual(productoMock);
    expect(component.cargando()).toBe(false);
    expect(component.error()).toBeNull();
  });

  it('debe mostrar el estado de carga mientras espera la respuesta', () => {
    const respuesta = new Subject<Producto>();

    productoServiceMock.obtenerProductoPorId.mockReturnValue(
      respuesta.asObservable()
    );

    fixture.detectChanges();

    expect(component.cargando()).toBe(true);
    expect(component.producto()).toBeNull();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(
      elemento.querySelector('.detalle-loading')
    ).not.toBeNull();

    component.cargarProducto();

    expect(
      productoServiceMock.obtenerProductoPorId
    ).toHaveBeenCalledTimes(1);

    respuesta.next(productoMock);
    respuesta.complete();

    fixture.detectChanges();

    expect(component.cargando()).toBe(false);
    expect(component.producto()).toEqual(productoMock);
  });

  it('debe mostrar los nombres reales de las clasificaciones', () => {
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;
    const contenido = elemento.textContent ?? '';

    expect(contenido).toContain('Amoladoras');
    expect(contenido).toContain('Makita');
    expect(contenido).toContain('Unidad');
    expect(contenido).toContain('(un)');
    expect(contenido).toContain(
      'Solo permite cantidades enteras'
    );
  });

  it('debe mostrar los identificadores cuando no recibe las relaciones', () => {
    productoServiceMock.obtenerProductoPorId.mockReturnValue(
      of({
        ...productoMock,
        categoria: null,
        marca: null,
        unidadMedida: null
      })
    );

    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;
    const contenido = elemento.textContent ?? '';

    expect(contenido).toContain('ID: 1043');
    expect(contenido).toContain('ID: 5');
    expect(contenido).toContain('ID: 1');
  });

  it('debe informar cuando el producto no tiene clasificaciones asignadas', () => {
    productoServiceMock.obtenerProductoPorId.mockReturnValue(
      of({
        ...productoMock,
        categoriaId: null,
        marcaId: null,
        unidadMedidaId: null,
        categoria: null,
        marca: null,
        unidadMedida: null
      })
    );

    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;
    const contenido = elemento.textContent ?? '';

    expect(contenido).toContain('Sin categoría');
    expect(contenido).toContain('Sin marca');
    expect(contenido).toContain('Sin unidad de medida');
  });

  it.each([
    [0, 'No se pudo establecer conexión con el servidor.'],
    [401, 'Tu sesión no es válida o ha expirado.'],
    [403, 'No tenés permisos para consultar este producto.'],
    [404, 'El producto solicitado no existe.'],
    [500, 'No se pudo cargar el detalle del producto.']
  ])(
    'debe manejar correctamente el error HTTP %s',
    (status, mensaje) => {
      productoServiceMock.obtenerProductoPorId.mockReturnValue(
        throwError(
          () => new HttpErrorResponse({
            status
          })
        )
      );

      fixture.detectChanges();

      expect(component.error()).toBe(mensaje);
      expect(component.producto()).toBeNull();
      expect(component.cargando()).toBe(false);

      const elemento = fixture.nativeElement as HTMLElement;

      expect(
        elemento.querySelector('.detalle-error')
      ).not.toBeNull();
    }
  );

  it('debe permitir reintentar la consulta después de un error', () => {
    productoServiceMock.obtenerProductoPorId.mockReturnValueOnce(
      throwError(
        () => new HttpErrorResponse({
          status: 500
        })
      )
    );

    fixture.detectChanges();

    expect(component.error()).not.toBeNull();

    component.reintentar();

    fixture.detectChanges();

    expect(
      productoServiceMock.obtenerProductoPorId
    ).toHaveBeenCalledTimes(2);

    expect(component.producto()).toEqual(productoMock);
    expect(component.error()).toBeNull();
    expect(component.cargando()).toBe(false);
  });

  it('debe identificar correctamente los productos con stock bajo', () => {
    expect(
      component.tieneStockBajo(productoMock)
    ).toBe(false);

    expect(
      component.tieneStockBajo({
        ...productoMock,
        stock: 5
      })
    ).toBe(true);

    expect(
      component.tieneStockBajo({
        ...productoMock,
        stock: 0
      })
    ).toBe(true);

    expect(
      component.tieneStockBajo({
        ...productoMock,
        stock: 0,
        activo: false
      })
    ).toBe(false);

    expect(
      component.tieneStockBajo({
        ...productoMock,
        stock: 0,
        stockMinimo: 0
      })
    ).toBe(false);
  });
});