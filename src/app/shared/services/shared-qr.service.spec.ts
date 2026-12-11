import { TestBed } from '@angular/core/testing';

import { SharedQrService } from './shared-qr.service';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('SharedQrService', () => {
  let service: SharedQrService;

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()],
});
    service = TestBed.inject(SharedQrService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
