import { TestBed } from '@angular/core/testing';

import { EmpresasContratistasService } from './empresas-contratistas.service';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('EmpresasContratistasService', () => {
  let service: EmpresasContratistasService;

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()],
});
    service = TestBed.inject(EmpresasContratistasService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
