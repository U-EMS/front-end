import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-poll-results-header',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './poll-results-header.component.html',
  styleUrls: ['./poll-results-header.component.css']
})
export class PollResultsHeaderComponent {
  @Input() eventTitle: string = '';
  @Output() backClicked = new EventEmitter<void>();

  onBackClick(): void {
    this.backClicked.emit();
  }
}
