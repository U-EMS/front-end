import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { Event } from '../../../core/models/event.model';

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
}
