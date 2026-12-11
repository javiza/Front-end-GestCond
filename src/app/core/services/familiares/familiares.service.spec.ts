import { TestBed } from '@angular/core/testing';

import { FamiliaresService } from './familiares.service';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('FamiliaresService', () => {
  let service: FamiliaresService;

  beforeEach(() => {
    TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()],
});
    service = TestBed.inject(FamiliaresService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
