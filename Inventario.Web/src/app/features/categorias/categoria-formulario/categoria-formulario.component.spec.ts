import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CategoriaFormularioComponent } from './categoria-formulario.component';
import { CategoriaService } from '../../../core/services/categoria.service';
import { Categoria } from '../../../models/categoria.model';

describe('CategoriaFormularioComponent', () => {
  let component: CategoriaFormularioComponent;
  let fixture: ComponentFixture<CategoriaFormularioComponent>;

  const categoriaServiceMock = {
    crearCategoria: vi.fn(),
    actualizarCategoria: vi.fn()
  };

  const categoriaPrincipal: Categoria = {
    id: 1,
    nombre: 'Herramientas',
    descripcion: 'Herramientas generales',
    categoriaPadreId: null
  };

  const subcategoria: Categoria = {
    id: 2,
    nombre: 'Herramientas eléctricas',
    descripcion: 'Herramientas eléctricas',
    categoriaPadreId: 1
  };

  const otraCategoria: Categoria = {
    id: 3,
    nombre: 'Pinturas',
    descripcion: 'Productos de pintura',
    categoriaPadreId: null
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    categoriaServiceMock.crearCategoria.mockReturnValue(
      of(categoriaPrincipal)
    );

    categoriaServiceMock.actualizarCategoria.mockReturnValue(
      of(undefined)
    );

    await TestBed.configureTestingModule({
      imports: [CategoriaFormularioComponent],
      providers: [
        {
          provide: CategoriaService,
          useValue: categoriaServiceMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(
      CategoriaFormularioComponent
    );

    component = fixture.componentInstance;

    fixture.componentRef.setInput('categorias', [
      categoriaPrincipal,
      subcategoria,
      otraCategoria
    ]);

    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('debería crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debería iniciar en modo creación', () => {
    expect(component.modoEdicion()).toBe(false);
  });

  it('debería iniciar con el formulario vacío', () => {
    expect(component.formulario.getRawValue()).toEqual({
      nombre: '',
      descripcion: '',
      categoriaPadreId: null
    });
  });

  it('debería validar el nombre obligatorio', () => {
    component.guardar();

    expect(component.formulario.invalid).toBe(true);
    expect(categoriaServiceMock.crearCategoria)
      .not.toHaveBeenCalled();
  });

  it('debería rechazar nombres con espacios vacíos', () => {
    component.formulario.controls.nombre.setValue('   ');

    component.guardar();

    expect(component.formulario.invalid).toBe(true);
    expect(categoriaServiceMock.crearCategoria)
      .not.toHaveBeenCalled();
  });

  it('debería crear una categoría principal', () => {
    component.formulario.setValue({
      nombre: 'Herramientas',
      descripcion: 'Herramientas generales',
      categoriaPadreId: null
    });

    component.guardar();

    expect(categoriaServiceMock.crearCategoria)
      .toHaveBeenCalledWith({
        nombre: 'Herramientas',
        descripcion: 'Herramientas generales',
        categoriaPadreId: null
      });
  });

  it('debería crear una subcategoría', () => {
    component.formulario.setValue({
      nombre: 'Taladros',
      descripcion: 'Taladros eléctricos',
      categoriaPadreId: 1
    });

    component.guardar();

    expect(categoriaServiceMock.crearCategoria)
      .toHaveBeenCalledWith({
        nombre: 'Taladros',
        descripcion: 'Taladros eléctricos',
        categoriaPadreId: 1
      });
  });

  it('debería eliminar espacios innecesarios de los datos', () => {
    component.formulario.setValue({
      nombre: '  Herramientas  ',
      descripcion: '  Descripción  ',
      categoriaPadreId: null
    });

    component.guardar();

    expect(categoriaServiceMock.crearCategoria)
      .toHaveBeenCalledWith({
        nombre: 'Herramientas',
        descripcion: 'Descripción',
        categoriaPadreId: null
      });
  });

  it('debería emitir la categoría creada', () => {
    const emitSpy = vi.spyOn(
      component.categoriaCreada,
      'emit'
    );

    component.formulario.controls.nombre.setValue(
      'Herramientas'
    );

    component.guardar();

    expect(emitSpy)
      .toHaveBeenCalledWith(categoriaPrincipal);
  });

  it('debería impedir envíos duplicados', () => {
    const respuesta = new Subject<Categoria>();

    categoriaServiceMock.crearCategoria.mockReturnValue(
      respuesta.asObservable()
    );

    component.formulario.controls.nombre.setValue(
      'Herramientas'
    );

    component.guardar();
    component.guardar();

    expect(categoriaServiceMock.crearCategoria)
      .toHaveBeenCalledTimes(1);

    expect(component.guardando()).toBe(true);
    expect(component.formulario.disabled).toBe(true);

    respuesta.next(categoriaPrincipal);
    respuesta.complete();

    expect(component.guardando()).toBe(false);
    expect(component.formulario.enabled).toBe(true);
  });

  it('debería cargar los datos en modo edición', async () => {
    fixture.componentRef.setInput(
      'categoriaEditar',
      categoriaPrincipal
    );

    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.modoEdicion()).toBe(true);

    expect(component.formulario.getRawValue()).toEqual({
      nombre: categoriaPrincipal.nombre,
      descripcion: categoriaPrincipal.descripcion,
      categoriaPadreId: null
    });
  });

  it('debería excluir la categoría actual y sus descendientes', async () => {
    fixture.componentRef.setInput(
      'categoriaEditar',
      categoriaPrincipal
    );

    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.categoriasPadreDisponibles())
      .toEqual([otraCategoria]);
  });

  it('debería rechazar una categoría padre inválida', async () => {
    fixture.componentRef.setInput(
      'categoriaEditar',
      categoriaPrincipal
    );

    fixture.detectChanges();
    await fixture.whenStable();

    component.formulario.controls.categoriaPadreId
      .setValue(2);

    component.guardar();

    expect(component.error()).toBe(
      'La categoría padre seleccionada no es válida.'
    );

    expect(categoriaServiceMock.actualizarCategoria)
      .not.toHaveBeenCalled();
  });

  it('debería actualizar una categoría existente', async () => {
    fixture.componentRef.setInput(
      'categoriaEditar',
      categoriaPrincipal
    );

    fixture.detectChanges();
    await fixture.whenStable();

    component.formulario.controls.nombre.setValue(
      'Herramientas profesionales'
    );

    component.guardar();

    expect(categoriaServiceMock.actualizarCategoria)
      .toHaveBeenCalledWith(1, {
        nombre: 'Herramientas profesionales',
        descripcion: 'Herramientas generales',
        categoriaPadreId: null
      });
  });

  it('debería emitir la categoría actualizada', async () => {
    fixture.componentRef.setInput(
      'categoriaEditar',
      categoriaPrincipal
    );

    fixture.detectChanges();
    await fixture.whenStable();

    const emitSpy = vi.spyOn(
      component.categoriaActualizada,
      'emit'
    );

    component.formulario.controls.nombre.setValue(
      'Herramientas profesionales'
    );

    component.guardar();

    expect(emitSpy).toHaveBeenCalledWith({
      id: 1,
      nombre: 'Herramientas profesionales',
      descripcion: 'Herramientas generales',
      categoriaPadreId: null
    });
  });

  it('debería mostrar el error de categoría duplicada', () => {
    categoriaServiceMock.crearCategoria.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 409,
          error: 'Ya existe una categoría con ese nombre.'
        })
      )
    );

    component.formulario.controls.nombre.setValue(
      'Herramientas'
    );

    component.guardar();

    expect(component.error()).toBe(
      'Ya existe una categoría con ese nombre.'
    );

    expect(component.guardando()).toBe(false);
    expect(component.formulario.enabled).toBe(true);
  });

  it('debería manejar errores de permisos', () => {
    categoriaServiceMock.crearCategoria.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 403
        })
      )
    );

    component.formulario.controls.nombre.setValue(
      'Herramientas'
    );

    component.guardar();

    expect(component.error()).toBe(
      'No tienes permisos para gestionar categorías.'
    );
  });

  it('debería manejar errores de conexión', () => {
    categoriaServiceMock.crearCategoria.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 0
        })
      )
    );

    component.formulario.controls.nombre.setValue(
      'Herramientas'
    );

    component.guardar();

    expect(component.error()).toBe(
      'No se pudo establecer conexión con el servidor.'
    );
  });

  it('debería permitir cancelar un formulario sin cambios', () => {
    const emitSpy = vi.spyOn(
      component.cerrarFormulario,
      'emit'
    );

    component.cancelar();

    expect(emitSpy).toHaveBeenCalledOnce();
  });

  it('debería impedir cerrar el formulario si se rechaza la confirmación', () => {
    const confirmSpy = vi.spyOn(window, 'confirm')
      .mockReturnValue(false);

    const emitSpy = vi.spyOn(
      component.cerrarFormulario,
      'emit'
    );

    component.formulario.controls.nombre.markAsDirty();

    component.cancelar();

    expect(confirmSpy).toHaveBeenCalledOnce();
    expect(emitSpy).not.toHaveBeenCalled();

    confirmSpy.mockRestore();
  });

  it('debería cerrar el formulario si se confirman los cambios sin guardar', () => {
    const confirmSpy = vi.spyOn(window, 'confirm')
      .mockReturnValue(true);

    const emitSpy = vi.spyOn(
      component.cerrarFormulario,
      'emit'
    );

    component.formulario.controls.nombre.markAsDirty();

    component.cancelar();

    expect(emitSpy).toHaveBeenCalledOnce();

    confirmSpy.mockRestore();
  });
});