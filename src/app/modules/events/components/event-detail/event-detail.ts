import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { EventService } from '../../services/event.service';
import { Event } from '../../../../core/models/event.model';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { EventHeaderComponent } from './event-header/event-header.component';
import { EventMetadataComponent } from './event-metadata/event-metadata.component';
import { EventActionsComponent } from './event-actions/event-actions.component';
import { EventBannerViewerComponent } from './event-banner-viewer/event-banner-viewer.component';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { TokenStorageService } from '../../../../core/services/token-storage.service';
import { EventPollsComponent } from './event-polls/event-polls.component';

@Component({
  selector: 'app-event-detail',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterModule, HeaderComponent, EventPollsComponent, EventHeaderComponent, EventMetadataComponent, EventActionsComponent, EventBannerViewerComponent],
  templateUrl: './event-detail.html',
  styleUrl: './event-detail.css',
})
export class EventDetail implements OnInit {
  event: Event | null = null;
  loading = true;
  error: string | null = null;
  joinedCount: number = 0;
  isJoined: boolean = false;
  joinLoading: boolean = false;
  leaveError: string | null = null;
  bannerViewerOpen = false;
  showCreatePollDialog: boolean = false;
  canCreatePoll: boolean = false;

  // Mock data for registration as it's not in the core model yet
  maxSpots = 200;
  registeredCount = 156;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private eventService: EventService,
    private tokenStorage: TokenStorageService
  ) { }

  ngOnInit(): void {
    this.updateCreatePollPermission();

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadEventDetails(+id);
    } else {
      this.error = 'Event ID not found';
      this.loading = false;
    }
  }

  loadEventDetails(id: number): void {
    this.loading = true;
    this.eventService.getEventById(id).subscribe({
      next: (data) => {
        this.event = data;
        this.updateCreatePollPermission();
        this.loading = false;
        // If the backend doesn't provide registered count, we use the mock
        if (data.registeredCount) {
          this.registeredCount = data.registeredCount;
        }
        if (data.maxSpots) {
          this.maxSpots = data.maxSpots;
        }
        // Load joined count for this event
        this.loadJoinedCount(id);
      },
      error: (err) => {
        console.error('Error loading event:', err);
        this.error = 'Failed to load event details';
        this.loading = false;
      }
    });
  }

  loadJoinedCount(eventId: number): void {
    this.eventService.getJoinedCount(eventId).pipe(
      catchError(error => {
        console.error('Error loading joined count:', error);
        return of({ joinedCount: 0 });
      })
    ).subscribe(data => {
      this.joinedCount = data.joinedCount;
      // Update registeredCount to match joinedCount for consistency
      this.registeredCount = data.joinedCount;
      console.log('Loaded joined count from joined_count column:', data.joinedCount);

      // Check if user has already joined this event (from localStorage)
      this.checkIfUserJoined(eventId);
    });
  }

  checkIfUserJoined(eventId: number): void {
    const joinedEvents = JSON.parse(localStorage.getItem('joinedEvents') || '[]');
    this.isJoined = joinedEvents.includes(eventId);
    console.log('User joined status for event', eventId, ':', this.isJoined);
  }

  saveJoinedEvent(eventId: number): void {
    const joinedEvents = JSON.parse(localStorage.getItem('joinedEvents') || '[]');
    if (!joinedEvents.includes(eventId)) {
      joinedEvents.push(eventId);
      localStorage.setItem('joinedEvents', JSON.stringify(joinedEvents));
    }
  }

  removeJoinedEvent(eventId: number): void {
    const joinedEvents = JSON.parse(localStorage.getItem('joinedEvents') || '[]');
    const index = joinedEvents.indexOf(eventId);
    if (index > -1) {
      joinedEvents.splice(index, 1);
      localStorage.setItem('joinedEvents', JSON.stringify(joinedEvents));
    }
  }

  joinEvent(): void {
    if (!this.event || this.event.id === undefined) return;

    console.log('Attempting to join event:', this.event.id);
    this.joinLoading = true;
    this.eventService.joinEvent(this.event.id).pipe(
      catchError(error => {
        console.error('Error joining event:', error);
        console.error('Full error details:', JSON.stringify(error, null, 2));
        this.joinLoading = false;
        return of(null);
      })
    ).subscribe(response => {
      if (response && this.event?.id !== undefined) {
        console.log('Join response:', response);
        this.isJoined = true;
        this.joinedCount++;
        this.registeredCount++;
        // Save to localStorage to persist the state
        this.saveJoinedEvent(this.event.id);
      }
      this.joinLoading = false;
    });
  }

  leaveEvent(): void {
    if (!this.event || this.event.id === undefined) return;

    if (!this.isJoined) {
      console.log('Cannot leave event: User is not joined');
      return;
    }

    console.log('Attempting to leave event:', this.event.id);
    this.joinLoading = true;
    this.leaveError = null;
    this.eventService.leaveEvent(this.event.id).pipe(
      catchError(error => {
        console.error('Error leaving event:', error);
        console.error('Full error details:', JSON.stringify(error, null, 2));
        this.joinLoading = false;

        // Handle specific error for participant tracking disabled
        if (error.error?.message?.includes('participant tracking table is disabled')) {
          this.leaveError = 'Leave functionality is currently disabled. Please contact an administrator to enable participant tracking.';
        } else {
          this.leaveError = 'Failed to leave event. Please try again later.';
        }

        return of(null);
      })
    ).subscribe(response => {
      if (response && this.event?.id !== undefined) {
        console.log('Leave response:', response);
        this.isJoined = false;
        this.joinedCount--;
        this.registeredCount--;
        // Remove from localStorage to persist the state
        this.removeJoinedEvent(this.event.id);
        this.leaveError = null;
      }
      this.joinLoading = false;
    });
  }

  getRegistrationProgress(): number {
    return (this.registeredCount / this.maxSpots) * 100;
  }

  getStatusColor(status: string): string {
    if (!status) return '#8B5CF6';
    const s = status.toLowerCase();
    switch (s) {
      case 'upcoming': return '#8B5CF6';
      case 'live': return '#10B981';
      case 'ended': return '#6B7280';
      case 'finished': return '#6B7280';
      default: return '#8B5CF6';
    }
  }

  getStatusText(status: string): string {
    if (!status) return 'Upcoming';
    const s = status.toLowerCase();
    switch (s) {
      case 'upcoming': return 'Upcoming';
      case 'live': return 'Live';
      case 'ended': return 'Ended';
      case 'finished': return 'Ended';
      default: return status.charAt(0).toUpperCase() + status.slice(1);
    }
  }

  goBack(): void {
    this.router.navigate(['/events']);
  }

  onBannerImageError(errorEvent: any): void {
    console.log('Banner image failed to load, falling back to default image.');
    const img = errorEvent.target as HTMLImageElement;
    if (!img.src.includes('default-event-banner.svg')) {
      img.src = '/images/default-event-banner.svg';
    } else {
      img.style.display = 'none';
    }
  }

  openBannerViewer(): void {
    this.bannerViewerOpen = true;
  }

  closeBannerViewer(): void {
    this.bannerViewerOpen = false;
  }

  isRegistrationDeadlinePassed(): boolean {
    if (!this.event?.deadline) return false;
    const deadline = new Date(this.event.deadline);
    const now = new Date();
    return deadline < now;
  }

  getBannerImageSrc(): string {
    if (!this.event?.id) {
      return '/images/default-event-banner.svg';
    }

    const bannerImage = this.event.bannerImage?.trim();
    if (bannerImage) {
      // Absolute URL can be used as-is.
      if (/^https?:\/\//i.test(bannerImage)) {
        return bannerImage;
      }

      // Avoid direct /uploads/* path (can be blocked by security); use controller endpoint.
      return this.eventService.getBannerImageUrl(this.event.id);
    }

    return '/images/default-event-banner.svg';
  }

  // Poll-related methods
  openCreatePollDialog(): void {
    this.showCreatePollDialog = true;
  }

  closeCreatePollDialog(): void {
    this.showCreatePollDialog = false;
  }

  onPollCreated(): void {
    this.closeCreatePollDialog();
    // The polls component will automatically refresh
  }

  viewPollResults(): void {
    if (this.event?.id) {
      this.router.navigate(['/events', this.event.id, 'poll-results']);
    }
  }

  private updateCreatePollPermission(): void {
    const user = this.tokenStorage.getUser();
    const roleCandidates: string[] = [
      ...(Array.isArray(user?.roles) ? user.roles : []),
      ...(user?.role ? [user.role] : []),
      ...this.extractRolesFromToken()
    ];

    const normalizedRoles = roleCandidates
      .filter((r): r is string => typeof r === 'string' && r.trim().length > 0)
      .map(r => r.trim().toUpperCase());

    const allowedRoles = new Set([
      'WEB_MANAGER',
      'WEBMANAGER',
      'ROLE_WEB_MANAGER',
      'ROLE_WEBMANAGER',
      'WEB MANAGER'
    ]);

    const isWebManager = normalizedRoles.some(role => allowedRoles.has(role));
    const isActivityPresident = this.isCurrentUserPresidentOfEventActivity(user);

    this.canCreatePoll = isWebManager || isActivityPresident;
  }

  private isCurrentUserPresidentOfEventActivity(user: any): boolean {
    if (!user || !this.event?.activity) {
      return false;
    }

    const activity: any = this.event.activity;
    const userId = Number(user.id);
    const userName = String(user.fullName || '').trim().toLowerCase();

    const presidentIdCandidates = [
      Number(activity?.presidentId),
      Number(activity?.president?.id)
    ].filter(id => Number.isFinite(id) && id > 0);

    if (Number.isFinite(userId) && userId > 0 && presidentIdCandidates.includes(userId)) {
      return true;
    }

    const presidentNameCandidates = [
      String(activity?.presidentName || '').trim().toLowerCase(),
      String(activity?.president?.fullName || '').trim().toLowerCase()
    ].filter(name => name.length > 0);

    return userName.length > 0 && presidentNameCandidates.includes(userName);
  }

  private extractRolesFromToken(): string[] {
    const token = this.tokenStorage.getToken();
    if (!token) {
      return [];
    }

    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        return [];
      }

      const payload = JSON.parse(atob(parts[1]));
      const candidates: unknown[] = [
        payload?.roles,
        payload?.authorities,
        payload?.role,
        payload?.authority
      ];

      return candidates.flatMap(value => {
        if (Array.isArray(value)) {
          return value.map(v => String(v));
        }
        if (typeof value === 'string' && value.trim().length > 0) {
          return [value];
        }
        return [];
      });
    } catch {
      return [];
    }
  }
}
