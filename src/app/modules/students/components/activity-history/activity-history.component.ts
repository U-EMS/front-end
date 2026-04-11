import { Component, Input, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Observable, of, Subscription } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Router } from '@angular/router';
import { StudentActivityHistoryDTO } from '../../../../core/models/student-activity-history.model';
import { StudentActivityHistoryService } from '../../../../core/services/student-activity-history.service';

@Component({
  selector: 'app-activity-history',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './activity-history.component.html',
  styleUrls: ['./activity-history.component.css']
})
export class ActivityHistoryComponent implements OnInit, OnDestroy {
  @Input() userId?: number;
  @Input() isCurrentUserProfile: boolean = false;

  activityHistory$!: Observable<StudentActivityHistoryDTO[]>;
  loading = true;
  error: string | null = null;

  private subscriptions: Subscription[] = [];

  constructor(
    private activityHistoryService: StudentActivityHistoryService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.loadActivityHistory();
  }

  loadActivityHistory(): void {
    this.loading = true;
    this.error = null;

    let observable: Observable<StudentActivityHistoryDTO[]>;

    if (this.isCurrentUserProfile || !this.userId) {
      // Get current user's activity history
      observable = this.activityHistoryService.getCurrentUserActivityHistory();
    } else {
      // Get activity history for specific user
      observable = this.activityHistoryService.getActivityHistoryForUser(this.userId);
    }

    this.activityHistory$ = observable.pipe(
      catchError((error) => {
        console.error('Error loading activity history:', error);
        this.error = 'Failed to load activity history';
        this.loading = false;
        return of([]);
      })
    );

    // Subscribe to handle loading state
    const subscription = this.activityHistory$.subscribe({
      next: () => {
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });

    this.subscriptions.push(subscription);
  }

  formatCategory(category: string): string {
    if (!category) {
      return 'Unknown';
    }

    // Convert category enum to display format
    const categoryMap: { [key: string]: string } = {
      'SPORTS': 'Sports',
      'CULTURAL': 'Cultural',
      'ACADEMIC': 'Academic',
      'SOCIAL': 'Social',
      'TECHNICAL': 'Technical',
      'VOLUNTEER': 'Volunteer',
      'ARTS': 'Arts',
      'MUSIC': 'Music',
      'DRAMA': 'Drama',
      'DEBATE': 'Debate',
      'OTHER': 'Other'
    };

    return categoryMap[category] || category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  }

  formatDate(dateString: string): string {
    if (!dateString) {
      return 'Unknown date';
    }

    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      return 'Invalid date';
    }

    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  getRoleBadges(roles: any): string[] {
    const badges: string[] = [];

    if (!roles) {
      return badges;
    }

    if (roles.president) badges.push('President');
    if (roles.webManager) badges.push('Web Manager');
    if (roles.director) badges.push('Director');
    if (roles.committeeHead) badges.push('Committee Head');

    return badges;
  }

  getCommitteeMemberships(committeeMemberships: any[]): string[] {
    if (!committeeMemberships || committeeMemberships.length === 0) {
      return [];
    }

    return committeeMemberships
      .filter(membership => membership && (membership.member || membership.head || membership.director))
      .map(membership => {
        let prefix = '';
        if (membership.head) {
          prefix = 'Head of ';
        } else if (membership.director) {
          prefix = 'Director of ';
        }
        return prefix + (membership.committeeName || 'Unknown Committee');
      });
  }

  navigateToActivityDetail(activityId: number): void {
    this.router.navigate(['/activities', activityId]);
  }

  ngOnDestroy(): void {
    // Clean up subscriptions
    this.subscriptions.forEach(subscription => subscription.unsubscribe());
  }
}
