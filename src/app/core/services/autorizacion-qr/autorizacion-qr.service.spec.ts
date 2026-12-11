import { TestBed } from '@angular/core/testing';

import { AutorizacionQrService } from './autorizacion-qr.service';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('AutorizacionQrService', () => {
  let service: AutorizacionQrService;

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()],
});
    service = TestBed.inject(AutorizacionQrService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
