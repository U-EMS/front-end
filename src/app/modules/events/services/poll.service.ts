import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PollResponseDTO, PollRequestDTO, PollTotalVotesResponseDTO } from '../../../core/models/poll.model';

@Injectable({
  providedIn: 'root'
})
export class PollService {
  private readonly apiUrl = '/api/polls';

  constructor(private http: HttpClient) { }

  getPollsByEvent(eventId: number): Observable<PollResponseDTO[]> {
    return this.http.get<PollResponseDTO[]>(`${this.apiUrl}/event/${eventId}`);
  }

  getPollById(pollId: number): Observable<PollResponseDTO> {
    return this.http.get<PollResponseDTO>(`${this.apiUrl}/${pollId}`);
  }

  createPoll(pollRequest: PollRequestDTO): Observable<PollResponseDTO> {
    return this.http.post<PollResponseDTO>(this.apiUrl, pollRequest);
  }

  getTotalVotesByPollId(pollId: number): Observable<PollTotalVotesResponseDTO> {
    return this.http.get<PollTotalVotesResponseDTO>(`${this.apiUrl}/${pollId}/total-votes`);
  }

  disablePoll(pollId: number): Observable<PollResponseDTO> {
    return this.http.patch<PollResponseDTO>(`${this.apiUrl}/${pollId}/disable`, {});
  }

  deletePoll(pollId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${pollId}`);
  }
}
