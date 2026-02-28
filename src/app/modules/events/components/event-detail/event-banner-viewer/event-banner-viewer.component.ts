import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Event } from '../../../../../core/models/event.model';

@Component({
  selector: 'app-event-banner-viewer',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './event-banner-viewer.component.html',
  styleUrls: ['./event-banner-viewer.component.css']
})
export class EventBannerViewerComponent {
  @Input() isOpen: boolean = false;
  @Input() event!: Event;
  @Input() bannerImageSrc: string | null = null;

  @Output() close = new EventEmitter<void>();

  onClose(): void {
    this.close.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.onClose();
    }
  }
}
