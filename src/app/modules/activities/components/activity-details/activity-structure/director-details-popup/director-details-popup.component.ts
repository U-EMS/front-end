import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../../../../core/services/api.service';
import { CommitteeService } from '../../activity-committees/services/committee.service';

export interface Director {
  directorId: number;
  directorFullName: string;
  directorEmail: string;
  positionName: string;
  jobDescription: string;
  assignedAt: string;
}

export interface Committee {
  id: number;
  name: string;
  description: string;
  memberCount?: number;
}

@Component({
  selector: 'app-director-details-popup',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './director-details-popup.component.html'
})
export class DirectorDetailsPopupComponent implements OnInit {
  @Input() director: Director | null = null;
  @Input() isVisible: boolean = false;
  @Input() activityId: number | null = null;
  @Input() isCurrentUserPresident: boolean = false;
  @Output() close = new EventEmitter<void>();

  committees: Committee[] = [];
  committeesLoading = false;
  committeesError: string | null = null;
  activityCommittees: Committee[] = [];
  activityCommitteesLoading = false;
  activityCommitteesError: string | null = null;
  selectedCommitteeId: number | null = null;

  constructor(private apiService: ApiService, private committeeService: CommitteeService) { }

  ngOnInit(): void {
    if (this.director && this.isVisible) {
      this.loadDirectorCommittees();
      this.loadActivityCommittees();
    }
  }

  ngOnChanges(): void {
    if (this.director && this.isVisible) {
      this.loadDirectorCommittees();
      this.loadActivityCommittees();
    }
  }

  loadDirectorCommittees(): void {
    if (!this.director?.directorId) return;

    this.committeesLoading = true;
    this.committeesError = null;

    this.apiService.get<Committee[]>(`/committees/director/${this.director.directorId}`).subscribe({
      next: (committees: Committee[]) => {
        this.committees = committees || [];
        this.committeesLoading = false;
      },
      error: (err: any) => {
        console.error('Error loading director committees:', err);
        this.committeesError = 'Failed to load committees';
        this.committeesLoading = false;
      }
    });
  }

  loadActivityCommittees(): void {
    if (!this.activityId) return;

    this.activityCommitteesLoading = true;
    this.activityCommitteesError = null;

    this.committeeService.getCommitteesByActivity(this.activityId).subscribe({
      next: (committees: Committee[]) => {
        this.activityCommittees = committees || [];
        this.activityCommitteesLoading = false;
      },
      error: (err: any) => {
        console.error('Error loading activity committees:', err);
        this.activityCommitteesError = 'Failed to load activity committees';
        this.activityCommitteesLoading = false;
      }
    });
  }

  assignDirectorToCommittee(): void {
    if (!this.selectedCommitteeId || !this.director?.directorId) {
      console.error('No committee selected or director missing');
      return;
    }

    this.apiService.put(`/committees/${this.selectedCommitteeId}/director`, this.director.directorId).subscribe({
      next: (response: any) => {
        console.log('Director assigned to committee:', response);
        // Refresh the director's committees
        this.loadDirectorCommittees();
        this.selectedCommitteeId = null;
      },
      error: (err: any) => {
        console.error('Error assigning director to committee:', err);
      }
    });
  }

  isDirectorAssignedToCommittee(committeeId: number): boolean {
    return this.committees.some(committee => committee.id === committeeId);
  }

  onClose(): void {
    this.close.emit();
  }

  formatDate(dateString: string): string {
    if (!dateString) return 'Unknown';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }
}
