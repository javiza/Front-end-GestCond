import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { IonicModule } from '@ionic/angular';

import { InfomacionesComponent } from './infomaciones.component';

import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';

describe('InfomacionesComponent', () => {
  let component: InfomacionesComponent;
  let fixture: ComponentFixture<InfomacionesComponent>;

  beforeEach(waitForAsync(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
imports: [
        IonicModule.forRoot(),
        InfomacionesComponent
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(InfomacionesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }));

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
