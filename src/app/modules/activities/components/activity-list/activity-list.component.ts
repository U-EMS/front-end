import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil, switchMap } from 'rxjs/operators';
import { Activity, ActivityCategory } from '../../../../core/models/activity.model';
import { ActivityService } from '../../../../core/services/activity.service';
import { AuthService } from '../../../../core/services/auth.service';
import { ApiService } from '../../../../core/services/api.service';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { ActivityCreateComponent } from '../activity-create/activity-create.component';
import { EditActivityDialogComponent } from '../edit-activity-dialog/edit-activity-dialog.component';
import { ActivityCardComponent } from './activity-card/activity-card.component';
import { EventService } from '../../../events/services/event.service';
import { ActivityStructureUploadComponent } from '../activity-structure-upload/activity-structure-upload.component';

@Component({
  selector: 'app-activity-list',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, ActivityCreateComponent, EditActivityDialogComponent, ActivityCardComponent, ActivityStructureUploadComponent],
  templateUrl: './activity-list.component.html',
})
export class ActivityListComponent implements OnInit, OnDestroy {
  activities: Activity[] = [];
  allActivities: Activity[] = []; // Store all activities for filtering
  categories: ActivityCategory[] = [];
  selectedCategory: string = 'all';
  loading = true;
  error: string | null = null;
  searchTerm: string = '';
  showCreateDialog: boolean = false;
  showEditDialog: boolean = false;
  showStructureUploadDialog: boolean = false;
  selectedActivity: Activity | null = null;
  activitiesCount: number = 0;
  enabledFilter: string = 'all'; // 'all', 'enabled', 'disabled'
  private destroy$ = new Subject<void>();

  constructor(
    private activityService: ActivityService,
    private router: Router,
    private authService: AuthService,
    private apiService: ApiService,
    private eventService: EventService
  ) { }

