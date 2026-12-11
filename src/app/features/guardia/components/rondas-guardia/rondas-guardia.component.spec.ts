
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { RondasGuardiaComponent } from './rondas-guardia.component';

describe('RondasGuardiaComponent', () => {
  let component: RondasGuardiaComponent;
  let fixture: ComponentFixture<RondasGuardiaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RondasGuardiaComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(RondasGuardiaComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
