import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot, RouterStateSnapshot, NavigationStart } from '@angular/router';
import { filter } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class NavigationGuard implements CanActivate {
  private isProgrammaticNavigation = false;
  private navigationTrigger: string | undefined = '';

  constructor(
    private router: Router,
    private authService: AuthService
  ) {
    // Listen for router events to detect programmatic navigation
    this.router.events.pipe(
      filter((event): event is NavigationStart => event instanceof NavigationStart)
    ).subscribe((event: NavigationStart) => {
      this.navigationTrigger = event.navigationTrigger;
      // Check if navigation has programmatic flag
      this.isProgrammaticNavigation = event.navigationTrigger === 'imperative';
    });
  }

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean {
    console.log('NavigationGuard - URL:', state.url);
    console.log('NavigationGuard - Is Logged In:', this.authService.isLoggedIn());

    // If user is authenticated and trying to access auth routes, redirect to dashboard
    if (state.url.startsWith('/auth/') && this.authService.isLoggedIn()) {
      console.log('NavigationGuard - Authenticated user accessing auth route, redirecting to dashboard');
      this.router.navigate(['/dashboard']);
      return false;
    }

    // If user is authenticated and accessing non-auth routes, allow access
    if (this.authService.isLoggedIn() && !state.url.startsWith('/auth/')) {
      console.log('NavigationGuard - Authenticated user accessing protected route, allowing access');
      return true;
    }

    // If user is not authenticated and accessing auth routes, allow access
    if (!this.authService.isLoggedIn() && state.url.startsWith('/auth/')) {
      console.log('NavigationGuard - Unauthenticated user accessing auth route, allowing access');
      return true;
    }

    // If user is not authenticated and accessing protected routes, redirect to login
    if (!this.authService.isLoggedIn() && !state.url.startsWith('/auth/')) {
      console.log('NavigationGuard - Unauthenticated user accessing protected route, redirecting to login');
      this.router.navigate(['/auth/login']);
      return false;
    }

    // Default case - allow access
    console.log('NavigationGuard - Default case, allowing access');
    return true;
  }
}
