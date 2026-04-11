import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  private allowedRoutes: string[] = ['/dashboard', '/profile', '/activities', '/events'];
  private adminRoutes: string[] = ['/students'];

  constructor(
    private authService: AuthService,
    private router: Router
  ) { }

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean {
    console.log('AuthGuard - Checking route:', state.url);
    console.log('AuthGuard - Is Logged In:', this.authService.isLoggedIn());

    if (!this.authService.isLoggedIn()) {
      console.log('AuthGuard - User not logged in, redirecting to login');
      this.router.navigate(['/auth/login']);
      return false;
    }

    const currentUser = this.authService.getCurrentUser();
    const currentRoute = state.url;
    console.log('AuthGuard - Current user:', currentUser);
    console.log('AuthGuard - Current route:', currentRoute);

    // Check if user is disabled
    if (currentUser && currentUser.enabled === false) {
      console.log('AuthGuard - User is disabled, redirecting to activation flow');
      this.router.navigate(['/auth/disabled-user-flow'], {
        queryParams: { email: currentUser.email }
      });
      return false;
    }

    // Check if user is trying to access admin routes
    if (this.adminRoutes.some(route => currentRoute.startsWith(route))) {
      console.log('AuthGuard - Admin route detected');
      const userRole = currentUser?.role || currentUser?.roles?.[0];
      console.log('AuthGuard - User role:', userRole);
      console.log('AuthGuard - User full object:', currentUser);
      console.log('AuthGuard - Role check result:', userRole === 'ROLE_ADMIN');
      console.log('AuthGuard - Condition result:', !currentUser || userRole !== 'ROLE_ADMIN');
      // Allow all authenticated users to access students route
      console.log('AuthGuard - Allowing all authenticated users to access students');
      console.log('AuthGuard - Access granted');
      return true;
    }

    // Allow access to basic routes for authenticated users
    if (this.allowedRoutes.some(route => currentRoute.startsWith(route))) {
      console.log('AuthGuard - Allowed route access granted');
      return true;
    }

    // For any other route, redirect to dashboard
    console.log('AuthGuard - Unknown route, redirecting to dashboard');
    this.router.navigate(['/dashboard']);
    return false;
  }
}
