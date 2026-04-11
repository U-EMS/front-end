import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, switchMap, of } from 'rxjs';
import { User } from '../../../../core/models/user.model';
import { UserService } from '../../services/user.service';
import { AuthService } from '../../../../core/services/auth.service';
import { RoleService, CurrentUserRolesResponse } from '../../../../core/services/role.service';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { EditProfileDialogComponent } from './edit-profile-dialog/edit-profile-dialog.component';
import { ImageViewerComponent } from '../../../../shared/components/image-viewer/image-viewer.component';
import { environments } from '../../../../../environments/environment';
import { CvService } from '../../../../core/services/cv.service';
import { ActivityHistoryComponent } from '../activity-history/activity-history.component';

@Component({
  selector: 'app-student-profile',
  standalone: true,
  imports: [CommonModule, HeaderComponent, EditProfileDialogComponent, ImageViewerComponent, ActivityHistoryComponent],
  templateUrl: './student-profile.html',
  providers: [UserService]
})
export class StudentProfile implements OnInit, OnDestroy {
  student$!: Observable<User | null>;
  loading = true;
  error: string | null = null;
  isCurrentUserProfile = false;
  showEditDialog = false;
  currentUserData: any = null;
  roleData$!: Observable<CurrentUserRolesResponse>;
  loadingRoles = false;
  showImageViewer = false;
  selectedImageUrl: string | null = null;
  profileImageBlobUrls: { [key: number]: string } = {};
  cvDownloading = false;
  cvViewing = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private userService: UserService,
    private authService: AuthService,
    private roleService: RoleService,
    private cvService: CvService
  ) { }

  ngOnInit(): void {
    const routeUrl = this.router.url;
    console.log('Profile component initialized, route:', routeUrl);

    if (routeUrl.includes('/profile')) {
      // This is current user's profile - use auth service data
      this.isCurrentUserProfile = true;
      console.log('Loading current user profile...');

      // Load role data for current user
      this.loadCurrentUserData();
    } else {
      // This is another user's profile - fetch by ID
      this.isCurrentUserProfile = false;
      this.student$ = this.route.paramMap.pipe(
        switchMap(params => {
          const id = Number(params.get('id'));
          if (isNaN(id)) {
            this.error = 'Invalid student ID';
            this.loading = false;
            return new Observable<User | null>();
          }
          return this.userService.getUserById(id);
        })
      );

      this.student$.subscribe({
        next: (student) => {
          if (student) {
            console.log('Received student data:', student);
            // Load profile image with authentication
            this.loadProfileImageWithAuth(student.id);
          } else {
            this.error = 'Student not found';
          }
          this.loading = false;
        },
        error: (err) => {
          this.error = 'Failed to load student profile';
          this.loading = false;
          console.error('Error loading student:', err);
        }
      });
    }
  }

  loadCurrentUserData(): void {
    this.loading = true;
    this.loadingRoles = true;

    // Always fetch fresh data instead of using cached data
    this.authService.refreshCurrentUser().subscribe({
      next: (user: User | null) => {
        console.log('Fresh user data loaded:', user);
        if (user) {
          // Load profile image with authentication
          this.loadProfileImageWithAuth(user.id);

          // Ensure CV attachment URL is properly set
          if (!user.cvAttachment && user.id) {
            // If CV exists but not in response, construct the URL
            user.cvAttachment = `${environments.apiUrl}/uploads/cv/${user.id}/cv.pdf`;
          }

          console.log('User data with CV:', user);
          this.student$ = of(user);

          // Load detailed role information
          this.roleService.getCurrentUserRoles().subscribe({
            next: (roleData) => {
              this.roleData$ = of(roleData);
              this.loadingRoles = false;
            },
            error: (err) => {
              console.error('Error loading role data:', err);
              this.loadingRoles = false;
            }
          });
        } else {
          this.error = 'User not found';
        }
        this.loading = false;
      },
      error: (err: any) => {
        console.error('Error loading current user:', err);
        this.error = 'Failed to load user profile';
        this.loading = false;
        this.loadingRoles = false;
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/students']);
  }

  openEditDialog(student: any): void {
    this.currentUserData = student;
    this.showEditDialog = true;
  }

  closeEditDialog(): void {
    this.showEditDialog = false;
    this.currentUserData = null;
  }

  onProfileUpdated(): void {
    this.closeEditDialog();
    // Refresh current user data from backend
    if (this.isCurrentUserProfile) {
      console.log('Refreshing profile data after CV upload...');
      this.loadCurrentUserData();

      // Also refresh the student observable to ensure CV attachment is updated
      setTimeout(() => {
        this.authService.refreshCurrentUser().subscribe({
          next: (user: User | null) => {
            if (user) {
              console.log('User data after refresh:', user);
              this.student$ = of(user);
            }
          },
          error: (err) => {
            console.error('Error refreshing user data:', err);
          }
        });
      }, 500); // Small delay to ensure backend has processed the CV upload
    } else {
      // Refresh student data by ID
      this.student$ = this.userService.getUserById(this.currentUserData?.id);
    }
  }

  formatRoleName(role: string): string {
    // Convert role names from backend format (e.g., ROLE_ADMIN) to display format (e.g., Admin)
    const roleMap: { [key: string]: string } = {
      'ROLE_ADMIN': 'Administrator',
      'ADMIN': 'Administrator',
      'ROLE_STUDENT': 'Student',
      'STUDENT': 'Student',
      'ROLE_COMMITTEE_MEMBER': 'Committee Member',
      'COMMITTEE_MEMBER': 'Committee Member',
      'ROLE_COMMITTEE_HEAD': 'Committee Head',
      'COMMITTEE_HEAD': 'Committee Head',
      'ROLE_ACTIVITY_DIRECTOR': 'Activity Director',
      'ACTIVITY_DIRECTOR': 'Activity Director',
      'ROLE_ACTIVITY_PRESIDENT': 'Activity President',
      'ACTIVITY_PRESIDENT': 'Activity President',
      'ROLE_WEB_MANAGER': 'Web Manager',
      'WEB_MANAGER': 'Web Manager'
    };

    return roleMap[role] || role.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  }

  downloadCv(student: User): void {
    if (!student?.id || this.cvDownloading) {
      return;
    }

    this.cvDownloading = true;

    this.cvService.getCv(student.id).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${student.fullName}_CV.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        this.cvDownloading = false;
      },
      error: (err: any) => {
        console.error('Error downloading CV:', err);
        this.cvDownloading = false;

        // Try to read the error blob for more details
        if (err.error instanceof Blob) {
          err.error.text().then((errorText: string) => {
            try {
              const errorJson = JSON.parse(errorText);
              console.error('Server error details:', errorJson);
            } catch (e) {
              console.error('Raw error text:', errorText);
            }
          });
        }

        // Provide more specific error messages
        let errorMessage = 'Failed to download CV. Please try again.';
        if (err.status === 403) {
          errorMessage = 'You do not have permission to download this CV.';
        } else if (err.status === 404) {
          errorMessage = 'CV not found. The user may not have uploaded a CV yet.';
        } else if (err.status === 401) {
          errorMessage = 'Your session has expired. Please log in again.';
        } else if (err.status === 500) {
          errorMessage = 'Server error occurred. The CV file may not exist or there is a server issue.';
        }

        alert(errorMessage);
      }
    });
  }

  viewCvInNewTab(student: User): void {
    if (!student?.id || this.cvViewing) {
      return;
    }

    this.cvViewing = true;

    this.cvService.getCv(student.id).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        window.open(url, '_blank');
        // Clean up the blob URL after a delay to allow the PDF to load
        setTimeout(() => {
          window.URL.revokeObjectURL(url);
        }, 1000);
        this.cvViewing = false;
      },
      error: (err: any) => {
        console.error('Error viewing CV:', err);
        this.cvViewing = false;

        // Try to read the error blob for more details
        if (err.error instanceof Blob) {
          err.error.text().then((errorText: string) => {
            try {
              const errorJson = JSON.parse(errorText);
              console.error('Server error details:', errorJson);
            } catch (e) {
              console.error('Raw error text:', errorText);
            }
          });
        }

        // Provide more specific error messages
        let errorMessage = 'Failed to view CV. Please try again.';
        if (err.status === 403) {
          errorMessage = 'You do not have permission to view this CV.';
        } else if (err.status === 404) {
          errorMessage = 'CV not found. The user may not have uploaded a CV yet.';
        } else if (err.status === 401) {
          errorMessage = 'Your session has expired. Please log in again.';
        } else if (err.status === 500) {
          errorMessage = 'Server error occurred. The CV file may not exist or there is a server issue.';
        }

        alert(errorMessage);
      }
    });
  }

  openImageViewer(imageUrl: string): void {
    this.selectedImageUrl = imageUrl;
    this.showImageViewer = true;
  }

  closeImageViewer(): void {
    this.showImageViewer = false;
    this.selectedImageUrl = null;
  }

  loadProfileImageWithAuth(userId: number): void {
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

  getProfileImageUrl(userId: number, fallbackUrl?: string): string {
    // First try the loaded blob URL
    if (this.profileImageBlobUrls[userId]) {
      return this.profileImageBlobUrls[userId];
    }

    // Then try the provided fallback URL from user data
    if (fallbackUrl) {
      return fallbackUrl;
    }

    // Finally, use the default avatar
    return '/images/default-avatar.svg';
  }

  ngOnDestroy(): void {
    // Cleanup blob URLs to prevent memory leaks
    Object.values(this.profileImageBlobUrls).forEach(url => {
      URL.revokeObjectURL(url);
    });
  }
}
