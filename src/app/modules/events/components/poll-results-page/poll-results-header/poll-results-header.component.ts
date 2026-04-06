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
  @Input() selectedFilter: 'all' | 'active' | 'disabled' = 'all';
  @Output() backClicked = new EventEmitter<void>();
  @Output() filterChanged = new EventEmitter<'all' | 'active' | 'disabled'>();

  onBackClick(): void {
    this.backClicked.emit();
  }

  onFilterChange(filter: 'all' | 'active' | 'disabled'): void {
    this.filterChanged.emit(filter);
  }
}
