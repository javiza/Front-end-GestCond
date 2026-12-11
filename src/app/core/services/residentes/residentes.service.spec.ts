import { TestBed } from '@angular/core/testing';

import { ResidentesService } from './residentes.service';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('ResidentesService', () => {
  let service: ResidentesService;

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()],
});
    service = TestBed.inject(ResidentesService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
