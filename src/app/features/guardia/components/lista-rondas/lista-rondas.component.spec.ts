import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { ListaRondasComponent } from './lista-rondas.component';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('ListaRondasComponent', () => {
  let component: ListaRondasComponent;
  let fixture: ComponentFixture<ListaRondasComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
imports: [ListaRondasComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ListaRondasComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
