import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { RegistrarEmpresasComponent } from './registrar-empresas.component';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('RegistrarEmpresasComponent', () => {
  let component: RegistrarEmpresasComponent;
  let fixture: ComponentFixture<RegistrarEmpresasComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
imports: [RegistrarEmpresasComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(RegistrarEmpresasComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
