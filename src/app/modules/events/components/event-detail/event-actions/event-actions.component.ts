import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Event, EventStatus } from '../../../../../core/models/event.model';

@Component({
  selector: 'app-event-actions',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './event-actions.component.html',
  styleUrls: ['./event-actions.component.css']
})
export class EventActionsComponent {
  @Input() event!: Event;
  @Input() isJoined: boolean = false;
  @Input() joinLoading: boolean = false;
  @Input() leaveError: string | null = null;
  @Input() canCreatePoll: boolean = false;
  @Input() registeredCount: number = 0;
  @Input() maxSpots: number = 0;

  @Output() joinEvent = new EventEmitter<void>();
  @Output() leaveEvent = new EventEmitter<void>();
  @Output() createPoll = new EventEmitter<void>();
  @Output() viewPollResults = new EventEmitter<void>();
  @Output() editEvent = new EventEmitter<void>();

  getRegistrationPercentage(): number {
    if (this.maxSpots === 0) return 0;
    return (this.registeredCount / this.maxSpots) * 100;
  }

  getRegistrationStatus(): string {
    const percentage = this.getRegistrationPercentage();
    if (percentage >= 90) return 'Almost Full';
    if (percentage >= 75) return 'Filling Fast';
    if (percentage >= 50) return 'Half Full';
    return 'Available';
  }

  getRegistrationColor(): string {
    const percentage = this.getRegistrationPercentage();
    if (percentage >= 90) return 'bg-red-500';
    if (percentage >= 75) return 'bg-orange-500';
    if (percentage >= 50) return 'bg-yellow-500';
    return 'bg-green-500';
  }

  onJoinEvent(): void {
    this.joinEvent.emit();
  }

  onLeaveEvent(): void {
    this.leaveEvent.emit();
  }

  onCreatePoll(): void {
    this.createPoll.emit();
  }

  onViewPollResults(): void {
    this.viewPollResults.emit();
  }

  get canEditEvent(): boolean {
    const eventStatus = this.event.status?.toUpperCase();
    return eventStatus !== EventStatus.ENDED && eventStatus !== EventStatus.LIVE;
  }

  onEditEvent(): void {
    this.editEvent.emit();
  }
}
