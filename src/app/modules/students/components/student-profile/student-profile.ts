import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, switchMap, of } from 'rxjs';
import { User } from '../../../../core/models/user.model';
import { UserService } from '../../services/user.service';
import { AuthService } from '../../../../core/services/auth.service';
import { RoleService, CurrentUserRolesResponse } from '../../../../core/services/role.service';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { EditProfileDialogComponent } from './edit-profile-dialog/edit-profile-dialog.component';

@Component({
  selector: 'app-student-profile',
  standalone: true,
  imports: [CommonModule, HeaderComponent, EditProfileDialogComponent],
  templateUrl: './student-profile.html',
  providers: [UserService]
})
export class StudentProfile implements OnInit {
  student$!: Observable<User | null>;
  loading = true;
  error: string | null = null;
  isCurrentUserProfile = false;
  showEditDialog = false;
  currentUserData: any = null;
  roleData$!: Observable<CurrentUserRolesResponse>;
  loadingRoles = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private userService: UserService,
    private authService: AuthService,
    private roleService: RoleService
  ) { }

  ngOnInit(): void {
    const routeUrl = this.router.url;
    console.log('Profile component initialized, route:', routeUrl);

    if (routeUrl.includes('/profile')) {
      // This is the current user's profile - use auth service data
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
    // Refresh the current user data from the backend
    if (this.isCurrentUserProfile) {
      this.loadCurrentUserData();
    } else {
      // Refresh the student data by ID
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
}
