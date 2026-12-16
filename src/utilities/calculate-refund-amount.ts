// The cancellation policy. Refunds and the receipt's policy line both read this
// table, so the email can't promise a different tier from the one we charge.
export const REFUND_TIERS = [
  { minDays: 30, percent: 90 },
  { minDays: 15, percent: 50 },
  { minDays: 7, percent: 25 },
  { minDays: 0, percent: 0 },
] as const;

const DAY_MS = 24 * 60 * 60 * 1000;

export const refundPercentFor = (daysBeforeDeparture: number): number =>
  daysBeforeDeparture < 7
    ? 0
    : daysBeforeDeparture <= 14
      ? 25
      : daysBeforeDeparture <= 29
        ? 50
        : 90;

export const calculateRefundAmount = (
  cancelledAt: Date,
  departureStartDate: Date,
  amount: number,
) => {
  const diffDays =
    (departureStartDate.getTime() - cancelledAt.getTime()) / DAY_MS;
  return Math.floor((amount * refundPercentFor(diffDays)) / 100);
};
