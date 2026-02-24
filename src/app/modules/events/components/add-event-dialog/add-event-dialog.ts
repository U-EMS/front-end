import { Component, EventEmitter, Input, Output, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { EventService } from '../../services/event.service';
import { EventVisibility } from '../../../../core/models/event.model';

@Component({
  selector: 'app-add-event-dialog',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './add-event-dialog.html',
  styleUrl: './add-event-dialog.css',
})
export class AddEventDialog implements OnInit {
  @Input() isVisible = false;
  @Input() activityId: number | null = null;
  @Input() committeeId: number | null = null;
  @Input() editMode = false;
  @Input() eventData: any | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<any>();

  eventForm!: FormGroup;
  loading = false;
  error: string | null = null;
  visibilities = Object.values(EventVisibility);

  constructor(
    private fb: FormBuilder,
    private eventService: EventService
  ) { }

  ngOnInit(): void {
    this.initForm();
  }

  ngOnChanges(): void {
    if (this.isVisible && this.editMode && this.eventData) {
      this.patchForm();
    }
  }

  private initForm(): void {
    const now = new Date();
    const startTime = new Date(now.getTime() + 10 * 60 * 1000); // 10 minutes from now
    const deadlineTime = new Date(now.getTime() + 5 * 60 * 1000); // 5 minutes from now
    const endTime = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 hours from now

    this.eventForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(3)]],
      description: ['', [Validators.required, Validators.minLength(10)]],
      startAt: [this.formatDate(startTime), Validators.required],
      endAt: [this.formatDate(endTime), Validators.required],
      location: ['', Validators.required],
      visibility: [EventVisibility.PUBLIC, Validators.required],
      deadline: [this.formatDate(deadlineTime), Validators.required],
      status: ['PUBLISHED'],
      eventColor: ['#8B5CF6'],
      tags: [''],
      activityId: [this.activityId],
      committeeId: [this.committeeId]
    }, { validators: this.dateLessThan('deadline', 'startAt') });
  }

  private patchForm(): void {
    if (!this.eventForm) return;

    // Get current time and set future dates for editing
    const now = new Date();
    const startTime = new Date(now.getTime() + 10 * 60 * 1000); // 10 minutes from now
    const deadlineTime = new Date(now.getTime() + 5 * 60 * 1000); // 5 minutes from now
    const endTime = new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 hours from now

    this.eventForm.patchValue({
      title: this.eventData.title,
      description: this.eventData.description,
      startAt: this.formatDate(startTime), // Use future time instead of old time
      endAt: this.formatDate(endTime), // Use future time instead of old time
      location: this.eventData.location,
      visibility: this.eventData.visibility,
      deadline: this.formatDate(deadlineTime), // Use future time instead of old time
      status: this.eventData.status,
      eventColor: this.eventData.eventColor || '#8B5CF6',
      tags: Array.isArray(this.eventData.tags) ? this.eventData.tags.join(', ') : this.eventData.tags,
      activityId: this.eventData.activity?.id || this.activityId,
      committeeId: this.eventData.committee?.id || this.committeeId
    });
  }

  private formatDateString(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toISOString().slice(0, 16);
  }

  dateLessThan(from: string, to: string) {
    return (group: FormGroup): { [key: string]: any } | null => {
      const f = group.controls[from];
      const t = group.controls[to];
      if (f.value && t.value && f.value > t.value) {
        return {
          dates: 'Deadline must be before Start date'
        };
      }
      return null;
    };
  }

  private formatDate(date: Date): string {
    return date.toISOString().slice(0, 16);
  }

  onClose(): void {
    this.close.emit();
    this.eventForm.reset({
      visibility: EventVisibility.PUBLIC,
      eventColor: '#8B5CF6'
    });
    this.error = null;
  }

  onSubmit(): void {
    if (this.eventForm.invalid) {
      this.markFormGroupTouched(this.eventForm);
      return;
    }

    this.loading = true;
    this.error = null;

    const formValue = this.eventForm.value;
    const eventData = {
      ...formValue,
      activityId: this.activityId,
      committeeId: this.committeeId,
      tags: formValue.tags ? formValue.tags.split(',').map((t: string) => t.trim()) : []
    };

    if (this.editMode && this.eventData?.id) {
      this.eventService.updateEvent(this.eventData.id, eventData).subscribe({
        next: (updatedEvent) => {
          this.loading = false;
          this.save.emit(updatedEvent);
          this.onClose();
        },
        error: (err) => {
          console.error('Error updating event:', err);
          console.error('Error status:', err.status);
          console.error('Error details:', err.error);
          console.error('Event data being sent:', eventData);
          this.error = err.error?.message || 'Failed to update event. Please try again.';
          this.loading = false;
        }
      });
    } else {
      this.eventService.createEvent(eventData).subscribe({
        next: (createdEvent) => {
          this.loading = false;
          this.save.emit(createdEvent);
          this.onClose();
        },
        error: (err) => {
          console.error('Error creating event:', err);
          this.error = err.error?.message || 'Failed to create event. Please try again.';
          this.loading = false;
        }
      });
    }
  }

  private markFormGroupTouched(formGroup: FormGroup) {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if ((control as any).controls) {
        this.markFormGroupTouched(control as FormGroup);
      }
    });
  }
}
