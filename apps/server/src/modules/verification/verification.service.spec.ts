import { UserType, VerificationVote, IncidentStatus } from '@floodblast/shared-types';
import {
  voteWeight,
  statusFromScore,
  decayedScore,
} from './verification-scoring';

describe('verification scoring', () => {
  it('applies role weights', () => {
    expect(voteWeight(UserType.BASIC, VerificationVote.CONFIRM)).toBe(1);
    expect(voteWeight(UserType.BASIC, VerificationVote.DENY)).toBe(-1.5);
    expect(voteWeight(UserType.TRUSTED, VerificationVote.CONFIRM)).toBe(10);
  });

  it('maps confidence thresholds', () => {
    expect(statusFromScore(5)).toBe(IncidentStatus.VERIFIED);
    expect(statusFromScore(3)).toBe(IncidentStatus.UNVERIFIED);
    expect(statusFromScore(-0.1)).toBe(IncidentStatus.DISMISSED);
    expect(statusFromScore(0.5)).toBe(IncidentStatus.UNVERIFIED);
  });

  it('decays flood confidence over time', () => {
    const created = new Date(Date.now() - 8.66 * 3_600_000);
    const score = decayedScore(10, 'FLOOD', created);
    expect(score).toBeLessThan(6);
    expect(score).toBeGreaterThan(4);
  });
});
