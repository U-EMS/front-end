import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PollResponseDTO } from '../../../../../../core/models';

@Component({
  selector: 'app-poll-item',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './poll-item.component.html',
  styleUrls: ['./poll-item.component.css']
})
export class PollItemComponent {
  @Input() poll!: PollResponseDTO;
  @Input() canDisablePoll: boolean = false;
  @Input() canCreatePoll: boolean = false;

  @Output() voteClicked = new EventEmitter<PollResponseDTO>();
  @Output() disableClicked = new EventEmitter<PollResponseDTO>();
  @Output() deleteClicked = new EventEmitter<PollResponseDTO>();

  getVisibilityClass(poll: PollResponseDTO): string {
    if (!poll.enabled) {
      return 'bg-gray-100 text-gray-600';
    }
    return 'bg-green-100 text-green-800';
  }

  getVisibilityText(poll: PollResponseDTO): string {
    if (!poll.enabled) {
      return 'Closed';
    }
    return 'Active';
  }

  onVote(): void {
    this.voteClicked.emit(this.poll);
  }

  onDisable(): void {
    this.disableClicked.emit(this.poll);
  }

  onDelete(): void {
    this.deleteClicked.emit(this.poll);
  }
}
