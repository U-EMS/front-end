import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { catchError } from 'rxjs/operators';
import { of, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { Router } from '@angular/router';
import { HeaderComponent } from '../../shared/components/header/header.component';
import { StatsCardsComponent } from './components/stats-cards/stats-cards.component';
import { User } from '../../core/models';
import { DashboardStats, Event } from '../../core/models/dashboard.model';
import { AuthService } from '../../core/services/auth.service';
import { DashboardService } from './services/dashboard.service';


@Component({
    selector: 'app-dashboard',
    standalone: true,
    imports: [CommonModule, DatePipe, HeaderComponent, StatsCardsComponent],
    templateUrl: './dashboard.component.html',
})
export class DashboardComponent implements OnInit, OnDestroy {
    currentUser: User | null = null;
    dashboardStats: DashboardStats = {
        totalActivities: 0,
        totalEvents: 0,
        upcomingEvents: 0,
        activePolls: 0
    };
    studentActivitiesCount: number = 0;
    upcomingEventsCount: number = 0;
    upcomingEventsList: Event[] = [];
    upcomingEventsLoading: boolean = true; // Separate loading state for upcoming events
    loading = true;
    error: string | null = null;
    private destroy$ = new Subject<void>();

    constructor(
        private authService: AuthService,
        private dashboardService: DashboardService,
        private router: Router
    ) { }

    ngOnInit(): void {
        this.loadCurrentUser();
        this.loadDashboardData();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    loadCurrentUser(): void {
        this.authService.currentUser$.pipe(
            takeUntil(this.destroy$)
        ).subscribe(user => {
            this.currentUser = user;
        });
    }

    loadDashboardData(): void {
        this.loading = true;
        this.error = null;

        // Load all dashboard data in parallel


        // Load student activities count
        this.dashboardService.getStudentActivitiesCount().pipe(
            catchError(error => {
                console.error('Error loading student activities count:', error);
                return of(0);
            })
        ).subscribe(count => {
            this.studentActivitiesCount = count;
        });

        // Load upcoming events
        this.dashboardService.getUpcomingEvents().pipe(
            catchError(error => {
                console.error('Error loading upcoming events:', error);
                this.error = 'Failed to load upcoming events';
                this.upcomingEventsLoading = false;
                return of([]);
            })
        ).subscribe((events: Event[]) => {
            console.log('Upcoming events received:', events);
            this.upcomingEventsList = events;
            this.upcomingEventsLoading = false;
        });

        // Load total events count
        this.dashboardService.getTotalEventsCount().pipe(
            catchError(error => {
                console.error('Error loading total events count:', error);
                return of({ totalEvents: 0 });
            })
        ).subscribe(data => {
            this.dashboardStats.totalEvents = data.totalEvents;
        });

        // Load upcoming events count
        this.dashboardService.getUpcomingEventsCount().pipe(
            catchError(error => {
                console.error('Error loading upcoming events count:', error);
                return of({ upcomingEventCount: 0 });
            })
        ).subscribe(data => {
            console.log('Upcoming events count received:', data);
            this.upcomingEventsCount = data.upcomingEventCount;
            this.dashboardStats.upcomingEvents = data.upcomingEventCount;
            this.loading = false; // Set loading to false here
        });
    }

    private getDefaultStats(): DashboardStats {
        return {
            totalActivities: 0,
            totalEvents: 0,
            upcomingEvents: 0,
            activePolls: 0
        };
    }

    onEventClick(event: Event): void {
        console.log('Navigating to event details for event:', event.name, 'ID:', event.id);
        this.router.navigate(['/events', event.id]);
    }
}