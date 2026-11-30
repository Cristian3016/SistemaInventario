import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ProductoFormularioComponent } from './producto-formulario.component';

describe('ProductoFormularioComponent', () => {
  let component: ProductoFormularioComponent;
  let fixture: ComponentFixture<ProductoFormularioComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductoFormularioComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductoFormularioComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
