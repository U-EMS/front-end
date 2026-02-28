import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-poll-statistics-cards',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './poll-statistics-cards.component.html',
  styleUrls: ['./poll-statistics-cards.component.css']
})
export class PollStatisticsCardsComponent {
  @Input() totalPolls: number = 0;
  @Input() totalVotes: number = 0;
  @Input() activePollsCount: number = 0;
}
