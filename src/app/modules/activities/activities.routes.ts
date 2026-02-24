import { Routes } from '@angular/router';
import { ActivityListComponent } from './components/activity-list/activity-list.component';
import { ActivityTreeComponent } from './components/activity-tree/activity-tree.component';

export const ACTIVITIES_ROUTES: Routes = [
  {
    path: '',
    component: ActivityListComponent
  },
  {
    path: 'tree/:activityId/:activityName',
    component: ActivityTreeComponent
  }
];
