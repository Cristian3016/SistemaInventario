import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError, Subject } from 'rxjs';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { MarcaFormularioComponent } from './marca-formulario.component';
import { MarcaService } from '../../../core/services/marca.service';
import { Marca } from '../../../models/marca.model';

describe('MarcaFormularioComponent', () => {
  let component: MarcaFormularioComponent;
  let fixture: ComponentFixture<MarcaFormularioComponent>;

  const marca: Marca = {
    id: 1,
    nombre: 'Bosch',
    descripcion: 'Herramientas eléctricas'
  };

  const marcaServiceMock = {
    crearMarca: vi.fn(),
    actualizarMarca: vi.fn()
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    marcaServiceMock.crearMarca.mockReturnValue(
      of(marca)
    );

    marcaServiceMock.actualizarMarca.mockReturnValue(
      of(undefined)
    );

    await TestBed.configureTestingModule({
      imports: [MarcaFormularioComponent],
      providers: [
        {
          provide: MarcaService,
          useValue: marcaServiceMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(
      MarcaFormularioComponent
    );

    component = fixture.componentInstance;

    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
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
      descripcion: ''
    });
  });

  it('debería validar el nombre obligatorio', () => {
    component.guardar();

    expect(component.formulario.invalid).toBe(true);

    expect(marcaServiceMock.crearMarca)
      .not.toHaveBeenCalled();
  });

  it('debería rechazar nombres con espacios vacíos', () => {
    component.formulario.controls.nombre.setValue('   ');

    component.guardar();

    expect(component.formulario.invalid).toBe(true);

    expect(marcaServiceMock.crearMarca)
      .not.toHaveBeenCalled();
  });

  it('debería crear una marca con descripción', () => {
    component.formulario.setValue({
      nombre: 'Bosch',
      descripcion: 'Herramientas eléctricas'
    });

    component.guardar();

    expect(marcaServiceMock.crearMarca)
      .toHaveBeenCalledWith({
        nombre: 'Bosch',
        descripcion: 'Herramientas eléctricas'
      });
  });

  it('debería crear una marca sin descripción', () => {
    component.formulario.controls.nombre.setValue('Bosch');

    component.guardar();

    expect(marcaServiceMock.crearMarca)
      .toHaveBeenCalledWith({
        nombre: 'Bosch',
        descripcion: ''
      });
  });

  it('debería eliminar espacios innecesarios', () => {
    component.formulario.setValue({
      nombre: '  Bosch  ',
      descripcion: '  Herramientas eléctricas  '
    });

    component.guardar();

    expect(marcaServiceMock.crearMarca)
      .toHaveBeenCalledWith({
        nombre: 'Bosch',
        descripcion: 'Herramientas eléctricas'
      });
  });

  it('debería emitir la marca creada', () => {
    const emitSpy = vi.spyOn(
      component.marcaCreada,
      'emit'
    );

    component.formulario.controls.nombre.setValue('Bosch');

    component.guardar();

    expect(emitSpy).toHaveBeenCalledWith(marca);
  });

  it('debería impedir envíos duplicados', () => {
    const respuesta = new Subject<Marca>();

    marcaServiceMock.crearMarca.mockReturnValue(
      respuesta.asObservable()
    );

    component.formulario.controls.nombre.setValue('Bosch');

    component.guardar();
    component.guardar();

    expect(marcaServiceMock.crearMarca)
      .toHaveBeenCalledTimes(1);

    expect(component.guardando()).toBe(true);
    expect(component.formulario.disabled).toBe(true);

    respuesta.next(marca);
    respuesta.complete();

    expect(component.guardando()).toBe(false);
    expect(component.formulario.enabled).toBe(true);
  });

  it('debería cargar los datos en modo edición', async () => {
    fixture.componentRef.setInput('marcaEditar', marca);

    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.modoEdicion()).toBe(true);

    expect(component.formulario.getRawValue()).toEqual({
      nombre: 'Bosch',
      descripcion: 'Herramientas eléctricas'
    });
  });

  it('debería cargar una marca sin descripción', async () => {
    fixture.componentRef.setInput('marcaEditar', {
      id: 2,
      nombre: 'Makita'
    });

    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.formulario.getRawValue()).toEqual({
      nombre: 'Makita',
      descripcion: ''
    });
  });

  it('debería actualizar una marca existente', async () => {
    fixture.componentRef.setInput('marcaEditar', marca);

    fixture.detectChanges();
    await fixture.whenStable();

    component.formulario.setValue({
      nombre: 'Bosch Professional',
      descripcion: 'Herramientas profesionales'
    });

    component.guardar();

    expect(marcaServiceMock.actualizarMarca)
      .toHaveBeenCalledWith(1, {
        nombre: 'Bosch Professional',
        descripcion: 'Herramientas profesionales'
      });

    expect(marcaServiceMock.crearMarca)
      .not.toHaveBeenCalled();
  });

  it('debería emitir la marca actualizada', async () => {
    fixture.componentRef.setInput('marcaEditar', marca);

    fixture.detectChanges();
    await fixture.whenStable();

    const emitSpy = vi.spyOn(
      component.marcaActualizada,
      'emit'
    );

    component.formulario.controls.nombre.setValue(
      'Bosch Professional'
    );

    component.guardar();

    expect(emitSpy).toHaveBeenCalledWith({
      id: 1,
      nombre: 'Bosch Professional',
      descripcion: 'Herramientas eléctricas'
    });
  });

  it('debería mostrar el error de marca duplicada', () => {
    marcaServiceMock.crearMarca.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 409,
          error: 'Ya existe una marca con ese nombre.'
        })
      )
    );

    component.formulario.controls.nombre.setValue('Bosch');

    component.guardar();

    expect(component.error()).toBe(
      'Ya existe una marca con ese nombre.'
    );

    expect(component.guardando()).toBe(false);
    expect(component.formulario.enabled).toBe(true);
  });

  it('debería manejar conflictos al actualizar', async () => {
    fixture.componentRef.setInput('marcaEditar', marca);

    fixture.detectChanges();
    await fixture.whenStable();

    marcaServiceMock.actualizarMarca.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 409,
          error: 'Ya existe otra marca con ese nombre.'
        })
      )
    );

    component.formulario.controls.nombre.setValue('Makita');

    component.guardar();

    expect(component.error()).toBe(
      'Ya existe otra marca con ese nombre.'
    );

    expect(component.guardando()).toBe(false);
  });

  it('debería manejar errores de permisos', () => {
    marcaServiceMock.crearMarca.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 403
        })
      )
    );

    component.formulario.controls.nombre.setValue('Bosch');

    component.guardar();

    expect(component.error()).toBe(
      'No tienes permisos para gestionar marcas.'
    );
  });

  it('debería manejar errores de conexión', () => {
    marcaServiceMock.crearMarca.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 0
        })
      )
    );

    component.formulario.controls.nombre.setValue('Bosch');

    component.guardar();

    expect(component.error()).toBe(
      'No se pudo establecer conexión con el servidor.'
    );
  });

  it('debería permitir cancelar sin cambios', () => {
    const emitSpy = vi.spyOn(
      component.cerrarFormulario,
      'emit'
    );

    component.cancelar();

    expect(emitSpy).toHaveBeenCalledOnce();
  });

  it('debería impedir cancelar si se rechaza la confirmación', () => {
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
  });

  it('debería permitir cancelar si se confirma descartar los cambios', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    const emitSpy = vi.spyOn(
      component.cerrarFormulario,
      'emit'
    );

    component.formulario.controls.nombre.markAsDirty();

    component.cancelar();

    expect(emitSpy).toHaveBeenCalledOnce();
  });

  it('debería impedir cancelar mientras se está guardando', () => {
    const respuesta = new Subject<Marca>();

    marcaServiceMock.crearMarca.mockReturnValue(
      respuesta.asObservable()
    );

    const emitSpy = vi.spyOn(
      component.cerrarFormulario,
      'emit'
    );

    component.formulario.controls.nombre.setValue('Bosch');

    component.guardar();
    component.cancelar();

    expect(emitSpy).not.toHaveBeenCalled();

    respuesta.next(marca);
    respuesta.complete();
  });
});