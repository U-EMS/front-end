import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataService } from '../../../core/services/data.service';

@Component({
  selector: 'app-data-example',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="p-6">
      <h2 class="text-2xl font-bold mb-4">Data Service with Caching Example</h2>
      
      @if (loading) {
        <div class="text-center py-4">
          <div class="inline-block w-6 h-6 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
          <p class="mt-2 text-gray-600">Loading data...</p>
        </div>
      }
      
      @if (error) {
        <div class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          <strong>Error:</strong> {{ error }}
        </div>
      }
      
      @if (data && !loading) {
        <div class="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-4">
          <strong>✅ Data loaded successfully!</strong> 
          @if (isFromCache) {
            <span class="ml-2 text-sm">(From cache - instant load!)</span>
          } @else {
            <span class="ml-2 text-sm">(From API - first time load)</span>
          }
        </div>
        
        <div class="bg-white border border-gray-200 rounded-lg p-4">
          <h3 class="font-semibold mb-2">Data:</h3>
          <pre class="bg-gray-50 p-3 rounded text-sm overflow-auto">{{ data | json }}</pre>
        </div>
      }
      
      <div class="mt-6 space-x-4">
        <button 
          (click)="loadData()" 
          class="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          [disabled]="loading">
          {{ loading ? 'Loading...' : 'Load Data' }}
        </button>
        
        <button 
          (click)="clearCacheAndReload()" 
          class="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition-colors"
          [disabled]="loading">
          Clear Cache & Reload
        </button>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class DataExampleComponent implements OnInit {
  data: any = null;
  loading = false;
  error: string | null = null;
  isFromCache = false;

  constructor(private dataService: DataService) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading = true;
    this.error = null;
    
    // Check if we already have data (indicating it might come from cache)
    const hadDataBefore = !!this.data;
    
    this.dataService.getData().subscribe({
      next: (result) => {
        this.data = result;
        this.loading = false;
        // If we had data before and got instant response, it's likely from cache
        this.isFromCache = hadDataBefore && this.loading === false;
      },
      error: (err) => {
        this.error = 'Failed to load data';
        this.loading = false;
        console.error('Error loading data:', err);
      }
    });
  }

  clearCacheAndReload(): void {
    this.dataService.clearCache();
    this.isFromCache = false;
    this.loadData();
  }
}
