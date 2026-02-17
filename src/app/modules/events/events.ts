import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EventList } from "./components/event-list/event-list";
import { HeaderComponent } from "../../shared/components/header/header.component";

@Component({
  selector: 'app-events',
  imports: [CommonModule, FormsModule, EventList, HeaderComponent],
  templateUrl: './events.html',
  styleUrl: './events.css',
})
export class Events {
  selectedFilter: string = 'all';
  searchTerm: string = '';

  constructor() {
    console.log('Events component initialized');
  }

  selectFilter(filter: string) {
    console.log('Filter selected:', filter);
    this.selectedFilter = filter;
  }
}
