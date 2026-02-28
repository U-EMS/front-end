import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-no-polls-state',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './no-polls-state.component.html',
  styleUrls: ['./no-polls-state.component.css']
})
export class NoPollsStateComponent {
  @Input() title: string = 'No polls yet';
  @Input() description: string = 'Be the first to create a poll for this event!';
  @Input() buttonText: string = '';
  @Input() showButton: boolean = false;
  @Output() buttonClicked = new EventEmitter<void>();

  onButtonClick(): void {
    this.buttonClicked.emit();
  }
}
