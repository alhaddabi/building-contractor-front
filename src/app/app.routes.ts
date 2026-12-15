import { Routes } from '@angular/router';
import { Admin } from './admin/admin';
import { Appointments } from './appointments/appointments';
import { adminGuard, authGuard, guestGuard } from './auth.guard';
import { ContractorDetail } from './contractor-detail/contractor-detail';
import { Home } from './home/home';
import { Login } from './login/login';
import { Profile } from './profile/profile';
import { Register } from './register/register';
import { Shortlist } from './shortlist/shortlist';
import { SubmitWork } from './submit-work/submit-work';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', component: Login, canActivate: [guestGuard] },
  { path: 'register', component: Register, canActivate: [guestGuard] },
  { path: 'home', component: Home, canActivate: [authGuard] },
  { path: 'contractors/:id', component: ContractorDetail, canActivate: [authGuard] },
  { path: 'shortlist', component: Shortlist, canActivate: [authGuard] },
  { path: 'appointments', component: Appointments, canActivate: [authGuard] },
  { path: 'profile', component: Profile, canActivate: [authGuard] },
  { path: 'submit-work', component: SubmitWork, canActivate: [authGuard] },
  { path: 'admin', component: Admin, canActivate: [adminGuard] },
  { path: '**', redirectTo: 'login' },
];
