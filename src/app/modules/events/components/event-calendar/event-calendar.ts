import { Component, Input, OnChanges, SimpleChanges, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, Calendar } from '@fullcalendar/core';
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
export class EventCalendar implements OnChanges, AfterViewInit {
  @Input() events: Event[] = [];
  @Input() filter: string = 'all';
  @Input() searchTerm: string = '';
  calendarEvents: any[] = [];
  @ViewChild('calendar') calendarComponent: any;

  calendarOptions: CalendarOptions = {
    plugins: [dayGridPlugin],
    initialView: 'dayGridMonth',
    height: 'auto',
    aspectRatio: 2.0,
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

  ngAfterViewInit() {
    // Calendar is ready
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['events'] || changes['filter'] || changes['searchTerm']) {
      this.updateCalendarEvents();
    }
  }

  updateCalendarEvents() {
    console.log('Updating calendar events with filter:', this.filter, 'searchTerm:', this.searchTerm);
    console.log('Total events before filtering:', this.events.length);

    // Apply filters to events
    let filteredEvents = this.events;

    // Apply status filter
    if (this.filter !== 'all') {
      filteredEvents = filteredEvents.filter(event => {
        const status = (event.status || 'upcoming').toLowerCase();
        return status === this.filter.toLowerCase();
      });
      console.log('Events after status filter:', filteredEvents.length);
    }

    // Apply search filter
    if (this.searchTerm && this.searchTerm.trim()) {
      const searchLower = this.searchTerm.toLowerCase().trim();
      filteredEvents = filteredEvents.filter(event => {
        return (event.title?.toLowerCase().includes(searchLower) ||
          event.description?.toLowerCase().includes(searchLower) ||
          event.location?.toLowerCase().includes(searchLower));
      });
      console.log('Events after search filter:', filteredEvents.length);
    }

    console.log('Final filtered events:', filteredEvents);

    this.calendarEvents = filteredEvents.map(event => ({
      id: event.id ? event.id.toString() : Math.random().toString(),
      title: event.title || 'Untitled Event',
      start: event.startAt,
      end: event.endAt,
      backgroundColor: this.getStatusColor(event.status || 'upcoming'),
      borderColor: this.getStatusColor(event.status || 'upcoming'),
      extendedProps: { ...event }
    }));
    this.calendarOptions.events = this.calendarEvents;

    // Navigate to show relevant months if there are filtered events
    this.navigateToEventMonths(filteredEvents);
  }

  navigateToEventMonths(events: Event[]) {
    if (events.length === 0) return;

    console.log('Navigating to event months for events:', events);

    // Add a small delay to ensure calendar is rendered
    setTimeout(() => {
      // Get the calendar API
      const calendarApi = this.calendarComponent?.getApi();
      if (!calendarApi) {
        console.error('Calendar API not available');
        return;
      }

      // Find the earliest and latest event dates
      const eventDates = events
        .map(event => new Date(event.startAt))
        .filter(date => !isNaN(date.getTime()))
        .sort((a, b) => a.getTime() - b.getTime());

      if (eventDates.length === 0) {
        console.log('No valid event dates found');
        return;
      }

      const earliestDate = eventDates[0];
      const latestDate = eventDates[eventDates.length - 1];

      console.log('Earliest event date:', earliestDate);
      console.log('Latest event date:', latestDate);

      // Calculate the month difference
      const monthsDiff = (latestDate.getFullYear() - earliestDate.getFullYear()) * 12 +
        (latestDate.getMonth() - earliestDate.getMonth());

      console.log('Month difference:', monthsDiff);

      // Always navigate to the earliest event for better user experience
      calendarApi.gotoDate(earliestDate);
      console.log('Navigated to:', earliestDate);
    }, 100); // Small delay to ensure calendar is ready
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
