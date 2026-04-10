import { Component, Input, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { EventService } from '../../../../events/services/event.service';
import { Event, EventStatus } from '../../../../../core/models/event.model';

@Component({
    selector: 'app-activity-events',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './activity-events.component.html'
})
export class ActivityEventsComponent implements OnInit, OnDestroy {
    @Input() activityId!: number;
    @Input() isCurrentUserPresident = false;
    @Output() openAddEvent = new EventEmitter<void>();
    @Output() openEditEvent = new EventEmitter<Event>();
    @Output() deleteEvent = new EventEmitter<Event>();

    events: Event[] = [];
    loading = true;
    error: string | null = null;
    private destroy$ = new Subject<void>();

    constructor(
        private eventService: EventService,
        private router: Router
    ) { }

    ngOnInit(): void {
        if (this.activityId) {
            this.loadEvents();
        }
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    loadEvents(): void {
        this.loading = true;
        this.error = null;

        this.eventService.getEventsByActivity(this.activityId).pipe(
            takeUntil(this.destroy$)
        ).subscribe({
            next: (events) => {
                this.events = events;
                this.loading = false;
            },
            error: (err) => {
                console.error('Error loading activity events:', err);
                this.error = 'Failed to load events.';
                this.loading = false;
            }
        });
    }

    viewEventDetails(eventId: number | undefined): void {
        if (eventId) {
            this.router.navigate(['/events', eventId]);
        }
    }

    onEditClick(event: Event, mouseEvent: MouseEvent): void {
        mouseEvent.stopPropagation();
        this.openEditEvent.emit(event);
    }

    onDeleteClick(event: Event, mouseEvent: MouseEvent): void {
        mouseEvent.stopPropagation();
        this.deleteEvent.emit(event);
    }

    formatDate(dateString: string): string {
        if (!dateString) return 'TBA';
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });
        } catch (e) {
            return dateString;
        }
    }

    canEditEvent(event: Event): boolean {
        const eventStatus = event.status?.toUpperCase();
        return eventStatus !== EventStatus.ENDED && eventStatus !== EventStatus.LIVE;
    }
}
