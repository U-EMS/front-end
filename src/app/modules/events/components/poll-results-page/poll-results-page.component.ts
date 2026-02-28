import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { PollResponseDTO } from '../../../../core/models/poll.model';
import { PollChartComponent } from '../poll-chart/poll-chart.component';
import { PollService } from '../../services/poll.service';
import { PollResultsHeaderComponent } from './poll-results-header/poll-results-header.component';
import { PollStatisticsCardsComponent } from './poll-statistics-cards/poll-statistics-cards.component';
import { PollResultsListComponent } from './poll-results-list/poll-results-list.component';
import { NoPollsStateComponent } from './no-polls-state/no-polls-state.component';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-poll-results-page',
  standalone: true,
  imports: [CommonModule, PollChartComponent, PollResultsHeaderComponent, PollStatisticsCardsComponent, PollResultsListComponent, NoPollsStateComponent],
  templateUrl: './poll-results-page.component.html',
  styleUrls: ['./poll-results-page.component.css']
})
export class PollResultsPageComponent implements OnInit, OnDestroy {
  eventId!: number;
  polls: PollResponseDTO[] = [];
  loading: boolean = false;
  error: string | null = null;
  eventTitle: string = '';

  private routeSub!: Subscription;

  constructor(
    private pollService: PollService,
    private route: ActivatedRoute,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.routeSub = this.route.params.subscribe(params => {
      this.eventId = +params['eventId'];
      if (this.eventId) {
        this.loadPollsWithResults();
      }
    });
  }

  ngOnDestroy(): void {
    if (this.routeSub) {
      this.routeSub.unsubscribe();
    }
  }

  loadPollsWithResults(): void {
    if (!this.eventId) return;

    this.loading = true;
    this.error = null;

    this.pollService.getPollsByEvent(this.eventId).pipe(
      switchMap((polls) => {
        if (!polls || polls.length === 0) {
          return of([] as PollResponseDTO[]);
        }

        // Extract event title from first poll
        if (polls.length > 0 && polls[0].event) {
          this.eventTitle = (polls[0].event as any).title || 'Event';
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
        this.polls = polls;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error loading polls with results:', err);
        this.error = 'Failed to load poll results';
        this.loading = false;
      }
    });
  }

  private extractTotalVotes(
    totalVotesResponse: any,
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

  goBack(): void {
    this.router.navigate(['/events', this.eventId]);
  }

  trackByPollId(index: number, poll: PollResponseDTO): number {
    return poll.id;
  }

  getTotalVotes(): number {
    return this.polls.reduce((total, poll) => total + (poll.totalVotes || 0), 0);
  }

  getActivePollsCount(): number {
    return this.polls.filter(poll => poll.enabled).length;
  }

  getPollsWithVotes(): PollResponseDTO[] {
    return this.polls.filter(poll => (poll.totalVotes || 0) > 0);
  }

  getPollsWithoutVotes(): PollResponseDTO[] {
    return this.polls.filter(poll => (poll.totalVotes || 0) === 0);
  }
}
