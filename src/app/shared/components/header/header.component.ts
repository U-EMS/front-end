import { Component, OnInit, OnDestroy, HostListener, ChangeDetectorRef, ViewChild, ElementRef } from '@angular/core';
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
  isMobileMenuOpen = false;
  private userSubscription: Subscription | null = null;
  profileImageBlobUrls: { [key: number]: string } = {};
  private lastUserId: number | null = null;
  @ViewChild('mobileMenuElement') mobileMenuElement!: ElementRef;

  constructor(
    private authService: AuthService,
    private router: Router,
    private userService: UserService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
    // Subscribe to user changes so the header updates when /auth/me completes
    this.userSubscription = this.authService.currentUser$.subscribe(user => {
      this.currentUser = user;
      // Load profile image only when user ID actually changes
      if (user && user.id && user.id !== this.lastUserId) {
        this.loadProfileImage(user.id);
        this.lastUserId = user.id;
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
    // Close mobile menu when dropdown opens
    if (this.isDropdownOpen) {
      this.isMobileMenuOpen = false;
    }
  }

  closeDropdown(): void {
    this.isDropdownOpen = false;
  }

  toggleMobileMenu(): void {
    console.log('=== TOGGLE MOBILE MENU DEBUG ===');
    console.log('1. Before toggle - isMobileMenuOpen:', this.isMobileMenuOpen);

    this.isMobileMenuOpen = !this.isMobileMenuOpen;

    console.log('2. After toggle - isMobileMenuOpen:', this.isMobileMenuOpen);
    console.log('3. Mobile menu element exists:', !!this.mobileMenuElement);

    // Direct DOM manipulation
    if (this.mobileMenuElement) {
      const element = this.mobileMenuElement.nativeElement;
      console.log('4. Element found, current display:', getComputedStyle(element).display);

      if (this.isMobileMenuOpen) {
        element.style.display = 'flex';
        console.log('5. Setting display to flex');
        console.log('6. Mobile menu should be visible now');
      } else {
        element.style.display = 'none';
        console.log('5. Setting display to none');
      }
    } else {
      console.log('4. ERROR: Mobile menu element not found!');
    }

    // Force Angular change detection
    this.cdr.detectChanges();
    console.log('7. Change detection forced');

    // Close dropdown when mobile menu opens
    if (this.isMobileMenuOpen) {
      this.isDropdownOpen = false;
    }

    console.log('=== END DEBUG ===');
  }

  closeMobileMenu(): void {
    console.log('Closing mobile menu');
    this.isMobileMenuOpen = false;

    // Update DOM display
    if (this.mobileMenuElement) {
      const element = this.mobileMenuElement.nativeElement;
      element.style.display = 'none';
      console.log('Mobile menu hidden via DOM manipulation');
    }

    // Force Angular change detection
    this.cdr.detectChanges();
  }

  testMobileMenu(): void {
    console.log('Test button clicked - mobile menu state:', this.isMobileMenuOpen);
    console.log('Mobile menu should be visible:', this.isMobileMenuOpen);
    this.toggleMobileMenu();

    // Check if the mobile menu element exists
    setTimeout(() => {
      const mobileMenu = document.querySelector('.fixed.inset-0');
      console.log('Mobile menu element found:', !!mobileMenu);
      if (mobileMenu) {
        console.log('Mobile menu classes:', mobileMenu.className);
        console.log('Mobile menu display:', getComputedStyle(mobileMenu).display);
      }
    }, 100);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    const target = event.target as HTMLElement;
    const clickedInside = target.closest('.user-section');
    const clickedMobileMenu = target.closest('.fixed.inset-0');

    if (this.isDropdownOpen && !clickedInside) {
      this.closeDropdown();
    }

    if (this.isMobileMenuOpen && !clickedMobileMenu) {
      this.closeMobileMenu();
    }
  }

  logout(): void {
    this.closeMobileMenu(); // Close mobile menu first
    this.closeDropdown(); // Also close dropdown if open

    this.authService.logout().subscribe({
      error: (error) => {
        console.error('Logout error:', error);
        // Navigation is handled in the service even on error
      }
    });
  }

  navigateToProfile(): void {
    console.log('Navigating to profile...');
    this.closeMobileMenu(); // Close mobile menu first
    this.closeDropdown(); // Also close dropdown if open

    this.router.navigate(['/profile']).then(
      (success) => {
        console.log('Navigation successful:', success);
      },
      (error) => {
        console.error('Navigation failed:', error);
      }
    );
  }

  logEventsClick(): void {
    console.log('Events tab clicked');
  }

  navigateToStudents(): void {
    console.log('Navigating to students...');
    this.closeMobileMenu(); // Close mobile menu first
    this.closeDropdown(); // Also close dropdown if open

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
    this.closeMobileMenu(); // Close mobile menu first
    this.closeDropdown(); // Also close dropdown if open
    this.router.navigate(['/admin/settings']);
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
    // Only load if not already loaded and user is available
    if (!this.profileImageBlobUrls[userId] && this.currentUser?.id === userId) {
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

  openLogoViewer(): void {
    // Open the logo in a new tab for full-size viewing
    window.open('/logo.png', '_blank');
  }
}
