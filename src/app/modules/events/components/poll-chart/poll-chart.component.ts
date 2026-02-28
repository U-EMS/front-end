import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PollResponseDTO } from '../../../../core/models/poll.model';

@Component({
  selector: 'app-poll-chart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './poll-chart.component.html',
  styleUrls: ['./poll-chart.component.css']
})
export class PollChartComponent implements OnChanges {
  @Input() poll!: PollResponseDTO;
  @Input() maxHeight: number = 300;

  chartData: ChartData[] = [];
  maxVotes: number = 0;
  totalVotes: number = 0;

  // Math access for template
  Math = Math;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['poll'] && this.poll) {
      this.prepareChartData();
    }
  }

  private prepareChartData(): void {
    if (!this.poll?.options) return;

    // Filter out options with no votes for cleaner display
    this.chartData = this.poll.options
      .filter(option => (option.voteCount || 0) > 0)
      .map(option => ({
        label: option.optionText,
        value: option.voteCount || 0,
        percentage: 0
      }));

    // Calculate total votes
    this.totalVotes = this.chartData.reduce((sum, item) => sum + item.value, 0);

    // Calculate percentages
    this.chartData.forEach(item => {
      item.percentage = this.totalVotes > 0 ? (item.value / this.totalVotes) * 100 : 0;
    });

    // Find max votes for scaling
    this.maxVotes = Math.max(...this.chartData.map(item => item.value), 1);
  }

  getBarHeight(value: number): number {
    return this.maxVotes > 0 ? (value / this.maxVotes) * this.maxHeight : 0;
  }

  getBarColor(index: number): string {
    const colors = [
      'bg-blue-500',
      'bg-green-500',
      'bg-purple-500',
      'bg-yellow-500',
      'bg-pink-500',
      'bg-indigo-500'
    ];
    return colors[index % colors.length];
  }

  getYAxisTicks(): number[] {
    return [
      this.maxVotes,
      Math.round(this.maxVotes * 0.75),
      Math.round(this.maxVotes * 0.5),
      Math.round(this.maxVotes * 0.25),
      0
    ];
  }
}

interface ChartData {
  label: string;
  value: number;
  percentage: number;
}
