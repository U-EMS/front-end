import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PollResponseDTO, PollOptionDTO } from '../../../../core/models/poll.model';
import { VoteRequestDTO, VoteResponseDTO } from '../../../../core/models/vote.model';
import { VoteService } from '../../services/vote.service';
import { RoleService } from '../../../../core/services/role.service';
import { Observable, of } from 'rxjs';
import { map } from 'rxjs/operators';

@Component({
  selector: 'app-poll-detail-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './poll-detail-dialog.component.html',
  styleUrls: ['./poll-detail-dialog.component.css']
})
export class PollDetailDialogComponent {
  @Input() poll!: PollResponseDTO;
  @Input() isVisible: boolean = false;
  @Input() canCreatePoll: boolean = false;
  @Output() close = new EventEmitter<void>();
  @Output() voteSubmitted = new EventEmitter<{ pollId: number; optionId: number }>();
  @Output() pollDisabled = new EventEmitter<number>();

  selectedOptionId: number | null = null;
  loading: boolean = false;
  error: string | null = null;
  canDisablePoll: boolean = false;

  constructor(private voteService: VoteService, private roleService: RoleService) { }

  ngOnInit(): void {
    // Check if user can disable polls
    this.roleService.canDisablePoll().subscribe({
      next: (canDisable) => {
        this.canDisablePoll = canDisable;
      },
      error: (err) => {
        console.error('Error checking disable poll permissions:', err);
        this.canDisablePoll = false;
      }
    });
  }

  selectOption(optionId: number): void {
    this.selectedOptionId = optionId;
    this.error = null;
  }

  submitVote(): void {
    if (this.selectedOptionId !== null && this.poll?.id) {
      this.loading = true;
      this.error = null;

      const voteRequest: VoteRequestDTO = {
        pollId: this.poll.id,
        optionId: this.selectedOptionId!
      };

      this.voteService.castVote(voteRequest).subscribe({
        next: (response: VoteResponseDTO) => {
          console.log('Vote cast successfully:', response);
          this.voteSubmitted.emit({ pollId: this.poll.id, optionId: this.selectedOptionId! });
          this.loading = false;
          this.closeDialog();
        },
        error: (err) => {
          console.error('Error casting vote:', err);
          if (err.status === 409) {
            this.error = 'You have already voted for this option.';
          } else if (err.status === 404) {
            this.error = 'Poll or option not found.';
          } else if (err.status === 400) {
            this.error = 'Invalid vote request.';
          } else {
            this.error = 'Failed to cast vote. Please try again.';
          }
          this.loading = false;
        }
      });
    } else {
      this.error = 'Please select an option to vote.';
    }
  }

  closeDialog(): void {
    this.isVisible = false;
    this.selectedOptionId = null;
    this.error = null;
    this.close.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeDialog();
    }
  }

  // Helper to calculate percentage for display
  getVotePercentage(option: PollOptionDTO): string {
    if (!this.poll || !this.poll.options || this.poll.options.length === 0) {
      return '0%';
    }
    const totalVotes = this.poll.options.reduce((sum, opt) => sum + (opt.voteCount || 0), 0);
    if (totalVotes === 0) {
      return '0%';
    }
    const percentage = ((option.voteCount || 0) / totalVotes) * 100;
    return `${percentage.toFixed(0)}%`;
  }

  // TrackBy function for ngFor to improve performance
  trackByOptionId(index: number, option: PollOptionDTO): number {
    return option.id;
  }

  disablePoll(): void {
    if (this.poll?.id) {
      if (confirm(`Are you sure you want to disable the poll "${this.poll.title}"? This will prevent new votes from being cast.`)) {
        this.pollDisabled.emit(this.poll.id);
      }
    }
  }

  deletePoll(): void {
    if (this.poll?.id) {
      if (confirm(`Are you sure you want to delete the poll "${this.poll.title}"? This will disable the poll and prevent new votes from being cast.`)) {
        // Use the same disable functionality since DELETE is not supported by backend
        this.pollDisabled.emit(this.poll.id);
      }
    }
  }
}
