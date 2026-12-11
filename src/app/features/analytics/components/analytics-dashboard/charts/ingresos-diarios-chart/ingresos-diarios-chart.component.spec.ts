import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { IngresosDiariosChartComponent } from './ingresos-diarios-chart.component';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('IngresosDiariosChartComponent', () => {
  let component: IngresosDiariosChartComponent;
  let fixture: ComponentFixture<IngresosDiariosChartComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
imports: [IngresosDiariosChartComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(IngresosDiariosChartComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
