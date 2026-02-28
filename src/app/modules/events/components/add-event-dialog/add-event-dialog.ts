import { Component, EventEmitter, Input, Output, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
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

  // Banner image properties
  bannerImagePreview: string | null = null;
  bannerUploading = false;
  selectedBannerFile: File | null = null;
  bannerImageRemoved = false;

  constructor(
    private fb: FormBuilder,
    private eventService: EventService
  ) { }

  ngOnInit(): void {
    this.initForm();
  }

  ngOnChanges(): void {
    if (this.eventForm) {
      this.applyDeadlineValidationRules();
    }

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
    });

    this.applyDeadlineValidationRules();
  }

  private applyDeadlineValidationRules(): void {
    if (!this.eventForm) return;

    const deadlineControl = this.eventForm.get('deadline');
    if (this.editMode) {
      deadlineControl?.clearValidators();
      this.eventForm.clearValidators();
    } else {
      deadlineControl?.setValidators(Validators.required);
      this.eventForm.setValidators(this.dateLessThan('deadline', 'startAt'));
    }

    deadlineControl?.updateValueAndValidity({ emitEvent: false });
    this.eventForm.updateValueAndValidity({ emitEvent: false });
  }

  private patchForm(): void {
    if (!this.eventForm) return;

    const now = new Date();
    const fallbackStart = this.formatDate(new Date(now.getTime() + 10 * 60 * 1000));
    const fallbackDeadline = this.formatDate(new Date(now.getTime() + 5 * 60 * 1000));
    const fallbackEnd = this.formatDate(new Date(now.getTime() + 24 * 60 * 60 * 1000));

    this.eventForm.patchValue({
      title: this.eventData.title,
      description: this.eventData.description,
      startAt: this.formatDateString(this.eventData.startAt) || fallbackStart,
      endAt: this.formatDateString(this.eventData.endAt) || fallbackEnd,
      location: this.eventData.location,
      visibility: this.normalizeVisibility(this.eventData.visibility) || EventVisibility.PUBLIC,
      deadline: this.formatDateString(this.eventData.deadline) || fallbackDeadline,
      status: this.eventData.status,
      eventColor: this.eventData.eventColor || '#8B5CF6',
      tags: Array.isArray(this.eventData.tags) ? this.eventData.tags.join(', ') : this.eventData.tags,
      activityId: this.eventData.activity?.id || this.activityId,
      committeeId: this.eventData.committee?.id || this.committeeId
    });

    // Set banner image preview if exists
    if (this.eventData.bannerImage) {
      this.bannerImagePreview = this.eventData.bannerImage;
    }
  }

  private formatDateString(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toISOString().slice(0, 16);
  }

  dateLessThan(from: string, to: string): ValidatorFn {
    return (control: AbstractControl): { [key: string]: any } | null => {
      const group = control as FormGroup;
      const f = group.controls?.[from];
      const t = group.controls?.[to];
      if (!f || !t) return null;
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

    // Reset banner image properties
    this.bannerImagePreview = null;
    this.selectedBannerFile = null;
    this.bannerImageRemoved = false;
    this.bannerUploading = false;
  }

  onSubmit(): void {
    console.log('onSubmit called');
    console.log('Form valid:', this.eventForm.valid);
    console.log('Form value:', this.eventForm.value);
    console.log('Form errors:', this.eventForm.errors);

    if (this.eventForm.invalid) {
      console.log('Form is invalid, marking as touched');
      this.markFormGroupTouched(this.eventForm);
      return;
    }

    this.loading = true;
    this.error = null;

    const formValue = this.eventForm.value;
    const eventData = {
      ...formValue,
      visibility: this.normalizeVisibility(formValue.visibility) || EventVisibility.PUBLIC,
      activityId: this.activityId,
      committeeId: this.committeeId,
      tags: formValue.tags ? formValue.tags.split(',').map((t: string) => t.trim()) : []
    };

    if (this.editMode && this.eventData?.id) {
      // Update existing event
      this.eventService.updateEvent(this.eventData.id, eventData).subscribe({
        next: async (updatedEvent) => {
          // Upload banner image if selected
          if (this.selectedBannerFile && !this.bannerImageRemoved) {
            const bannerUrl = await this.uploadBannerImage(this.eventData.id!);
            if (bannerUrl) {
              updatedEvent.bannerImage = bannerUrl;
            }
          } else if (this.bannerImageRemoved) {
            updatedEvent.bannerImage = null;
          }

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
      // Create new event
      this.eventService.createEvent(eventData).subscribe({
        next: async (createdEvent) => {
          // Upload banner image if selected
          if (this.selectedBannerFile && !this.bannerImageRemoved && createdEvent.id) {
            const bannerUrl = await this.uploadBannerImage(createdEvent.id);
            if (bannerUrl) {
              createdEvent.bannerImage = bannerUrl;
            }
          }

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

  onBannerImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];

      // Validate file type
      if (!file.type.startsWith('image/')) {
        this.error = 'Please select an image file';
        return;
      }

      // Validate file size (5MB)
      if (file.size > 5 * 1024 * 1024) {
        this.error = 'Image size must be less than 5MB';
        return;
      }

      this.selectedBannerFile = file;
      this.bannerImageRemoved = false;

      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        this.bannerImagePreview = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  removeBannerImage(): void {
    this.bannerImagePreview = null;
    this.selectedBannerFile = null;
    this.bannerImageRemoved = true;
  }

  private async uploadBannerImage(eventId: number): Promise<string | null> {
    if (!this.selectedBannerFile || this.bannerImageRemoved) {
      return null;
    }

    try {
      this.bannerUploading = true;
      const response = await this.eventService.uploadBannerImage(eventId, this.selectedBannerFile).toPromise();
      console.log('Banner image uploaded successfully:', response);
      return this.eventService.getBannerImageUrl(eventId);
    } catch (error) {
      console.error('Error uploading banner image:', error);
      this.error = 'Failed to upload banner image';
      return null;
    } finally {
      this.bannerUploading = false;
    }
  }

  private normalizeVisibility(value: unknown): EventVisibility | null {
    if (typeof value !== 'string') return null;
    const normalized = value.trim().toUpperCase();
    if (normalized === EventVisibility.PUBLIC) return EventVisibility.PUBLIC;
    if (normalized === EventVisibility.PRIVATE) return EventVisibility.PRIVATE;
    return null;
  }
}
