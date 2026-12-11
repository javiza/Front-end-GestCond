import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { TurnosGuardiasComponent } from './turnos-guardias.component';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('TurnosGuardiasComponent', () => {
  let component: TurnosGuardiasComponent;
  let fixture: ComponentFixture<TurnosGuardiasComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
imports: [TurnosGuardiasComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TurnosGuardiasComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
