import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { PollDetailDialogComponent } from '../../poll-detail-dialog/poll-detail-dialog.component';
import { PollResponseDTO, PollTotalVotesResponseDTO } from '../../../../../core/models';
import { CreatePollDialogComponent } from '../create-poll-dialog/create-poll-dialog.component';
import { PollService } from '../../../services/poll.service';
import { RoleService } from '../../../../../core/services/role.service';
import { AuthService } from '../../../../../core/services/auth.service';

@Component({
  selector: 'app-event-polls',
  standalone: true,
  imports: [CommonModule, PollDetailDialogComponent, CreatePollDialogComponent],
  templateUrl: './event-polls.component.html',
  styleUrls: ['./event-polls.component.css']
})
export class EventPollsComponent implements OnInit {
  @Input() eventId!: number;
  @Input() event!: Event;
  @Input() canCreatePoll: boolean = false;
  @Output() pollCreated = new EventEmitter<void>();

  polls: PollResponseDTO[] = [];

  loading: boolean = false;
  error: string | null = null;
  selectedPoll: PollResponseDTO | null = null;
  showPollDialog: boolean = false;
  showCreatePollDialog: boolean = false;
  canDisablePoll: boolean = false;

  constructor(private pollService: PollService, private roleService: RoleService, private authService: AuthService) { }

  ngOnInit(): void {
    console.log('EventPollsComponent - ngOnInit called');
    console.log('EventPollsComponent - eventId:', this.eventId);
    console.log('EventPollsComponent - event:', this.event);

    // Check if user can disable polls
    this.roleService.canDisablePoll().subscribe({
      next: (canDisable) => {
        this.canDisablePoll = canDisable;
        console.log('EventPollsComponent - canDisablePoll:', canDisable);
      },
      error: (err) => {
        console.error('Error checking disable poll permissions:', err);
        this.canDisablePoll = false;
      }
    });

    // Debug: Log current user info
    const currentUser = this.authService.getCurrentUser();
    console.log('Current user:', currentUser);
    console.log('User roles:', currentUser?.roles);
    console.log('canCreatePoll input:', this.canCreatePoll);

    if (this.eventId) {
      this.loadPolls();
    } else {
      console.warn('EventPollsComponent - No eventId provided');
    }
  }

  loadPolls(): void {
    if (!this.eventId) return;

    console.log('EventPollsComponent - loadPolls called for eventId:', this.eventId);
    this.loading = true;
    this.error = null;

    this.pollService.getPollsByEvent(this.eventId).pipe(
      switchMap((polls) => {
        if (!polls || polls.length === 0) {
          return of([] as PollResponseDTO[]);
        }

        return forkJoin(
          polls.map((poll) =>
            this.pollService.getTotalVotesByPollId(poll.id).pipe(
              map((totalVotesResponse) => ({
                ...poll,
                totalVotes: this.extractTotalVotes(totalVotesResponse, poll)
              })),
              catchError(() =>
                of({
                  ...poll,
                  totalVotes: this.extractTotalVotes(undefined, poll)
                })
              )
            )
          )
        );
      })
    ).subscribe({
      next: (polls) => {
        console.log('EventPollsComponent - Polls loaded successfully:', polls);
        this.polls = polls;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading polls:', err);
        console.error('Error details:', err.status, err.message, err.error);
        this.error = 'Failed to load polls';
        this.loading = false;
      }
    });
  }

  private extractTotalVotes(
    totalVotesResponse: PollTotalVotesResponseDTO | undefined,
    poll: PollResponseDTO
  ): number {
    if (typeof totalVotesResponse?.totalVotes === 'number') {
      return totalVotesResponse.totalVotes;
    }
    if (typeof totalVotesResponse?.voteCount === 'number') {
      return totalVotesResponse.voteCount;
    }
    if (typeof totalVotesResponse?.total === 'number') {
      return totalVotesResponse.total;
    }

    if (typeof poll.totalVotes === 'number') {
      return poll.totalVotes;
    }

    return (poll.options || []).reduce((sum, option) => sum + (option.voteCount || 0), 0);
  }

  openVoteDialog(poll: PollResponseDTO): void {
    this.selectedPoll = poll;
    this.showPollDialog = true;
  }

  closePollDialog(): void {
    this.showPollDialog = false;
    this.selectedPoll = null;
  }

