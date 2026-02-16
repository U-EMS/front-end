import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-activity-actions',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './activity-actions.component.html',
})
export class ActivityActionsComponent {
  @Input() isCurrentUserPresident: boolean = false;

  @Output() addDirectorClick = new EventEmitter<void>();
}
