import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { IngresoVehiculosComponent } from './ingreso-vehiculos.component';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('IngresoVehiculosComponent', () => {
  let component: IngresoVehiculosComponent;
  let fixture: ComponentFixture<IngresoVehiculosComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
imports: [IngresoVehiculosComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(IngresoVehiculosComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
