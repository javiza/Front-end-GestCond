import { TestBed } from '@angular/core/testing';

import { CasasService } from './casas.service';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('CasasService', () => {
  let service: CasasService;

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()],
});
    service = TestBed.inject(CasasService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
