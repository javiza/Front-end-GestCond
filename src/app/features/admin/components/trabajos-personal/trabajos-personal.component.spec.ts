import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { TrabajosPersonalComponent } from './trabajos-personal.component';
import { TrabajosService } from 'src/app/core/services/trabajos/trabajos.service';
import { PersonalService } from 'src/app/core/services/personal/personal.service';
import { ToastController } from '@ionic/angular/standalone';

describe('TrabajosPersonalComponent', () => {
  let component: TrabajosPersonalComponent;
  let fixture: ComponentFixture<TrabajosPersonalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TrabajosPersonalComponent],
      providers: [
        {
          provide: TrabajosService,
          useValue: {
            findAll: () => of([]),
            reenviar: () => of({})
          }
        },
        {
          provide: PersonalService,
          useValue: {
            findAll: () => of([])
          }
        },
        {
          provide: ToastController,
          useValue: { create: () => Promise.resolve({ present: () => Promise.resolve() }) }
        }
      ]
    })
    .overrideComponent(TrabajosPersonalComponent, {
      set: { template: '' }
    })
    .compileComponents();

    fixture = TestBed.createComponent(TrabajosPersonalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});