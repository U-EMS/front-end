import { Event } from './event.model';

export interface PollResponseDTO {
  id: number;
  title: string;
  description: string;
  enabled: boolean;
  tags: string[];
  event: Event;
  options: PollOptionDTO[]; // Changed from pollOptions to match API response
  totalVotes?: number; // Calculated field from API
  createdAt?: string;
  updatedAt?: string;
}

export interface PollOptionDTO {
  id: number;
  optionText: string;
  voteCount?: number; // Calculated field from API
}

export interface PollRequestDTO {
  title: string;
  description: string;
  eventId: number;
  tags?: string[];
  options: string[];
}

export interface PollTotalVotesResponseDTO {
  pollId?: number;
  totalVotes?: number;
  voteCount?: number;
  total?: number;
}

export interface Poll {
  id?: number;
  title: string;
  description: string;
  enabled?: boolean;
  tags?: string[];
  event?: Event;
  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
}

export interface PollOption {
  id?: number;
  optionText: string;
  poll?: Poll;
}
