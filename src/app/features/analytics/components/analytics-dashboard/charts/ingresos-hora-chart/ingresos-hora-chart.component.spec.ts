import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { IngresosHoraChartComponent } from './ingresos-hora-chart.component';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('IngresosHoraChartComponent', () => {
  let component: IngresosHoraChartComponent;
  let fixture: ComponentFixture<IngresosHoraChartComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
imports: [IngresosHoraChartComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(IngresosHoraChartComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
