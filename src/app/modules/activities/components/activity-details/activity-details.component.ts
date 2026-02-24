import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, switchMap, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Activity, ActivityCategory } from '../../../../core/models/activity.model';
import { ActivityService } from '../../../../core/services/activity.service';
import { AuthService } from '../../../../core/services/auth.service';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { ActivityCommitteesComponent } from "./activity-committees/activity-committees.component";
import { ActivityStructureComponent } from "./activity-structure/activity-structure.component";
import { AddDirectorDialogComponent } from "./add-director-dialog/add-director-dialog.component";
import { ActivityCardComponent } from '../activity-list/activity-card/activity-card.component';
import { AddEventDialog } from '../../../events/components/add-event-dialog/add-event-dialog';
import { EventService } from '../../../events/services/event.service';
import { ActivityEventsComponent } from './activity-events/activity-events.component';

@Component({
  selector: 'app-activity-details',
  standalone: true,
  imports: [CommonModule, HeaderComponent, ActivityCommitteesComponent, ActivityStructureComponent, AddDirectorDialogComponent, ActivityCardComponent, AddEventDialog, ActivityEventsComponent],
  templateUrl: './activity-details.component.html'
})
export class ActivityDetailsComponent implements OnInit {
  activity$!: Observable<Activity | null>;
  activity: Activity | null = null;
  loading = true;
  error: string | null = null;
  showAddDirectorDialog = false;
  showAddEventDialog = false;
  isCurrentUserPresident = false;
  editMode = false;
  selectedEventForEdit: any | null = null;
  categories: ActivityCategory[] = [];
  activitiesCount: number = 18; // Using the same value as in the original header
  memberCount: number = 0; // New property for member count

