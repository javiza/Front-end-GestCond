import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { LocatarioPage } from './locatario.page';

describe('LocatarioPage', () => {
  let component: LocatarioPage;
  let fixture: ComponentFixture<LocatarioPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LocatarioPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LocatarioPage);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
