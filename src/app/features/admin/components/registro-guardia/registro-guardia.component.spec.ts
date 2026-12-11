
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { RegistroGuardiaComponent } from './registro-guardia.component';

describe('RegistroGuardiaComponent', () => {
  let component: RegistroGuardiaComponent;
  let fixture: ComponentFixture<RegistroGuardiaComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegistroGuardiaComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(RegistroGuardiaComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
