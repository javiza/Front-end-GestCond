import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { RegistrosGuardiaPage } from './registros-guardia.page';

describe('RegistrosGuardiaPage', () => {
  let component: RegistrosGuardiaPage;
  let fixture: ComponentFixture<RegistrosGuardiaPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegistrosGuardiaPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(RegistrosGuardiaPage);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
