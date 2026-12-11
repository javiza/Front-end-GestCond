import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { IngresoFamiliaresComponent } from './ingreso-familiares.component';
import { FamiliaresService } from 'src/app/core/services/familiares/familiares.service';
import { ResidentesService } from 'src/app/core/services/residentes/residentes.service';
import { VehiculosService } from 'src/app/core/services/vehiculos/vehiculos.service';
import { TerminologiaService } from 'src/app/core/services/terminologia/terminologia.service';
import { ToastController } from '@ionic/angular/standalone';

describe('IngresoFamiliaresComponent', () => {
  let component: IngresoFamiliaresComponent;
  let fixture: ComponentFixture<IngresoFamiliaresComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IngresoFamiliaresComponent],
      providers: [
        {
          provide: FamiliaresService,
          useValue: { findAll: () => of([]) }
        },
        {
          provide: ResidentesService,
          useValue: { findAll: () => of([]) }
        },
        {
          provide: VehiculosService,
          useValue: { findAll: () => of([]) }
        },
        {
          provide: TerminologiaService,
          useValue: {}
        },
        {
          provide: ToastController,
          useValue: { create: () => Promise.resolve({ present: () => Promise.resolve() }) }
        }
      ]
    })
    .overrideComponent(IngresoFamiliaresComponent, {
      set: { template: '' }
    })
    .compileComponents();

    fixture = TestBed.createComponent(IngresoFamiliaresComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});