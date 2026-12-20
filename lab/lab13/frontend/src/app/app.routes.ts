import { Routes } from '@angular/router';
import { SensorsComponent } from './sensors/sensors.component';
export const routes: Routes = [
  { path: '', redirectTo: 'sensors', pathMatch: 'full' },
  { path: 'sensors', component: SensorsComponent },
  { path: '**', redirectTo: 'sensors' }
];