  ngOnInit(): void {
    this.loadCategories();
    this.loadActivities();
    this.loadActivitiesCount();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadCategories(): void {
    // Static categories matching the activity create component
    this.categories = [
      { id: 1, name: 'technology', description: 'Technology related activities', color: '#8B5CF6' },
      { id: 2, name: 'sports', description: 'Sports and fitness activities', color: '#10B981' },
      { id: 3, name: 'arts', description: 'Arts and creative activities', color: '#EC4899' },
      { id: 4, name: 'academic', description: 'Academic and educational activities', color: '#3B82F6' },
      { id: 5, name: 'social', description: 'Social and community activities', color: '#F43F5E' },
      { id: 6, name: 'cultural', description: 'Cultural and diversity activities', color: '#F59E0B' }
    ];
  }

  loadActivities(): void {
    this.loading = true;
    this.error = null;

    // Always fetch all activities from backend
    this.activityService.getActivities(undefined).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (activities) => {
        // Fetch president names for activities that have presidentId but no presidentName
        this.fetchPresidentNames(activities).then(updatedActivities => {
          this.allActivities = updatedActivities;
          this.applyFilters();
          this.loadEventCountsForActivities(updatedActivities);
          this.loadMemberCountsForActivities(updatedActivities);
          this.loading = false;
        });
      },
      error: (error) => {
        console.error('Error loading activities:', error);
        this.error = 'Failed to load activities';
        this.loading = false;
      }
    });
  }

  private loadEventCountsForActivities(activities: Activity[]): void {
    activities.forEach(activity => {
      this.eventService.getEventsByActivity(activity.id).pipe(
        takeUntil(this.destroy$)
      ).subscribe({
        next: (events) => {
          activity.eventCount = events.length;
        },
        error: (err) => {
          console.error(`Error loading events for activity ${activity.id}:`, err);
          activity.eventCount = 0;
        }
      });
    });
  }

  private loadMemberCountsForActivities(activities: Activity[]): void {
    activities.forEach(activity => {
      this.activityService.getMemberCount(activity.id).pipe(
        takeUntil(this.destroy$)
      ).subscribe({
        next: (response) => {
          activity.memberCount = response.memberCount;
        },
        error: (err) => {
          console.error(`Error loading member count for activity ${activity.id}:`, err);
          // Set default value of 0 when API fails
          activity.memberCount = 0;
        }
      });
    });
  }


  private async fetchPresidentNames(activities: Activity[]): Promise<Activity[]> {
    const activitiesWithNullPresidents = activities.filter(activity =>
      activity.presidentId && !activity.presidentName
    );

    if (activitiesWithNullPresidents.length === 0) {
      return activities;
    }

    // Fetch president names for each activity that needs it
    const fetchPromises = activitiesWithNullPresidents.map(async activity => {
      try {
        const president = await this.apiService.get<any>(`/admin/students/${activity.presidentId}`).toPromise();
        activity.presidentName = president.fullName || 'Unknown President';
      } catch (error) {
        console.error(`Error fetching president ${activity.presidentId}:`, error);
        activity.presidentName = 'Unknown President';
      }
      return activity;
    });

    await Promise.all(fetchPromises);
    return activities;
  }

  onCategoryChange(category: string): void {
    this.selectedCategory = category;
    this.applyFilters();
  }

  onSearchChange(): void {
    this.applyFilters();
  }

  onEnabledFilterChange(filter: string): void {
    this.enabledFilter = filter;
    this.applyFilters();
  }

  private applyFilters(): void {
    let filtered = this.allActivities;

    // Apply enabled/disabled filter for super admin
    if (this.authService.isSuperAdmin() && this.enabledFilter !== 'all') {
      if (this.enabledFilter === 'enabled') {
        filtered = filtered.filter(activity => activity.enabled !== false);
      } else if (this.enabledFilter === 'disabled') {
        filtered = filtered.filter(activity => activity.enabled === false);
      }
    } else if (!this.authService.isSuperAdmin()) {
      // For non-admin users, only show enabled activities
      filtered = filtered.filter(activity => activity.enabled !== false);
    }

    // Apply category filter
    if (this.selectedCategory !== 'all') {
      filtered = filtered.filter(activity =>
        activity.category?.toLowerCase() === this.selectedCategory.toLowerCase()
      );
    }

    // Apply search filter
    if (this.searchTerm.trim()) {
      const searchLower = this.searchTerm.toLowerCase();
      filtered = filtered.filter(activity =>
        activity.name.toLowerCase().includes(searchLower) ||
        activity.description.toLowerCase().includes(searchLower)
      );
    }

    this.activities = filtered;
  }

  private filterActivities(activities: Activity[]): Activity[] {
    let filtered = activities;

    // Filter by search term
    if (this.searchTerm.trim()) {
      const searchLower = this.searchTerm.toLowerCase();
      filtered = filtered.filter(activity =>
        activity.name.toLowerCase().includes(searchLower) ||
        activity.description.toLowerCase().includes(searchLower)
      );
    }

    return filtered;
  }

  viewActivityDetails(activityId: number): void {
    this.router.navigate(['/activities', activityId]);
  }

  joinActivity(activityId: number): void {
    this.activityService.joinActivity(activityId).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: () => {
        // Refresh activities to update member count
        this.loadActivities();
      },
      error: (error) => {
        console.error('Error joining activity:', error);
      }
    });
  }

  getCategoryColor(category: string): string {
    const categoryObj = this.categories.find(cat => cat.name === category);
    return categoryObj?.color || '#6366f1';
  }

  openCreateDialog(): void {
    this.showCreateDialog = true;
  }

  closeCreateDialog(): void {
    this.showCreateDialog = false;
  }

  onActivityCreated(): void {
    this.loadActivities();
    this.loadActivitiesCount();
  }

  loadActivitiesCount(): void {
    this.activityService.getActivitiesCount().pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (count) => {
        this.activitiesCount = count;
      },
      error: (error) => {
        console.error('Error loading activities count:', error);
        this.activitiesCount = 0;
      }
    });
  }

  isSuperAdmin(): boolean {
    return this.authService.isSuperAdmin();
  }

  // Check if current user is the president of this activity
  isCurrentUserPresident(activity: Activity): boolean {
    const currentUser = this.authService.getCurrentUser();
    if (!currentUser || !activity.presidentName) {
      return false;
    }

    // Compare current user's name with activity's president name
    return currentUser.fullName === activity.presidentName;
  }

  // Edit activity - open dialog
  editActivity(activity: Activity, event: MouseEvent): void {
    event.stopPropagation(); // Prevent card click navigation

    this.selectedActivity = activity;
    this.showEditDialog = true;
  }

  // Show tree structure for activity
  showActivityTree(activity: Activity, event: MouseEvent): void {
    event.stopPropagation(); // Prevent card click navigation

    // Navigate to tree page with activity parameters
    this.router.navigate(['/activities/tree', activity.id, activity.name]);
  }

  // Dialog methods
  closeEditDialog(): void {
    this.showEditDialog = false;
    this.selectedActivity = null;
  }

  saveActivity(formData: any): void {
    if (!this.selectedActivity) return;

    const updateData = {
      name: formData.name,
      description: formData.description,
      category: formData.category,
      vision: formData.vision,
      mission: formData.mission,
      presidentId: this.selectedActivity.presidentId // Include presidentId as required by backend
    };

    this.apiService.put(`/student-activities/${this.selectedActivity.id}`, updateData).subscribe({
      next: (updatedActivity: any) => {
        // Update the activity in the list
        const index = this.activities.findIndex(a => a.id === this.selectedActivity!.id);
        if (index !== -1) {
          this.activities[index] = updatedActivity;
          this.allActivities[index] = updatedActivity;
        }

        this.closeEditDialog();
      },
      error: (err: any) => {
        console.error('Error updating activity:', err);
        console.error('Error details:', err.error);
        // Handle error (show toast, etc.)
      }
    });
  }

  // Toggle activity status (super admin only) - only disable functionality
  toggleActivityStatus(activity: Activity, event: MouseEvent): void {
    event.stopPropagation(); // Prevent card click navigation

    if (!this.isSuperAdmin()) {
      console.error('Only super admin can disable activity');
      return;
    }

    if (!activity.enabled) {
      // Already disabled, do nothing
      return;
    }

    this.activityService.updateActivityEnabledStatus(activity.id, false).subscribe({
      next: (updatedActivity: any) => {
        // Update activity in both arrays
        const index = this.allActivities.findIndex(a => a.id === activity.id);
        if (index !== -1) {
          this.allActivities[index] = { ...this.allActivities[index], enabled: false };
        }

        const displayIndex = this.activities.findIndex(a => a.id === activity.id);
        if (displayIndex !== -1) {
          this.activities[displayIndex] = { ...this.activities[displayIndex], enabled: false };
        }

        // Re-apply filters to update visibility
        this.applyFilters();
      },
      error: (err: any) => {
        console.error('Error disabling activity:', err);
        // Handle error (show toast, etc.)
      }
    });
  }

  // Upload activity structure - open dialog
  uploadActivityStructure(activity: Activity, event: MouseEvent): void {
    event.stopPropagation(); // Prevent card click navigation

    this.selectedActivity = activity;
    this.showStructureUploadDialog = true;
  }

  // Close structure upload dialog
  closeStructureUploadDialog(): void {
    this.showStructureUploadDialog = false;
    this.selectedActivity = null;
  }

  // Handle successful structure upload
  onStructureUploaded(): void {
    // Refresh activities to show updated structure
    this.loadActivities();
    this.closeStructureUploadDialog();
  }

  onSkippedRowsImportComplete(): void {
    // Handle skipped rows import completion if needed
    console.log('Skipped rows import completed');
  }
}
