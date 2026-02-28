import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { VoteRequestDTO, VoteResponseDTO } from '../../../core/models/vote.model';

@Injectable({
  providedIn: 'root'
})
export class VoteService {
  private readonly apiUrl = '/api/votes';

  constructor(private http: HttpClient) {}

  castVote(voteRequest: VoteRequestDTO): Observable<VoteResponseDTO> {
    return this.http.post<VoteResponseDTO>(this.apiUrl, voteRequest);
  }
}
