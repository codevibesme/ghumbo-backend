import type { TNotificationData } from '../schemas/notification_data.schema.js';
import { formatTimeIST } from './date-format.js';
import {
  addWorkingDays,
  daysBefore,
  money,
  plural,
  shortDate,
  supportEmail,
  supportPhone,
  tierFor,
  toDate,
} from './transaction-email.js';

// Turns a notification's stored facts into the strings the bell shows. Built on
// read, so copy changes need no client release and the payment-failed row drops
// its button once the hold has ended. Same facts as the emails (transaction-email.ts).

export type TInAppKind = 'ok' | 'warn' | 'alert' | 'cancel' | 'money';

export type TInAppContent = {
  kind: TInAppKind;
  title: string;
  body: string;
  /** Client route, e.g. /my-trips/:bookingId */
  href: string;
  action: { label: string; href: string } | null;
};

/** "your UPI", "your card"… for "Should reach your … by" */
const REFUND_TO: Record<string, string> = {
  upi: 'UPI',
  card: 'card',
  netbanking: 'bank account',
  wallet: 'wallet',
  emi: 'card',
  paylater: 'pay-later account',
};
const refundTo = (method: string | null) =>
  (method && REFUND_TO[method.toLowerCase()]) || 'account';

const supportLine = () => {
  const phone = supportPhone();
  return phone ? `Call ${phone}` : `Write to ${supportEmail()}`;
};

/** null = this notification never shows in the bell (security, receipt). */
export const buildInAppContent = (
  data: TNotificationData,
  now: Date = new Date(),
): TInAppContent | null => {
  if (!data.category.startsWith('transaction:')) return null;

  const d = data as Extract<
    TNotificationData,
    { category: `transaction:${string}` }
  >;
  const href = `/my-trips/${encodeURIComponent(d.bookingId)}`;
  // Trip name, not destinationName: that's the region ("West Bengal").
  const when = `${d.tripName} · ${shortDate(d.startDate)}`;
  const base = { href, action: null };

  switch (d.category) {
    case 'transaction:trip-seat-confirmed':
      return {
        ...base,
        kind: 'ok',
        title: `You’re going to ${d.tripName}`,
        body: `${plural(d.travelerCount, 'seat')} · ${shortDate(d.startDate)} → ${shortDate(d.endDate)}. Booking ${d.bookingCode}.`,
      };

    case 'transaction:payment-failed': {
      const holdUntil = toDate(d.holdUntil);
      const held = holdUntil.getTime() > now.getTime();
      const seats = plural(d.travelerCount, 'seat');
      return {
        ...base,
        kind: 'warn',
        title: 'Payment didn’t go through',
        body: held
          ? `${when}. Your ${seats} ${d.travelerCount === 1 ? 'is' : 'are'} held till ${formatTimeIST(holdUntil)}, so try again.`
          : `${when}. The hold ended at ${formatTimeIST(holdUntil)} and nothing was charged.`,
        action: held ? { label: 'Retry payment', href } : null,
      };
    }

    case 'transaction:booking-cancelled': {
      const refund = Number(d.refundAmount);
      const trip = `${d.tripName} · ${shortDate(d.startDate)}`;
      if (refund <= 0)
        return {
          ...base,
          kind: 'cancel',
          title: 'Booking cancelled',
          body: `${trip}. Under 7 days to go, so no refund.`,
        };
      const tier = tierFor(daysBefore(d.startDate, d.cancelledAt));
      return {
        ...base,
        kind: 'cancel',
        title: `Booking cancelled, ${money(refund, d.currency)} refund started`,
        body: `${trip}. ${tier.percent}% back, lands by ${shortDate(addWorkingDays(d.cancelledAt, 7))}.`,
      };
    }

    case 'transaction:refund-late-payment':
      return {
        ...base,
        kind: 'money',
        title: 'Seats had gone, full refund started',
        body: `${when}. Your payment landed after the hold ended. ${money(d.refundAmount, d.currency)} is back by ${shortDate(addWorkingDays(d.paidAt, 7))}.`,
      };

    case 'transaction:refund-sent': {
      const landsBy = addWorkingDays(d.refundedAt, 7);
      return {
        ...base,
        kind: 'money',
        title: `${money(d.refundAmount, d.currency)} refunded`,
        body:
          landsBy.getTime() > now.getTime()
            ? `${d.tripName} · ${d.bookingCode}. Should reach your ${refundTo(d.paymentMethod)} by ${shortDate(landsBy)}.`
            : `${d.tripName} · ${d.bookingCode}. Sent to your ${refundTo(d.paymentMethod)} on ${shortDate(d.refundedAt)}.`,
      };
    }

    case 'transaction:refund-failed':
      return {
        ...base,
        kind: 'alert',
        title: 'Your refund needs your help',
        body: `${money(d.refundAmount, d.currency)} for ${d.bookingCode} couldn’t be sent back. ${supportLine()} and we’ll pay it another way.`,
      };

    default:
      return null;
  }
};
