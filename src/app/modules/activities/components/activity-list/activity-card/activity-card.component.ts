import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Activity, ActivityCategory } from '../../../../../core/models/activity.model';
import { ActivityService } from '../../../../../core/services/activity.service';

@Component({
  selector: 'app-activity-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './activity-card.component.html',
})
export class ActivityCardComponent {
  @Input() activity: Activity | null = null;
  @Input() categories: ActivityCategory[] = [];
  @Input() activitiesCount: number = 0;
  @Input() isCurrentUserPresident: boolean = false;
  @Input() isSuperAdmin: boolean = false;
  @Input() headerMode: boolean = false; // New input for header style
  @Input() memberCount: number = 0; // New input for member count

  @Output() cardClick = new EventEmitter<number>();
  @Output() editClick = new EventEmitter<{ activity: Activity, event: MouseEvent }>();
  @Output() toggleEnabled = new EventEmitter<{ activity: Activity, event: MouseEvent }>();
  @Output() treeClick = new EventEmitter<{ activity: Activity, event: MouseEvent }>();
  @Output() uploadStructureClick = new EventEmitter<{ activity: Activity, event: MouseEvent }>();

  constructor(private activityService: ActivityService) { }

  getCategoryColor(category: string): string {
    const categoryObj = this.categories.find(cat => cat.name.toLowerCase() === category?.toLowerCase());
    return categoryObj?.color || '#6366f1';
  }

  getPresidentInitials(fullName?: string): string {
    if (!fullName) return 'N/A';
    const names = fullName.split(' ');
    if (names.length >= 2) {
      return `${names[0][0]}${names[1][0]}`.toUpperCase();
    }
    return names[0][0].toUpperCase();
  }

  getPresidentName(activity: Activity): string {
    if (activity.presidentName) {
      return activity.presidentName;
    }
    if (activity.president?.fullName) {
      return activity.president.fullName;
    }
    return 'No President';
  }

  onCardClick(): void {
    if (this.activity) {
      this.cardClick.emit(this.activity.id);
    }
  }

  onEditClick(event: MouseEvent): void {
    if (this.activity) {
      this.editClick.emit({ activity: this.activity, event });
    }
  }

  onToggleEnabled(event: MouseEvent): void {
    if (this.activity) {
      this.toggleEnabled.emit({ activity: this.activity, event });
    }
  }

  onTreeClick(event: MouseEvent): void {
    if (this.activity) {
      this.treeClick.emit({ activity: this.activity, event });
    }
  }

  onUploadStructureClick(event: MouseEvent): void {
    if (this.activity) {
      this.uploadStructureClick.emit({ activity: this.activity, event });
    }
  }
}
