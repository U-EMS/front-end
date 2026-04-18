import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { ApiService } from '../../../core/services/api.service';
import { DashboardStats, Activity, Event, Poll, ParticipationPerYearDTO } from '../../../core/models/dashboard.model';

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  // Cache properties
  private cachedStudentActivitiesCount: number | null = null;
  private cachedUpcomingEvents: Event[] | null = null;
  private cachedTotalEventsCount: { totalEvents: number } | null = null;
  private cachedUpcomingEventsCount: { upcomingEventCount: number } | null = null;
  private cachedYearlyParticipation: ParticipationPerYearDTO[] | null = null;
  private cachedActivePolls: Poll[] | null = null;

  constructor(private apiService: ApiService) { }



  getStudentActivitiesCount(): Observable<number> {
    if (this.cachedStudentActivitiesCount !== null) {
      return of(this.cachedStudentActivitiesCount);
    }
    return this.apiService.get<number>('/student-activities/count').pipe(
      tap(data => this.cachedStudentActivitiesCount = data)
    );
  }

  getUpcomingEvents(): Observable<Event[]> {
    if (this.cachedUpcomingEvents !== null) {
      return of(this.cachedUpcomingEvents);
    }
    console.log('Calling upcoming events API: /events/status/UPCOMING');
    return this.apiService.get<Event[]>('/events/status/UPCOMING').pipe(
      tap(data => this.cachedUpcomingEvents = data),
      catchError((error: any) => {
        console.error('Error loading upcoming events:', error);
        throw error;
      })
    );
  }

  getActivePolls(): Observable<Poll[]> {
    if (this.cachedActivePolls !== null) {
      return of(this.cachedActivePolls);
    }
    return this.apiService.get<Poll[]>('/dashboard/polls/active').pipe(
      tap(data => this.cachedActivePolls = data)
    );
  }

  getTotalEventsCount(): Observable<{ totalEvents: number }> {
    if (this.cachedTotalEventsCount !== null) {
      return of(this.cachedTotalEventsCount);
    }
    return this.apiService.get<{ totalEvents: number }>('/events/count').pipe(
      tap(data => this.cachedTotalEventsCount = data)
    );
  }

  getUpcomingEventsCount(): Observable<{ upcomingEventCount: number }> {
    if (this.cachedUpcomingEventsCount !== null) {
      return of(this.cachedUpcomingEventsCount);
    }
    console.log('Calling upcoming events count API: /events/count/upcoming');
    return this.apiService.get<{ upcomingEventCount: number }>('/events/count/upcoming').pipe(
      tap(data => this.cachedUpcomingEventsCount = data),
      catchError((error: any) => {
        console.error('Error loading upcoming events count:', error);
        throw error;
      })
    );
  }

  getYearlyParticipation(): Observable<ParticipationPerYearDTO[]> {
    if (this.cachedYearlyParticipation !== null) {
      return of(this.cachedYearlyParticipation);
    }
    console.log('Calling participation API: /participation/per-year');
    return this.apiService.get<ParticipationPerYearDTO[]>('/participation/per-year').pipe(
      tap(data => this.cachedYearlyParticipation = data),
      catchError((error: any) => {
        console.error('Error loading yearly participation data:', error);
        console.error('Error status:', error.status);
        console.error('Error message:', error.message);

        // Return default data on error so stats card still shows
        return of([
          { year: new Date().getFullYear() - 2, totalEventParticipation: 0, totalPollParticipation: 0, totalParticipation: 0 },
          { year: new Date().getFullYear() - 1, totalEventParticipation: 0, totalPollParticipation: 0, totalParticipation: 0 },
          { year: new Date().getFullYear(), totalEventParticipation: 0, totalPollParticipation: 0, totalParticipation: 0 }
        ]);
      })
    );
  }

  // Method to clear all cache
  clearCache(): void {
    this.cachedStudentActivitiesCount = null;
    this.cachedUpcomingEvents = null;
    this.cachedTotalEventsCount = null;
    this.cachedUpcomingEventsCount = null;
    this.cachedYearlyParticipation = null;
    this.cachedActivePolls = null;
  }

  // Method to clear specific cache
  clearUpcomingEventsCache(): void {
    this.cachedUpcomingEvents = null;
    this.cachedUpcomingEventsCount = null;
  }
}
