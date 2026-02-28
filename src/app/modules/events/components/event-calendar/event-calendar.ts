import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import { Event } from '../../../../core/models/event.model';
import { Router } from '@angular/router';

@Component({
  selector: 'app-event-calendar',
  standalone: true,
  imports: [CommonModule, FullCalendarModule],
  templateUrl: './event-calendar.html',
  styleUrl: './event-calendar.css',
})
export class EventCalendar implements OnChanges {
  @Input() events: Event[] = [];
  calendarEvents: any[] = [];

  calendarOptions: CalendarOptions = {
    plugins: [dayGridPlugin],
    initialView: 'dayGridMonth',
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,dayGridWeek,dayGridDay'
    },
    weekends: true,
    events: [],
    eventClick: this.handleEventClick.bind(this)
  };

  constructor(private router: Router) { }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['events'] && this.events) {
      this.updateCalendarEvents();
    }
  }

  updateCalendarEvents() {
    this.calendarEvents = this.events.map(event => ({
      id: event.id ? event.id.toString() : Math.random().toString(),
      title: event.title || 'Untitled Event',
      start: event.startAt,
      end: event.endAt,
      backgroundColor: this.getStatusColor(event.status || 'upcoming'),
      borderColor: this.getStatusColor(event.status || 'upcoming'),
      extendedProps: { ...event }
    }));
    this.calendarOptions.events = this.calendarEvents;
  }

  handleEventClick(clickInfo: any) {
    if (clickInfo.event.id) {
      this.router.navigate(['/events', clickInfo.event.id]);
    }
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
}
