import { Component, Input } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Event } from '../../../../../core/models/event.model';

@Component({
  selector: 'app-event-metadata',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './event-metadata.component.html',
  styleUrls: ['./event-metadata.component.css']
})
export class EventMetadataComponent {
  @Input() event!: Event;
  @Input() joinedCount: number = 0;

  isNextDay(): boolean {
    if (!this.event.startAt || !this.event.endAt) return false;
    const startDate = new Date(this.event.startAt);
    const endDate = new Date(this.event.endAt);
    return startDate.getDate() !== endDate.getDate();
  }
}
