import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProfileImageUploadComponent } from './components/profile-image-upload/profile-image-upload.component';

@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    ProfileImageUploadComponent
  ],
  exports: [
    ProfileImageUploadComponent
  ]
})
export class SharedModule { }
