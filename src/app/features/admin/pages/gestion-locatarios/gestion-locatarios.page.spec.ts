
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { GestionLocatariosPage } from './gestion-locatarios.page';

describe('GestionLocatariosPage', () => {
  let component: GestionLocatariosPage;
  let fixture: ComponentFixture<GestionLocatariosPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GestionLocatariosPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    })
    .overrideComponent(GestionLocatariosPage, {
      set: { template: '' }
    })
    .compileComponents();

    fixture = TestBed.createComponent(GestionLocatariosPage);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
