
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

import { TrabajosService } from './trabajos.service';

describe('TrabajosService', () => {
  let service: TrabajosService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(TrabajosService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

