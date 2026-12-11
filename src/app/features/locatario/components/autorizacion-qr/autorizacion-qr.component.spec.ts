import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { AutorizacionQrComponent } from './autorizacion-qr.component';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('AutorizacionQrComponent', () => {
  let component: AutorizacionQrComponent;
  let fixture: ComponentFixture<AutorizacionQrComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
imports: [AutorizacionQrComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AutorizacionQrComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
