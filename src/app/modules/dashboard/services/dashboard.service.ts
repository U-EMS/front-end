import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { ApiService } from '../../../core/services/api.service';
import { DashboardStats, Activity, Event, Poll, ParticipationPerYearDTO } from '../../../core/models/dashboard.model';

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  constructor(private apiService: ApiService) { }



  getStudentActivitiesCount(): Observable<number> {
    return this.apiService.get<number>('/student-activities/count');
  }

  getUpcomingEvents(): Observable<Event[]> {
    console.log('Calling upcoming events API: /events/status/UPCOMING');
    return this.apiService.get<Event[]>('/events/status/UPCOMING').pipe(
      catchError((error: any) => {
        console.error('Error loading upcoming events:', error);
        throw error;
      })
    );
  }

  getActivePolls(): Observable<Poll[]> {
    return this.apiService.get<Poll[]>('/dashboard/polls/active');
  }

  getTotalEventsCount(): Observable<{ totalEvents: number }> {
    return this.apiService.get<{ totalEvents: number }>('/events/count');
  }

  getUpcomingEventsCount(): Observable<{ upcomingEventCount: number }> {
    console.log('Calling upcoming events count API: /events/count/upcoming');
    return this.apiService.get<{ upcomingEventCount: number }>('/events/count/upcoming').pipe(
      catchError((error: any) => {
        console.error('Error loading upcoming events count:', error);
        throw error;
      })
    );
  }

  getYearlyParticipation(): Observable<ParticipationPerYearDTO[]> {
    console.log('Calling participation API: /participation/per-year');
    return this.apiService.get<ParticipationPerYearDTO[]>('/participation/per-year').pipe(
      catchError((error: any) => {
        console.error('Error loading yearly participation data:', error);
        console.error('Error status:', error.status);
        console.error('Error message:', error.message);

        // Return default data on error so the stats card still shows
        return of([
          { year: new Date().getFullYear() - 2, totalEventParticipation: 0, totalPollParticipation: 0, totalParticipation: 0 },
          { year: new Date().getFullYear() - 1, totalEventParticipation: 0, totalPollParticipation: 0, totalParticipation: 0 },
          { year: new Date().getFullYear(), totalEventParticipation: 0, totalPollParticipation: 0, totalParticipation: 0 }
        ]);
      })
    );
  }
}
