import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';

import { IngresoFamiliaresComponent } from './ingreso-familiares.component';

describe('IngresoFamiliaresComponent', () => {
  let component: IngresoFamiliaresComponent;
  let fixture: ComponentFixture<IngresoFamiliaresComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      imports: [IngresoFamiliaresComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(IngresoFamiliaresComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
