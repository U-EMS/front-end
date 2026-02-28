import { Component, Input, OnInit, OnChanges } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Event } from '../../../../core/models/event.model';
import { Router } from '@angular/router';
import { EventService } from '../../services/event.service';

@Component({
  selector: 'app-event-list',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './event-list.html',
  styleUrl: './event-list.css',
})
export class EventList implements OnInit {
  @Input() filter: string = 'all';
  @Input() searchTerm: string = '';

  events: Event[] = [];
  filteredEvents: Event[] = [];
  loading = false;

  constructor(
    private eventService: EventService,
    private router: Router
  ) { }

  ngOnInit() {
    this.loadEvents();
  }

  loadEvents() {
    this.loading = true;
    this.eventService.getPublicEvents().subscribe({
      next: (data) => {
        this.events = data;
        this.filterEvents();
        this.loading = false;
      },
      error: (err) => {
        console.error('Error fetching events:', err);
        this.loading = false;
      }
    });
  }

  ngOnChanges() {
    this.filterEvents();
  }

  filterEvents() {
    let filtered = this.events;

    // Apply status filter
    if (this.filter !== 'all') {
      const selected = this.filter.toLowerCase();
      filtered = filtered.filter(event => {
        const status = (event.status || '').toLowerCase();
        if (selected === 'ended') {
          return status === 'ended' || status === 'finished';
        }
        return status === selected;
      });
    }

    // Apply search filter
    if (this.searchTerm) {
      const searchLower = this.searchTerm.toLowerCase();
      filtered = filtered.filter(event =>
        event.title.toLowerCase().includes(searchLower) ||
        event.description.toLowerCase().includes(searchLower) ||
        event.tags?.some(tag => tag.toLowerCase().includes(searchLower)) ||
        event.committee?.name?.toLowerCase().includes(searchLower)
      );
    }

    this.filteredEvents = filtered;
  }

  onEventClick(eventId: number) {
    this.router.navigate(['/events', eventId]);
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
}
