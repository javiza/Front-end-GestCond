import { TestBed } from '@angular/core/testing';

import { RegistroVisitasService } from './registro-visitas.service';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('RegistroVisitasService', () => {
  let service: RegistroVisitasService;

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()],
});
    service = TestBed.inject(RegistroVisitasService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
