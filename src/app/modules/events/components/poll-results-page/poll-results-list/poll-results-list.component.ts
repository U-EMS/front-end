import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PollResponseDTO } from '../../../../../core/models/poll.model';
import { PollChartComponent } from '../../poll-chart/poll-chart.component';

@Component({
  selector: 'app-poll-results-list',
  standalone: true,
  imports: [CommonModule, PollChartComponent],
  templateUrl: './poll-results-list.component.html',
  styleUrls: ['./poll-results-list.component.css']
})
export class PollResultsListComponent {
  @Input() pollsWithVotes: PollResponseDTO[] = [];
  @Input() pollsWithoutVotes: PollResponseDTO[] = [];

  trackByPollId(index: number, poll: PollResponseDTO): number {
    return poll.id;
  }
}
