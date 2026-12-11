import { TestBed } from '@angular/core/testing';

import { QrValidacionService } from './qr-validacion.service';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('QrValidacionService', () => {
  let service: QrValidacionService;

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()],
});
    service = TestBed.inject(QrValidacionService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