  openCreatePollDialog(): void {
    this.showCreatePollDialog = true;
  }

  closeCreatePollDialog(): void {
    this.showCreatePollDialog = false;
  }

  onVoteSubmitted(data: { pollId: number; optionId: number }): void {
    console.log('Vote submitted:', data);
    // TODO: Call actual vote service when available
    // For now, just close dialog and maybe refresh polls
    this.closePollDialog();
    this.loadPolls(); // Refresh to show updated vote counts
  }

  onPollCreated(): void {
    this.closeCreatePollDialog();
    this.pollCreated.emit();
    this.loadPolls();
  }

  onPollDisabled(pollId: number): void {
    this.loading = true;

    this.pollService.disablePoll(pollId).subscribe({
      next: (updatedPoll) => {
        console.log('Poll disabled successfully from dialog:', updatedPoll);
        // Update the poll in the local array
        const index = this.polls.findIndex(p => p.id === pollId);
        if (index !== -1) {
          this.polls[index] = updatedPoll;
        }
        // Update selected poll if it's the one being disabled
        if (this.selectedPoll && this.selectedPoll.id === pollId) {
          this.selectedPoll = updatedPoll;
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Error disabling poll from dialog:', err);
        if (err.status === 403) {
          this.error = 'You do not have permission to disable this poll.';
        } else if (err.status === 404) {
          this.error = 'Poll not found.';
        } else {
          this.error = 'Failed to disable poll. Please try again.';
        }
        this.loading = false;
      }
    });
  }

  getPollStatus(poll: PollResponseDTO): string {
    return poll.enabled ? 'Active' : 'Disabled';
  }

  getPollStatusClass(poll: PollResponseDTO): string {
    return poll.enabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800';
  }

  getVisibilityClass(poll: PollResponseDTO): string {
    // Check if poll has tags to determine visibility
    // If no tags or empty tags, assume public
    const hasPrivateTag = poll.tags && poll.tags.includes('private');
    return hasPrivateTag ? 'bg-purple-100 text-purple-800' : 'bg-green-100 text-green-800';
  }

  getVisibilityText(poll: PollResponseDTO): string {
    const hasPrivateTag = poll.tags && poll.tags.includes('private');
    return hasPrivateTag ? 'Private' : 'Public';
  }

  trackByPollId(index: number, poll: PollResponseDTO): number {
    return poll.id;
  }

  disablePoll(poll: PollResponseDTO): void {
    if (!poll.id) return;

    if (confirm(`Are you sure you want to disable the poll "${poll.title}"? This will prevent new votes from being cast.`)) {
      this.loading = true;

      this.pollService.disablePoll(poll.id).subscribe({
        next: (updatedPoll) => {
          console.log('Poll disabled successfully:', updatedPoll);
          // Update the poll in the local array
          const index = this.polls.findIndex(p => p.id === poll.id);
          if (index !== -1) {
            this.polls[index] = updatedPoll;
          }
          this.loading = false;
        },
        error: (err) => {
          console.error('Error disabling poll:', err);
          if (err.status === 403) {
            this.error = 'You do not have permission to disable this poll.';
          } else if (err.status === 404) {
            this.error = 'Poll not found.';
          } else {
            this.error = 'Failed to disable poll. Please try again.';
          }
          this.loading = false;
        }
      });
    }
  }

  deletePoll(poll: PollResponseDTO): void {
    if (!poll.id) return;

    if (confirm(`Are you sure you want to permanently delete the poll "${poll.title}"? This action cannot be undone.`)) {
      this.loading = true;

      this.pollService.deletePoll(poll.id).subscribe({
        next: () => {
          console.log('Poll deleted successfully:', poll.id);
          // Remove the poll from the local array
          this.polls = this.polls.filter(p => p.id !== poll.id);
          // Clear selected poll if it's the one being deleted
          if (this.selectedPoll && this.selectedPoll.id === poll.id) {
            this.selectedPoll = null;
            this.showPollDialog = false;
          }
          this.loading = false;
        },
        error: (err) => {
          console.error('Error deleting poll:', err);
          if (err.status === 403) {
            this.error = 'You do not have permission to delete this poll.';
          } else if (err.status === 404) {
            this.error = 'Poll not found.';
          } else {
            this.error = 'Failed to delete poll. Please try again.';
          }
          this.loading = false;
        }
      });
    }
  }
}
