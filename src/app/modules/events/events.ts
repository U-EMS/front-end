import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Event } from '../../core/models/event.model';
import { EventList } from "./components/event-list/event-list";
import { EventCalendar } from "./components/event-calendar/event-calendar";
import { HeaderComponent } from "../../shared/components/header/header.component";
import { EventService } from './services/event.service';

@Component({
  selector: 'app-events',
  standalone: true,
  imports: [CommonModule, FormsModule, EventList, EventCalendar, HeaderComponent],
  templateUrl: './events.html',
  styleUrl: './events.css',
})
export class Events implements OnInit {
  selectedFilter: string = 'all';
  searchTerm: string = '';
  viewMode: 'list' | 'calendar' = 'list';
  events: Event[] = [];
  loading = false;

  constructor(private eventService: EventService) {
    console.log('Events component initialized');
  }

  ngOnInit() {
    this.loadEvents();
  }

  loadEvents() {
    this.loading = true;
    this.eventService.getPublicEvents().subscribe({
      next: (data) => {
        this.events = data;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error fetching events:', err);
        this.loading = false;
      }
    });
  }

  selectFilter(filter: string) {
    console.log('Filter selected:', filter);
    this.selectedFilter = filter;
  }

  toggleView(mode: 'list' | 'calendar') {
    this.viewMode = mode;
  }
}
