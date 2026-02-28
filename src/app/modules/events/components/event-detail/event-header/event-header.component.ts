import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Event } from '../../../../../core/models/event.model';

@Component({
  selector: 'app-event-header',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterModule],
  templateUrl: './event-header.component.html',
  styleUrls: ['./event-header.component.css']
})
export class EventHeaderComponent {
  @Input() event!: Event;
  @Input() bannerImageSrc: string | null = null;
  @Output() bannerImageClicked = new EventEmitter<void>();
  @Output() bannerImageError = new EventEmitter<void>();

  onBannerClick(): void {
    this.bannerImageClicked.emit();
  }

  onImageError(): void {
    this.bannerImageError.emit();
  }

  getStatusText(status: string): string {
    switch (status.toLowerCase()) {
      case 'upcoming':
        return 'Coming Soon';
      case 'ongoing':
        return 'Live Now';
      case 'completed':
        return 'Completed';
      case 'cancelled':
        return 'Cancelled';
      default:
        return status;
    }
  }
}
