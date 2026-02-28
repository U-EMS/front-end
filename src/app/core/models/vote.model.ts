import { User } from './user.model';
import { PollOption } from './poll-option.model';

export interface Vote {
  id?: number;
  pollOption?: PollOption;
  user?: User;
  createdAt?: string;
}

export interface VoteRequestDTO {
  pollId: number;
  optionId: number;
}

export interface VoteResponseDTO {
  id: number;
  pollId: number;
  optionId: number;
  userId: number;
  votedAt: string;
}
