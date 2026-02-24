import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { UserService } from '../../../modules/students/services/user.service';
import { User } from '../../../core/models/user.model';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  imports: [CommonModule, FormsModule, RouterLink, RouterLinkActive]
})
export class HeaderComponent implements OnInit, OnDestroy {
  currentUser: User | null = null;
  isDropdownOpen = false;
  private userSubscription: Subscription | null = null;
  profileImageBlobUrls: { [key: number]: string } = {};

  constructor(
    private authService: AuthService,
    private router: Router,
    private userService: UserService
  ) { }

  ngOnInit(): void {
    // Subscribe to user changes so the header updates when /auth/me completes
    this.userSubscription = this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      // Load profile image when user changes
      if (user && user.id) {
        this.loadProfileImage(user.id);
      }
    });
  }

  ngOnDestroy(): void {
    this.userSubscription?.unsubscribe();
    // Cleanup blob URLs
    Object.values(this.profileImageBlobUrls).forEach(url => {
      URL.revokeObjectURL(url);
    });
  }

  toggleDropdown(): void {
    this.isDropdownOpen = !this.isDropdownOpen;
  }

  closeDropdown(): void {
    this.isDropdownOpen = false;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    const clickedInside = target.closest('.user-section');

    if (this.isDropdownOpen && !clickedInside) {
      this.closeDropdown();
    }
  }

  logout(): void {
    this.authService.logout().subscribe({
      error: (error) => {
        console.error('Logout error:', error);
        // Navigation is handled in the service even on error
      }
    });
  }

  navigateToProfile(): void {
    console.log('Navigating to profile...');
    this.closeDropdown();
    this.router.navigate(['/profile']).then(
      (success) => {
        console.log('Navigation successful:', success);
      },
      (error) => {
        console.error('Navigation failed:', error);
      }
    );
  }

  onStudentsClick(): void {
    console.log('Students tab clicked');
  }

  logEventsClick(): void {
    console.log('Events tab clicked');
  }

  navigateToStudents(): void {
    console.log('Navigating to students...');
    this.router.navigate(['/students']).then(
      (success) => {
        console.log('Navigation to students successful:', success);
      },
      (error) => {
        console.error('Navigation to students failed:', error);
        console.error('Full error details:', JSON.stringify(error, null, 2));
      }
    );
  }

  navigateToSettings(): void {
    this.router.navigate(['/admin/settings']);
    this.closeDropdown();
  }

  getInitials(): string {
    if (!this.currentUser || !this.currentUser.fullName) return 'U';
    const names = this.currentUser.fullName.split(' ');
    if (names.length >= 2) {
      return `${names[0][0]}${names[1][0]}`.toUpperCase();
    }
    return names[0][0].toUpperCase();
  }

  getFullName(): string {
    if (!this.currentUser) return 'User';
    return this.currentUser.fullName || 'User';
  }

  isAdmin(): boolean {
    const userRole = this.authService.getUserRole();
    const cleanRole = userRole?.replace('ROLE_', '').toLowerCase();
    return cleanRole === 'admin';
  }

  isSuperAdmin(): boolean {
    const userRole = this.authService.getUserRole();
    const cleanRole = userRole?.replace('ROLE_', '').toLowerCase();
    console.log('Header - User Role:', userRole);
    console.log('Header - Clean Role:', cleanRole);
    console.log('Header - isSuperAdmin result:', cleanRole === 'admin');
    return cleanRole === 'admin';
  }

  getUserRoleDisplay(): string {
    const userRole = this.authService.getUserRole();
    if (!userRole) return 'User';

    // Remove ROLE_ prefix if present and convert to lowercase for matching
    const cleanRole = userRole.replace('ROLE_', '').toLowerCase();

    // Convert role codes to user-friendly names
    switch (cleanRole) {
      case 'admin':
        return 'Super Admin';
      case 'activity_president':
        return 'Activity President';
      case 'student':
        return 'Student';
      case 'member':
        return 'Student';
      default:
        return 'User';
    }
  }

  loadProfileImage(userId: number): void {
    if (!this.profileImageBlobUrls[userId]) {
      this.userService.getProfileImageBlobUrl(userId).subscribe({
        next: (blobUrl) => {
          this.profileImageBlobUrls[userId] = blobUrl;
        },
        error: (error) => {
          console.error('Error loading profile image:', error);
          // Keep using default avatar on error
        }
      });
    }
  }

  getProfileImageUrl(userId: number): string {
    // First try loaded blob URL
    if (this.profileImageBlobUrls[userId]) {
      return this.profileImageBlobUrls[userId];
    }

    // Then try user's profile image URL
    if (this.currentUser?.profileImage) {
      return this.currentUser.profileImage;
    }

    // Finally, use the default avatar
    return '/images/default-avatar.svg';
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    // If image fails to load, set it to default avatar
    if (img.src !== '/images/default-avatar.svg') {
      img.src = '/images/default-avatar.svg';
    }
  }
}
