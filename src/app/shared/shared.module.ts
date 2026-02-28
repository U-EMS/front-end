import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProfileImageUploadComponent } from './components/profile-image-upload/profile-image-upload.component';
import { NoPollsStateComponent } from './components/no-polls-state/no-polls-state.component';

@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    ProfileImageUploadComponent,
    NoPollsStateComponent
  ],
  exports: [
    ProfileImageUploadComponent,
    NoPollsStateComponent
  ]
})
export class SharedModule { }
