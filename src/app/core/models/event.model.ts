import { StudentActivity } from './student-activity.model';
import { Committee } from './committee.model';

export enum EventVisibility {
  PUBLIC = 'PUBLIC',
  PRIVATE = 'PRIVATE'
}

export enum EventStatus {
  UPCOMING = 'UPCOMING',
  LIVE = 'LIVE',
  ENDED = 'ENDED'
}

export interface Event {
  id?: number;
  title: string;
  description: string;
  startAt: string;
  endAt: string;
  visibility?: EventVisibility;
  deadline?: string;
  activity?: StudentActivity;
  committee?: Committee;
  location?: string;
  status?: string;
  tags?: string[];
  bannerImage?: string;
  eventColor?: string;
  isDeleted?: boolean;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
}
