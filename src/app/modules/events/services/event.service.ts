import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { ApiService } from '../../../core/services/api.service';
import { Event, EventStatus } from '../../../core/models/event.model';
import { environments } from '../../../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class EventService {
    private readonly endpoint = '/events';

    // Cache properties
    private cachedAllEvents: any[] | null = null;
    private cachedPublicEvents: Event[] | null = null;
    private cachedEventById: Map<number, any> = new Map();
    private cachedEventsByActivity: Map<number, any[]> = new Map();
    private cachedEventsByStatus: Map<string, Event[]> = new Map();
    private cachedTotalEventCount: { totalEvents: number } | null = null;
    private cachedEventCountByActivity: Map<number, { activityId: number, eventCount: number }> = new Map();
    private cachedJoinedCounts: Map<number, { joinedCount: number }> = new Map();

    constructor(private apiService: ApiService) { }

    getAllEvents(): Observable<any[]> {
        if (this.cachedAllEvents !== null) {
            return of(this.cachedAllEvents);
        }
        return this.apiService.get<any[]>(this.endpoint).pipe(
            tap(events => this.cachedAllEvents = events)
        );
    }

    getPublicEvents(): Observable<Event[]> {
        if (this.cachedPublicEvents !== null) {
            return of(this.cachedPublicEvents);
        }
        return this.apiService.get<Event[]>(`${this.endpoint}/public`).pipe(
            tap(events => this.cachedPublicEvents = events)
        );
    }

    getEventById(id: number): Observable<any> {
        if (this.cachedEventById.has(id)) {
            return of(this.cachedEventById.get(id)!);
        }
        return this.apiService.get<any>(`${this.endpoint}/${id}`).pipe(
            tap(event => this.cachedEventById.set(id, event))
        );
    }

    getEventsByActivity(activityId: number): Observable<any[]> {
        if (this.cachedEventsByActivity.has(activityId)) {
            return of(this.cachedEventsByActivity.get(activityId)!);
        }
        return this.apiService.get<any[]>(`${this.endpoint}/activity/${activityId}`).pipe(
            tap(events => this.cachedEventsByActivity.set(activityId, events))
        );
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
        if (this.cachedTotalEventCount !== null) {
            return of(this.cachedTotalEventCount);
        }
        return this.apiService.get<{ totalEvents: number }>(`${this.endpoint}/count`).pipe(
            tap(count => this.cachedTotalEventCount = count)
        );
    }

    getEventCountByActivity(activityId: number): Observable<{ activityId: number, eventCount: number }> {
        if (this.cachedEventCountByActivity.has(activityId)) {
            return of(this.cachedEventCountByActivity.get(activityId)!);
        }
        return this.apiService.get<{ activityId: number, eventCount: number }>(`${this.endpoint}/count/activity/${activityId}`).pipe(
            tap(count => this.cachedEventCountByActivity.set(activityId, count))
        );
    }

    getEventsByStatus(status: EventStatus): Observable<Event[]> {
        const statusKey = String(status);
        if (this.cachedEventsByStatus.has(statusKey)) {
            return of(this.cachedEventsByStatus.get(statusKey)!);
        }
        return this.apiService.get<Event[]>(`${this.endpoint}/status/${status}`).pipe(
            tap(events => this.cachedEventsByStatus.set(statusKey, events))
        );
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
        if (this.cachedJoinedCounts.has(eventId)) {
            return of(this.cachedJoinedCounts.get(eventId)!);
        }
        console.log('EventService: Getting joined count for event ID:', eventId);
        console.log('EventService: Making GET request to:', `${this.endpoint}/${eventId}/joined-count`);
        return this.apiService.get<{ joinedCount: number }>(`${this.endpoint}/${eventId}/joined-count`).pipe(
            tap(result => this.cachedJoinedCounts.set(eventId, result))
        );
    }

    uploadBannerImage(eventId: number, file: File): Observable<{ message: string }> {
        const formData = new FormData();
        formData.append('file', file);

        console.log('EventService: Uploading banner image for event ID:', eventId);
        return this.apiService.post<{ message: string }>(`${this.endpoint}/${eventId}/banner-image`, formData);
    }

    getBannerImage(eventId: number): Observable<Blob> {
        console.log('EventService: Getting banner image for event ID:', eventId);
        return this.apiService.getBlob(`${this.endpoint}/${eventId}/banner-image`);
    }

    getBannerImageUrl(eventId: number): string {
        return `${environments.apiUrl}${this.endpoint}/${eventId}/banner-image`;
    }

    // Cache management methods
    clearCache(): void {
        this.cachedAllEvents = null;
        this.cachedPublicEvents = null;
        this.cachedEventById.clear();
        this.cachedEventsByActivity.clear();
        this.cachedEventsByStatus.clear();
        this.cachedTotalEventCount = null;
        this.cachedEventCountByActivity.clear();
        this.cachedJoinedCounts.clear();
    }

    clearEventCache(eventId?: number): void {
        if (eventId) {
            this.cachedEventById.delete(eventId);
            this.cachedJoinedCounts.delete(eventId);
        } else {
            this.cachedEventById.clear();
            this.cachedJoinedCounts.clear();
        }
    }

    clearEventsListCache(): void {
        this.cachedAllEvents = null;
        this.cachedPublicEvents = null;
        this.cachedEventsByActivity.clear();
        this.cachedEventsByStatus.clear();
    }

    // Clear cache after mutations
    clearCacheAfterMutation(eventId?: number): void {
        this.cachedAllEvents = null;
        this.cachedPublicEvents = null;
        this.cachedTotalEventCount = null;
        if (eventId) {
            this.cachedEventById.delete(eventId);
            this.cachedJoinedCounts.delete(eventId);
        }
    }
}
