import { Injectable } from '@angular/core';
import { CanActivate, Router, ActivatedRouteSnapshot, RouterStateSnapshot, NavigationStart } from '@angular/router';
import { filter } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class NavigationGuard implements CanActivate {
  private isProgrammaticNavigation = false;

  constructor(
    private router: Router,
    private authService: AuthService
  ) {
    // Listen for router events to detect programmatic navigation
    this.router.events.pipe(
      filter((event): event is NavigationStart => event instanceof NavigationStart)
    ).subscribe((event: NavigationStart) => {
      // Check if navigation has programmatic flag
      this.isProgrammaticNavigation = event.navigationTrigger === 'imperative';
    });
  }

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): boolean {
    console.log('NavigationGuard - URL:', state.url);
    console.log('NavigationGuard - Is Programmatic:', this.isProgrammaticNavigation);
    console.log('NavigationGuard - Is Logged In:', this.authService.isLoggedIn());

    // If user is authenticated, prevent access to auth routes
    if (state.url.startsWith('/auth/') && this.authService.isLoggedIn()) {
      console.log('NavigationGuard - Authenticated user accessing auth route, redirecting to dashboard');
      this.router.navigate(['/dashboard']);
      return false;
    }

    // Check if this is programmatic navigation (from UI components)
    if (this.isProgrammaticNavigation) {
      console.log('NavigationGuard - Programmatic navigation allowed');
      this.isProgrammaticNavigation = false; // Reset for next time
      return true;
    }

    // Block ALL direct URL access (including auth routes)
    // For unauthenticated users trying to access auth routes via URL, redirect to login
    if (state.url.startsWith('/auth/')) {
      console.log('NavigationGuard - Direct URL access to auth, redirecting to login');
      this.router.navigate(['/auth/login']);
      return false;
    }

    // For authenticated users trying to access other routes via URL, redirect to dashboard
    console.log('NavigationGuard - Direct URL access blocked, redirecting to dashboard');
    this.router.navigate(['/dashboard']);
    return false;
  }
}
