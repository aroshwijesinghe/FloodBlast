import {
  UserType,
  VerificationVote,
  IncidentStatus,
  VERIFICATION_WEIGHTS,
  DECAY_RATES,
  CONFIDENCE_THRESHOLDS,
} from '@floodblast/shared-types';

export function voteWeight(userType: UserType, vote: VerificationVote): number {
  const key =
    userType === UserType.ADMIN
      ? 'ADMIN'
      : userType === UserType.TRUSTED
        ? 'TRUSTED'
        : userType === UserType.REGISTERED
          ? 'REGISTERED'
          : 'BASIC';
  const weights = VERIFICATION_WEIGHTS[key];
  return vote === VerificationVote.CONFIRM ? weights.confirm : weights.deny;
}

export function decayedScore(
  rawScore: number,
  category: string,
  createdAt: Date,
  now: Date = new Date(),
): number {
  const rate = DECAY_RATES[category];
  if (!rate) return rawScore;
  const hours = Math.max(0, (now.getTime() - createdAt.getTime()) / 3_600_000);
  return rawScore * Math.exp(-rate.lambda * hours);
}

export function statusFromScore(score: number): IncidentStatus {
  if (score >= CONFIDENCE_THRESHOLDS.VERIFIED) return IncidentStatus.VERIFIED;
  if (score < CONFIDENCE_THRESHOLDS.DISMISSED) return IncidentStatus.DISMISSED;
  if (score >= CONFIDENCE_THRESHOLDS.UNVERIFIED_MIN) return IncidentStatus.UNVERIFIED;
  // 0 <= score < 1: keep UNVERIFIED (SRS gap); do not dismiss
  return IncidentStatus.UNVERIFIED;
}
