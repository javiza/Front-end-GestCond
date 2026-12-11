import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { DeliveryAlertasComponent } from './delivery-alertas.component';
import { DeliveryAlertasService } from 'src/app/features/guardia/services/delivery-alertas.service';
import { ToastController } from '@ionic/angular';

describe('DeliveryAlertasComponent', () => {
  let component: DeliveryAlertasComponent;
  let fixture: ComponentFixture<DeliveryAlertasComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DeliveryAlertasComponent],
      providers: [
        {
          provide: DeliveryAlertasService,
          useValue: {
            alertas$: new BehaviorSubject<any[]>([]),
            nueva$: new BehaviorSubject<number>(0),
            iniciar: () => {},
            detener: () => {},
            salida: () => null,
            ingreso: () => null,
            minutos: () => 0,
            gravedad: () => 'aviso',
            registrarSalida: () => {},
            marcarLeida: () => {}
          }
        },
        {
          provide: ToastController,
          useValue: { create: () => Promise.resolve({ present: () => Promise.resolve() }) }
        }
      ]
    })
    .overrideComponent(DeliveryAlertasComponent, {
      set: { template: '' }
    })
    .compileComponents();

    fixture = TestBed.createComponent(DeliveryAlertasComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture?.destroy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});