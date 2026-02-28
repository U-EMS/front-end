import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-polls-header',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './polls-header.component.html',
  styleUrls: ['./polls-header.component.css']
})
export class PollsHeaderComponent {
  @Input() canCreatePoll: boolean = false;
  @Output() addPollClicked = new EventEmitter<void>();

  onAddPoll(): void {
    this.addPollClicked.emit();
  }
}
