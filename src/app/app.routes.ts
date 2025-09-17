import { Routes } from '@angular/router';
import { AuthGuard, NoAuthGuard } from './core/guards/auth.guard';
import { AdminGuard } from './core/guards/admin.guard';
import { LoginComponent } from './auth/login/login.component';
import { RegisterComponent } from './auth/register/register.component';

export const routes: Routes = [
  // Redirect root to dashboard for authenticated users
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },

  // Authentication routes (accessible only when not authenticated)
  {
    path: 'login',
    component: LoginComponent,
    canActivate: [NoAuthGuard]
  },
  {
    path: 'register',
    component: RegisterComponent,
    canActivate: [NoAuthGuard]
  },

  // Protected routes (accessible only when authenticated)
  {
    path: 'dashboard',
    loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent),
    canActivate: [AuthGuard]
  },

  // Entities Management Routes (Admin Only)
  {
    path: 'entities',
    loadComponent: () => import('./features/entities/entities-list/entities-list.component').then(m => m.EntitiesListComponent),
    canActivate: [AuthGuard, AdminGuard]
  },
  {
    path: 'entities/create',
    loadComponent: () => import('./features/entities/entity-form/entity-form.component').then(m => m.EntityFormComponent),
    canActivate: [AuthGuard, AdminGuard]
  },
  {
    path: 'entities/edit/:id',
    loadComponent: () => import('./features/entities/entity-form/entity-form.component').then(m => m.EntityFormComponent),
    canActivate: [AuthGuard, AdminGuard]
  },

  // Inspectors Management Routes (Admin Only)
  {
    path: 'inspectors',
    loadComponent: () => import('./features/inspectors/inspectors-list/inspectors-list.component').then(m => m.InspectorsListComponent),
    canActivate: [AuthGuard, AdminGuard]
  },
  {
    path: 'inspectors/create',
    loadComponent: () => import('./features/inspectors/inspector-form/inspector-form.component').then(m => m.InspectorFormComponent),
    canActivate: [AuthGuard, AdminGuard]
  },
  {
    path: 'inspectors/edit/:id',
    loadComponent: () => import('./features/inspectors/inspector-form/inspector-form.component').then(m => m.InspectorFormComponent),
    canActivate: [AuthGuard, AdminGuard]
  },

  // Inspector Visits Management Routes
  {
    path: 'visits',
    loadComponent: () => import('./features/visits/visits-list/visits-list.component').then(m => m.VisitsListComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'visits/create',
    loadComponent: () => import('./features/visits/visit-form/visit-form.component').then(m => m.VisitFormComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'visits/edit/:id',
    loadComponent: () => import('./features/visits/visit-form/visit-form.component').then(m => m.VisitFormComponent),
    canActivate: [AuthGuard]
  },
  {
    path: 'visits/view/:id',
    loadComponent: () => import('./features/visits/visit-view/visit-view.component').then(m => m.VisitViewComponent),
    canActivate: [AuthGuard]
  },

  // Wildcard route - redirect to dashboard for authenticated users, login for others
  { path: '**', redirectTo: '/dashboard' }
];