  @ViewChild('activityEvents') activityEvents!: ActivityEventsComponent;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private activityService: ActivityService,
    private authService: AuthService,
    private eventService: EventService
  ) { }

  ngOnInit(): void {
    this.loadCategories();
    this.loadActivityData();

    // Refresh data when route parameters change (e.g., when navigating back after edit)
    this.route.paramMap.subscribe(() => {
      this.loadActivityData();
    });
  }

  loadCategories(): void {
    // Static categories matching the activity list component
    this.categories = [
      { id: 1, name: 'technology', description: 'Technology related activities', color: '#3b82f6' },
      { id: 2, name: 'sports', description: 'Sports and fitness activities', color: '#10b981' },
      { id: 3, name: 'arts', description: 'Arts and creative activities', color: '#f59e0b' },
      { id: 4, name: 'Academic', description: 'Academic and educational activities', color: '#8b5cf6' },
      { id: 5, name: 'social', description: 'Social and community activities', color: '#ef4444' },
      { id: 6, name: 'cultural', description: 'Cultural and diversity activities', color: '#ec4899' }
    ];
  }

  private loadActivityData(): void {
    this.loading = true;
    this.error = null;

    this.activity$ = this.route.paramMap.pipe(
      switchMap(params => {
        const id = params.get('id');
        if (id) {
          return this.activityService.getActivityById(+id).pipe(
            catchError(error => {
              this.error = 'Failed to load activity details';
              this.loading = false;
              return of(null);
            })
          );
        }
        this.error = 'Activity ID not found';
        this.loading = false;
        return of(null);
      })
    );

    this.activity$.subscribe(activity => {
      this.activity = activity;
      if (activity) {
        this.loading = false;
        this.checkIfCurrentUserIsPresident(activity);
        this.loadActivityEventCount(activity.id);
        this.loadMemberCount(activity.id);
      }
    });
  }

  private loadActivityEventCount(activityId: number): void {
    this.eventService.getEventsByActivity(activityId).subscribe({
      next: (events: any[]) => {
        this.activitiesCount = events.length;
      },
      error: (err: any) => {
        console.error('Error loading activity events:', err);
        this.activitiesCount = 0;
      }
    });
  }

  private loadMemberCount(activityId: number): void {
    this.activityService.getMemberCount(activityId).subscribe({
      next: (response: { memberCount: number }) => {
        this.memberCount = response.memberCount;
      },
      error: (err: any) => {
        console.error('Error loading member count:', err);
        // Set default value of 0 when API fails
        this.memberCount = 0;
      }
    });
  }

  getInitials(name: string): string {
    if (!name) return '';
    const parts = name.split(' ');
    if (parts.length > 1) {
      return parts[0].charAt(0).toUpperCase() + parts[1].charAt(0).toUpperCase();
    } else if (parts.length === 1) {
      return parts[0].charAt(0).toUpperCase();
    }
    return '';
  }

  getActivityColor(name: string): string {
    const colors = [
      '#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#ec4899'
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash % colors.length);
    return colors[index];
  }

  joinActivity(activityId: number): void {
    this.activityService.joinActivity(activityId).subscribe({
      next: () => {
        // Refresh the activity details
        this.ngOnInit();
      },
      error: (error) => {
        console.error('Error joining activity:', error);
      }
    });
  }

  leaveActivity(activityId: number): void {
    this.activityService.leaveActivity(activityId).subscribe({
      next: () => {
        // Refresh the activity details
        this.ngOnInit();
      },
      error: (error) => {
        console.error('Error leaving activity:', error);
      }
    });
  }

  goBack(): void {
    this.router.navigate(['/activities']);
  }

  getPresidentInitials(fullName?: string): string {
    if (!fullName) return 'N/A';
    return fullName
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  getCategoryColor(category: string): string {
    const categoryColors: { [key: string]: string } = {
      'technology': '#3b82f6',
      'sports': '#10b981',
      'arts': '#f59e0b',
      'academic': '#8b5cf6',
      'social': '#ef4444',
      'cultural': '#ec4899'
    };
    return categoryColors[category.toLowerCase()] || '#8b5cf6';
  }

  getActivityRequirements(): string[] {
    // This method will be called from the template with the activity context
    return [];
  }

  getActivityRequirementsForActivity(activity: Activity): string[] {
    // Use real requirements from activity if available, otherwise use defaults
    if (activity.requirements && activity.requirements.length > 0) {
      return activity.requirements;
    }

    return this.getDefaultRequirements(activity.category);
  }

  refreshActivity(): void {
    if (this.activity) {
      this.activityService.getActivityById(this.activity.id).subscribe({
        next: (updatedActivity) => {
          this.activity = updatedActivity;
          this.activity$ = of(updatedActivity);
        },
        error: (error) => {
          console.error('Error refreshing activity:', error);
        }
      });
    }
  }

  // Helper method to get requirements when activity is loaded
  private getDefaultRequirements(category?: string): string[] {
    const categoryRequirements: { [key: string]: string[] } = {
      'technology': [
        'Basic programming knowledge',
        'Laptop with required software',
        'Attendance at weekly meetings',
        'Willingness to learn new technologies'
      ],
      'sports': [
        'Physical fitness clearance',
        'Proper sports equipment',
        'Commitment to regular practice',
        'Teamwork and sportsmanship'
      ],
      'arts': [
        'Creative portfolio or samples',
        'Basic art supplies',
        'Participation in exhibitions',
        'Openness to feedback'
      ],
      'academic': [
        'Minimum GPA requirement',
        'Academic references',
        'Research interest',
        'Regular attendance'
      ],
      'social': [
        'Communication skills',
        'Event planning experience',
        'Community service hours',
        'Leadership potential'
      ],
      'cultural': [
        'Cultural awareness',
        'Language proficiency',
        'Performance skills',
        'Respect for diversity'
      ]
    };

    const categoryKey = category?.toLowerCase();
    if (categoryKey && categoryKey in categoryRequirements) {
      return categoryRequirements[categoryKey];
    }

    return [
      'Basic knowledge of ' + (category || 'the activity'),
      'Commitment to attend weekly meetings',
      'Willingness to participate in events',
      'Positive attitude and teamwork'
    ];
  }

  checkIfCurrentUserIsPresident(activity: Activity): void {
    const currentUser = this.authService.getCurrentUser();
    if (currentUser && activity.presidentName) {
      this.isCurrentUserPresident = currentUser.fullName === activity.presidentName;
    } else {
      this.isCurrentUserPresident = false;
    }
  }

  viewActivityDetails(activityId: number): void {
    // Already on the details page, so no navigation needed
    // Could scroll to top or refresh if needed
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  editActivity(activity: Activity, event: MouseEvent): void {
    event.stopPropagation();
    // Implement edit functionality if needed
    console.log('Edit activity:', activity);
  }

  navigateToAddEvent(): void {
    this.editMode = false;
    this.selectedEventForEdit = null;
    this.showAddEventDialog = true;
  }

  onEditEvent(event: any): void {
    this.editMode = true;
    this.selectedEventForEdit = event;
    this.showAddEventDialog = true;
  }

  onDeleteEvent(event: any): void {
    if (confirm(`Are you sure you want to delete the event "${event.title}"?`)) {
      this.eventService.deleteEvent(event.id).subscribe({
        next: () => {
          // Refresh the events list
          if (this.activityEvents) {
            this.activityEvents.loadEvents();
          }
        },
        error: (err) => {
          console.error('Error deleting event:', err);
          // Handle error - could show toast message
        }
      });
    }
  }

  closeAddEventDialog(): void {
    this.showAddEventDialog = false;
  }

  onEventSaved(event: any): void {
    console.log('Event created:', event);
    this.closeAddEventDialog();
    // Refresh the events list
    if (this.activityEvents) {
      this.activityEvents.loadEvents();
    }
  }

  openAddDirectorDialog(): void {
    this.showAddDirectorDialog = true;
  }

  closeAddDirectorDialog(): void {
    this.showAddDirectorDialog = false;
  }

  onDirectorAdded(): void {
    this.closeAddDirectorDialog();
    // Refresh activity data to show new director
    this.refreshActivity();
    // Also refresh the activity structure component
    setTimeout(() => {
      this.loadActivityData();
    }, 500);
  }

  addDirector(directorData: any): void {
    if (!this.activity) return;

    this.activityService.addDirector(this.activity.id, directorData).subscribe({
      next: () => {
        this.onDirectorAdded();
      },
      error: (err) => {
        console.error('Error adding director:', err);

        // Handle specific conflict error
        if (err.status === 409) {
          alert('This director is already assigned to this activity. Please select a different director.');
        } else if (err.status === 404) {
          alert('Activity or director not found. Please refresh and try again.');
        } else if (err.status === 403) {
          alert('You do not have permission to add directors to this activity.');
        } else {
          alert('Failed to add director. Please try again later.');
        }
      }
    });
  }
}
