import { provideRouter } from '@angular/router';
import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { RegistrarPersonalComponent } from './registrar-personal.component';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('RegistrarPersonalComponent', () => {
  let component: RegistrarPersonalComponent;
  let fixture: ComponentFixture<RegistrarPersonalComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
imports: [RegistrarPersonalComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(RegistrarPersonalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
