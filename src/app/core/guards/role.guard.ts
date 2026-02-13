import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class RoleGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router
  ) { }

  canActivate(): boolean {
    const userRole = this.authService.getUserRole();
    const isLoggedIn = this.authService.isLoggedIn();

    console.log('RoleGuard - User Role:', userRole);
    console.log('RoleGuard - Is Logged In:', isLoggedIn);

    if (!isLoggedIn) {
      this.router.navigate(['/auth/login']);
      return false;
    }

    // For admin-only routes like students, check for ADMIN role
    if (userRole === 'ROLE_ADMIN' || userRole === 'ADMIN' || userRole === 'super_admin') {
      console.log('RoleGuard - Access granted for role:', userRole);
      return true;
    } else {
      console.log('RoleGuard - Access denied, redirecting to dashboard');
      this.router.navigate(['/dashboard']);
      return false;
    }
  }
}
