import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ApiService } from '../../../core/services/api.service';
import { DashboardStats, Activity, Event, Poll } from '../../../core/models/dashboard.model';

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
}
