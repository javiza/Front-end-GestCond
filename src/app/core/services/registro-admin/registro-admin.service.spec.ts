import { TestBed } from '@angular/core/testing';

import { RegistroAdminService } from './registro-admin.service';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('RegistroAdminService', () => {
  let service: RegistroAdminService;

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()],
});
    service = TestBed.inject(RegistroAdminService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
