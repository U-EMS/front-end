import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PollRequestDTO } from '../../../../../core/models/poll.model';
import { PollService } from '../../../services/poll.service';

@Component({
  selector: 'app-create-poll-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './create-poll-dialog.component.html',
  styleUrls: ['./create-poll-dialog.component.css']
})
export class CreatePollDialogComponent {
  @Input() isVisible = false;
  @Input() eventId!: number;

  @Output() close = new EventEmitter<void>();
  @Output() pollCreated = new EventEmitter<void>();

  loading = false;
  error: string | null = null;
  tagsInput = '';

  pollData: PollRequestDTO = {
    title: '',
    description: '',
    eventId: 0,
    tags: [''],
    options: ['', '']
  };

  constructor(private pollService: PollService) { }

  closeDialog(): void {
    this.isVisible = false;
    this.error = null;
    this.close.emit();
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeDialog();
    }
  }

  addOption(): void {
    if (this.pollData.options.length < 10) {
      this.pollData.options.push('');
    }
  }

  removeOption(index: number): void {
    if (this.pollData.options.length > 2) {
      this.pollData.options.splice(index, 1);
    }
  }

  trackByIndex(index: number): number {
    return index;
  }

  canSubmit(): boolean {
    const titleValid = this.pollData.title.trim().length > 0;
    const descriptionValid = this.pollData.description.trim().length > 0;
    const validOptions = this.pollData.options.filter(o => o.trim().length > 0);
    return !this.loading && !!this.eventId && titleValid && descriptionValid && validOptions.length >= 2;
  }

  submitPoll(): void {
    if (!this.canSubmit()) {
      this.error = 'Please fill title, description, and at least 2 options.';
      return;
    }

    this.loading = true;
    this.error = null;

    const normalizedTags = this.tagsInput
      .split(',')
      .map(tag => tag.trim())
      .filter(Boolean);
    const normalizedOptions = this.pollData.options.map(o => o.trim()).filter(Boolean);

    const payload: PollRequestDTO = {
      ...this.pollData,
      eventId: this.eventId,
      title: this.pollData.title.trim(),
      description: this.pollData.description.trim(),
      tags: normalizedTags.length > 0 ? normalizedTags : [''],
      options: normalizedOptions.length > 0 ? normalizedOptions : ['']
    };

    this.pollService.createPoll(payload).subscribe({
      next: () => {
        this.loading = false;
        this.pollCreated.emit();
        this.resetForm();
        this.closeDialog();
      },
      error: (err) => {
        this.loading = false;
        if (err.status === 400) {
          this.error = 'Invalid poll data. Check title, description, and options.';
        } else if (err.status === 401) {
          this.error = 'You are not authorized. Please log in again.';
        } else if (err.status === 403) {
          this.error = 'You do not have permission to create polls.';
        } else {
          this.error = 'Failed to create poll. Please try again.';
        }
      }
    });
  }

  private resetForm(): void {
    this.pollData = {
      title: '',
      description: '',
      eventId: this.eventId || 0,
      tags: [''],
      options: ['', '']
    };
    this.tagsInput = '';
    this.error = null;
  }
}
