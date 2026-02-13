import { Injectable } from '@angular/core';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class NavigationService {
  constructor(private router: Router) {}

  // Safe navigation methods that bypass the navigation guard
  navigateToDashboard(): void {
    this.router.navigate(['/dashboard'], { 
      state: { programmatic: true } 
    });
  }

  navigateToProfile(): void {
    this.router.navigate(['/profile'], { 
      state: { programmatic: true } 
    });
  }

  navigateToActivities(): void {
    this.router.navigate(['/activities'], { 
      state: { programmatic: true } 
    });
  }

  navigateToStudents(): void {
    this.router.navigate(['/students'], { 
      state: { programmatic: true } 
    });
  }

  navigateToStudentProfile(id: number): void {
    this.router.navigate(['/students', id], { 
      state: { programmatic: true } 
    });
  }

  navigateToActivityDetails(id: number): void {
    this.router.navigate(['/activities', id], { 
      state: { programmatic: true } 
    });
  }

  navigateToLogin(): void {
    this.router.navigate(['/auth/login'], { 
      state: { programmatic: true } 
    });
  }

  // Generic safe navigation
  safeNavigate(path: string): void {
    this.router.navigate([path], { 
      state: { programmatic: true } 
    });
  }
}
