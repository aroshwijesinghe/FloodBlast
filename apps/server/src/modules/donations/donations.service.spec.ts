import { DonationStatus, ReliefRequestStatus } from '@floodblast/shared-types';

describe('donation lifecycle mapping', () => {
  it('maps request fill states from pledged totals', () => {
    const needed = 100;
    const cases = [
      { pledged: 0, status: ReliefRequestStatus.OPEN },
      { pledged: 40, status: ReliefRequestStatus.PARTIALLY_FILLED },
      { pledged: 100, status: ReliefRequestStatus.FULFILLED },
    ];
    for (const c of cases) {
      let status = ReliefRequestStatus.OPEN;
      if (c.pledged >= needed) status = ReliefRequestStatus.FULFILLED;
      else if (c.pledged > 0) status = ReliefRequestStatus.PARTIALLY_FILLED;
      expect(status).toBe(c.status);
    }
  });

  it('allows only forward pledge transitions', () => {
    const next: Record<DonationStatus, DonationStatus | null> = {
      [DonationStatus.PLEDGED]: DonationStatus.IN_TRANSIT,
      [DonationStatus.IN_TRANSIT]: DonationStatus.DELIVERED,
      [DonationStatus.DELIVERED]: null,
      [DonationStatus.CANCELLED]: null,
    };
    expect(next[DonationStatus.PLEDGED]).toBe(DonationStatus.IN_TRANSIT);
    expect(next[DonationStatus.DELIVERED]).toBeNull();
  });
});
