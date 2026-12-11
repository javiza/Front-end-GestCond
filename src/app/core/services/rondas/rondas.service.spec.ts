import { TestBed } from '@angular/core/testing';

import { RondasService } from './rondas.service';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('RondasService', () => {
  let service: RondasService;

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()],
});
    service = TestBed.inject(RondasService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
