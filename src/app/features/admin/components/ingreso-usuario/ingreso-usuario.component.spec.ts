import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { IngresoUsuarioComponent } from './ingreso-usuario.component';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('IngresoUsuarioComponent', () => {
  let component: IngresoUsuarioComponent;
  let fixture: ComponentFixture<IngresoUsuarioComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
imports: [IngresoUsuarioComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(IngresoUsuarioComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
