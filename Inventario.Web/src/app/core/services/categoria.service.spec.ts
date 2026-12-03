import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { CategoriaService } from './categoria.service';
import { environment } from '../../../environments/environment';
import {
  Categoria,
  CrearCategoriaRequest,
  ActualizarCategoriaRequest
} from '../../models/categoria.model';

describe('CategoriaService', () => {
  let service: CategoriaService;
  let httpMock: HttpTestingController;

  const apiUrl = `${environment.apiUrl}/Categorias`;

  const categoria: Categoria = {
    id: 1,
    nombre: 'Herramientas',
    descripcion: 'Herramientas de ferretería',
    categoriaPadreId: null
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(CategoriaService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('debería crear el servicio', () => {
    expect(service).toBeTruthy();
  });

  it('debería obtener todas las categorías', () => {
    service.obtenerCategorias().subscribe(resultado => {
      expect(resultado).toEqual([categoria]);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('GET');

    req.flush([categoria]);
  });

  it('debería obtener una categoría por ID', () => {
    service.obtenerCategoriaPorId(1).subscribe(resultado => {
      expect(resultado).toEqual(categoria);
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('GET');

    req.flush(categoria);
  });

  it('debería crear una categoría principal', () => {
    const datos: CrearCategoriaRequest = {
      nombre: categoria.nombre,
      descripcion: categoria.descripcion,
      categoriaPadreId: null
    };

    service.crearCategoria(datos).subscribe(resultado => {
      expect(resultado).toEqual(categoria);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(datos);

    req.flush(categoria, {
      status: 201,
      statusText: 'Created'
    });
  });

  it('debería crear una subcategoría', () => {
    const datos: CrearCategoriaRequest = {
      nombre: 'Herramientas eléctricas',
      descripcion: 'Herramientas con alimentación eléctrica',
      categoriaPadreId: 1
    };

    const subcategoria: Categoria = {
      id: 2,
      ...datos
    };

    service.crearCategoria(datos).subscribe(resultado => {
      expect(resultado).toEqual(subcategoria);
    });

    const req = httpMock.expectOne(apiUrl);

    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(datos);

    req.flush(subcategoria, {
      status: 201,
      statusText: 'Created'
    });
  });

  it('debería actualizar una categoría', () => {
    const datos: ActualizarCategoriaRequest = {
      nombre: 'Herramientas profesionales',
      descripcion: 'Herramientas actualizadas',
      categoriaPadreId: null
    };

    service.actualizarCategoria(1, datos).subscribe({
      next: resultado => {
        expect(resultado).toBeNull();
      }
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(datos);

    req.flush(null, {
      status: 204,
      statusText: 'No Content'
    });
  });

  it('debería eliminar una categoría', () => {
    service.eliminarCategoria(1).subscribe({
      next: resultado => {
        expect(resultado).toBeNull();
      }
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    expect(req.request.method).toBe('DELETE');

    req.flush(null, {
      status: 204,
      statusText: 'No Content'
    });
  });

  it('debería manejar una categoría inexistente', () => {
    service.obtenerCategoriaPorId(999).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 404');
      },
      error: error => {
        expect(error.status).toBe(404);
      }
    });

    const req = httpMock.expectOne(`${apiUrl}/999`);

    req.flush('Categoría no encontrada.', {
      status: 404,
      statusText: 'Not Found'
    });
  });

  it('debería manejar una categoría duplicada', () => {
    const datos: CrearCategoriaRequest = {
      nombre: categoria.nombre,
      descripcion: categoria.descripcion,
      categoriaPadreId: null
    };

    service.crearCategoria(datos).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 409');
      },
      error: error => {
        expect(error.status).toBe(409);
      }
    });

    const req = httpMock.expectOne(apiUrl);

    req.flush('Ya existe una categoría con ese nombre en el mismo nivel.', {
      status: 409,
      statusText: 'Conflict'
    });
  });

  it('debería manejar una eliminación con productos asociados', () => {
    service.eliminarCategoria(1).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 409');
      },
      error: error => {
        expect(error.status).toBe(409);
      }
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    req.flush('No se puede eliminar una categoría que tiene productos asociados.', {
      status: 409,
      statusText: 'Conflict'
    });
  });

  it('debería manejar una eliminación con subcategorías asociadas', () => {
    service.eliminarCategoria(1).subscribe({
      next: () => {
        throw new Error('Se esperaba un error 409');
      },
      error: error => {
        expect(error.status).toBe(409);
      }
    });

    const req = httpMock.expectOne(`${apiUrl}/1`);

    req.flush('No se puede eliminar una categoría que tiene subcategorías asociadas.', {
      status: 409,
      statusText: 'Conflict'
    });
  });

  it('debería manejar un acceso sin permisos', () => {
    service.obtenerCategorias().subscribe({
      next: () => {
        throw new Error('Se esperaba un error 403');
      },
      error: error => {
        expect(error.status).toBe(403);
      }
    });

    const req = httpMock.expectOne(apiUrl);

    req.flush(null, {
      status: 403,
      statusText: 'Forbidden'
    });
  });
});