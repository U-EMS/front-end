import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { Event, EventStatus } from '../../../core/models/event.model';

@Injectable({
    providedIn: 'root'
})
export class EventService {
    private readonly endpoint = '/events';

    constructor(private apiService: ApiService) { }

    getAllEvents(): Observable<any[]> {
        return this.apiService.get<any[]>(this.endpoint);
    }

    getPublicEvents(): Observable<any[]> {
        return this.apiService.get<any[]>(`${this.endpoint}/public`);
    }

    getEventById(id: number): Observable<any> {
        return this.apiService.get<any>(`${this.endpoint}/${id}`);
    }

    getEventsByActivity(activityId: number): Observable<any[]> {
        return this.apiService.get<any[]>(`${this.endpoint}/activity/${activityId}`);
    }

    createEvent(eventData: any): Observable<any> {
        return this.apiService.post<any>(this.endpoint, eventData);
    }

    updateEvent(id: number, eventData: any): Observable<any> {
        return this.apiService.put<any>(`${this.endpoint}/${id}`, eventData);
    }

    deleteEvent(id: number): Observable<void> {
        return this.apiService.delete<void>(`${this.endpoint}/${id}`);
    }

    getTotalEventCount(): Observable<{ totalEvents: number }> {
        return this.apiService.get<{ totalEvents: number }>(`${this.endpoint}/count`);
    }

    getEventCountByActivity(activityId: number): Observable<{ activityId: number, eventCount: number }> {
        return this.apiService.get<{ activityId: number, eventCount: number }>(`${this.endpoint}/count/activity/${activityId}`);
    }

    getEventsByStatus(status: EventStatus): Observable<Event[]> {
        return this.apiService.get<Event[]>(`${this.endpoint}/status/${status}`);
    }

    joinEvent(eventId: number): Observable<{ message: string }> {
        console.log('EventService: Joining event with ID:', eventId);
        console.log('EventService: Making POST request to:', `${this.endpoint}/${eventId}/join`);
        return this.apiService.post<{ message: string }>(`${this.endpoint}/${eventId}/join`, {});
    }

    leaveEvent(eventId: number): Observable<{ message: string }> {
        console.log('EventService: Leaving event with ID:', eventId);
        console.log('EventService: Making DELETE request to:', `${this.endpoint}/${eventId}/join`);
        return this.apiService.delete<{ message: string }>(`${this.endpoint}/${eventId}/join`);
    }

    getJoinedCount(eventId: number): Observable<{ joinedCount: number }> {
        console.log('EventService: Getting joined count for event ID:', eventId);
        console.log('EventService: Making GET request to:', `${this.endpoint}/${eventId}/joined-count`);
        return this.apiService.get<{ joinedCount: number }>(`${this.endpoint}/${eventId}/joined-count`);
    }
}
