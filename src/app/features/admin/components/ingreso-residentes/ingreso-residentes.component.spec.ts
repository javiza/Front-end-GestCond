import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { IngresoResidentesComponent } from './ingreso-residentes.component';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('IngresoResidentesComponent', () => {
  let component: IngresoResidentesComponent;
  let fixture: ComponentFixture<IngresoResidentesComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
imports: [IngresoResidentesComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(IngresoResidentesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
