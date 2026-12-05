import {
  EEMAIL_TEMPLATES,
  TSendEmailTemplate,
} from '../schemas/emails.schema.js';
import { TTransactionNotificationData } from '../schemas/notification_data.schema.js';
import { TTripHub } from '../schemas/trips.schema.js';
import { formatTimeIST } from './date-format.js';
import { REFUND_TIERS } from './calculate-refund-amount.js';
import {
  checklistVariables,
  EMAIL_ROW_SLOTS,
  itineraryVariables,
  packingVariables,
} from './email-blocks.js';

// Formats a transaction notification's stored booking facts into the variables
// of its Resend template (scripts/emails/templates.mjs). Pure, so retries rebuild
// exactly the same email.

const TIME_ZONE = 'Asia/Kolkata';
const DAY_MS = 24 * 60 * 60 * 1000;

const dateParts = (date: Date) =>
  Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: TIME_ZONE,
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
      .formatToParts(date)
      .map(({ type, value }) => [type, value]),
  ) as Record<Intl.DateTimeFormatPartTypes, string>;

// Departure dates are plain 'YYYY-MM-DD'; read them as noon IST so the day never shifts.
export const toDate = (value: string | Date): Date =>
  value instanceof Date
    ? value
    : /^\d{4}-\d{2}-\d{2}$/.test(value)
      ? new Date(`${value}T12:00:00+05:30`)
      : new Date(value);

/** Sat 26 Dec */
export const shortDate = (value: string | Date) => {
  const p = dateParts(toDate(value));
  return `${p.weekday} ${p.day} ${p.month}`;
};

/** Sat 26 Dec 2026 */
export const longDate = (value: string | Date) =>
  `${shortDate(value)} ${dateParts(toDate(value)).year}`;

/** 21 Nov */
const dayMonth = (value: string | Date) => {
  const p = dateParts(toDate(value));
  return `${p.day} ${p.month}`;
};

/** Sat 21 Nov 2026 · 18:42 IST */
const longDateTime = (value: string | Date) =>
  `${longDate(value)} · ${formatTimeIST(toDate(value))}`;

/** Sat 26 Dec → Tue 29 Dec 2026 */
const dateRange = (start: string, end: string) =>
  `${shortDate(start)} → ${longDate(end)}`;

const addDays = (value: string | Date, days: number) =>
  new Date(toDate(value).getTime() + days * DAY_MS);

/** ₹18,998 (paise only when there are some) */
export const money = (amount: string | number, currency: string) => {
  const value = Number(amount);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
};

export const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

const METHOD_LABELS: Record<string, string> = {
  upi: 'UPI',
  card: 'Card',
  netbanking: 'Net banking',
  wallet: 'Wallet',
  emi: 'EMI',
  paylater: 'Pay later',
};
export const paymentMethod = (method: string | null) =>
  (method && METHOD_LABELS[method.toLowerCase()]) || 'Online payment';

const pickupHubs = (data: TTransactionNotificationData): TTripHub[] =>
  data.sourceHubs.length ? data.sourceHubs : [data.destinationHub];

/** "NJP or IXB" */
const fromPoint = (data: TTransactionNotificationData) =>
  pickupHubs(data)
    .map((h) => h.code)
    .join(' or ');

/** "New Jalpaiguri Junction or Bagdogra Airport" */
const meetAt = (data: TTransactionNotificationData) =>
  pickupHubs(data)
    .map((h) => h.name)
    .join(' or ');

const durationPax = (data: TTransactionNotificationData) => {
  const days =
    Math.round(
      (toDate(data.endDate).getTime() - toDate(data.startDate).getTime()) /
        DAY_MS,
    ) + 1;
  return `${days}D / ${days - 1}N · ${plural(data.travelerCount, 'traveller')}`;
};

const clientUrl = () =>
  (process.env.CLIENT_URL ?? 'https://ghumbo.com').replace(/\/$/, '');
const bookingUrl = (data: TTransactionNotificationData) =>
  `${clientUrl()}/my-trips/${encodeURIComponent(data.bookingId)}`;
const tripPageUrl = (data: TTransactionNotificationData) =>
  `${clientUrl()}/trips/${encodeURIComponent(data.tripSlug)}`;

/** Share of the amount paid, as stored on the booking: 90 for ₹21,057 of ₹23,397. */
export const percentOf = (part: string | number, whole: string | number) =>
  Math.round((Number(part) / Number(whole)) * 100);

export const daysBefore = (start: string, at: string | Date) =>
  (toDate(start).getTime() - toDate(at).getTime()) / DAY_MS;

/** "90% back until Wed 17 Feb, 50% until Thu 4 Mar, 25% until Fri 12 Mar" (only tiers still ahead) */
const cancelPolicy = (start: string, from: string | Date) => {
  const parts = REFUND_TIERS.filter((t) => t.percent > 0)
    .map((t) => ({ ...t, until: addDays(start, -t.minDays) }))
    .filter((t) => t.until.getTime() > toDate(from).getTime())
    .map(
      (t, i) =>
        `${t.percent}%${i === 0 ? ' back' : ''} until ${shortDate(t.until)}`,
    );
  return parts.length
    ? parts.join(', ')
    : 'no refund within 7 days of departure';
};

/** Whole IST calendar days from one moment to a 'YYYY-MM-DD' departure. */
const calendarDaysUntil = (start: string, from: string | Date) => {
  const ist = (d: Date) =>
    new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(d);
  return Math.round(
    (Date.parse(start) - Date.parse(ist(toDate(from)))) / DAY_MS,
  );
};

// The trip pack goes out 7 days before departure (transaction worker cron);
// inside that, it follows at the next hourly run; the day before, only
// see-you-tomorrow goes.
const tripPackNote = (start: string, paidAt: string) => {
  const daysLeft = calendarDaysUntil(start, paidAt);
  if (daysLeft > 7)
    return `Your trip pack, with where to meet and a packing list, arrives on ${shortDate(addDays(start, -7))}.`;
  if (daysLeft >= 2)
    return 'Your trip pack, with where to meet and a packing list, follows shortly.';
  return 'Where to meet is above. See you there.';
};

const daysText = (days: number) =>
  days < 1 ? 'less than a day' : plural(Math.floor(days), 'day');

/** "+917003884841" (as stored in GHUMBO_PHONE) → "+91 70038 84841" */
export const supportPhone = (): string | null => {
  const raw = process.env.GHUMBO_PHONE?.trim();
  if (!raw) return null;
  const m = raw.replace(/[\s-]/g, '').match(/^(?:\+?91)?(\d{5})(\d{5})$/);
  return m ? `+91 ${m[1]} ${m[2]}` : raw;
};

export const supportEmail = () =>
  process.env.GHUMBO_SUPPORT_EMAIL?.trim() || 'support@ghumbo.com';

export const buildTransactionEmailTemplate = (
  data: TTransactionNotificationData,
): TSendEmailTemplate['template'] => {
  // The full trip name: destinationName is the region ("West Bengal").
  const tripShort = data.tripName;
  const method = paymentMethod(data.paymentMethod);

  switch (data.category) {
    case 'transaction:trip-seat-confirmed':
      return {
        id: EEMAIL_TEMPLATES.TRIP_SEAT_CONFIRMED,
        variables: {
          USER_NAME: data.firstName,
          TRIP_SHORT: tripShort,
          DEPARTURE_DATE: shortDate(data.startDate),
          BOOKING_REF: data.bookingCode,
          SEATS_TEXT: plural(data.travelerCount, 'seat'),
          FROM_POINT: fromPoint(data),
          DURATION_PAX: durationPax(data),
          DEPARTURE_DATES: dateRange(data.startDate, data.endDate),
          MEET_AT: meetAt(data),
          AMOUNT_PAID: money(data.amount, data.currency),
          PAYMENT_METHOD: method,
          PAID_DATE: dayMonth(data.paidAt),
          TRIP_URL: bookingUrl(data),
          TRIP_PACK_NOTE: tripPackNote(data.startDate, data.paidAt),
        },
      };

    case 'transaction:payment-receipt':
      return {
        id: EEMAIL_TEMPLATES.BILLING_PAYMENT_RECEIPT,
        variables: {
          USER_NAME: data.firstName,
          TRIP_SHORT: tripShort,
          DEPARTURE_DATE: shortDate(data.startDate),
          AMOUNT_PAID: money(data.amount, data.currency),
          PAID_AT: longDateTime(data.paidAt),
          PAYMENT_METHOD: method,
          BOOKING_REF: data.bookingCode,
          TRIP_NAME: data.tripName,
          DEPARTURE_DATES: dateRange(data.startDate, data.endDate),
          FARE_LINE: `${money(Number(data.amount) / data.travelerCount, data.currency)} × ${plural(data.travelerCount, 'traveller')}`,
          CANCEL_POLICY: cancelPolicy(data.startDate, data.paidAt),
          BOOKING_URL: bookingUrl(data),
        },
      };

    case 'transaction:payment-failed':
      return {
        id: EEMAIL_TEMPLATES.TRIP_PAYMENT_FAILED,
        variables: {
          USER_NAME: data.firstName,
          TRIP_SHORT: tripShort,
          SEATS_TEXT: plural(data.travelerCount, 'seat'),
          HOLD_UNTIL: formatTimeIST(toDate(data.holdUntil)),
          BOOKING_REF: data.bookingCode,
          TRIP_NAME: data.tripName,
          DEPARTURE_DATE: longDate(data.startDate),
          TRAVELLER_NAMES: data.travelerNames.join(', '),
          AMOUNT_DUE: money(data.amount, data.currency),
          RETRY_URL: bookingUrl(data),
        },
      };

    case 'transaction:booking-cancelled': {
      const days = daysBefore(data.startDate, data.cancelledAt);
      const refund = Number(data.refundAmount);
      const common = {
        USER_NAME: data.firstName,
        TRIP_SHORT: tripShort,
        BOOKING_REF: data.bookingCode,
        TRIP_NAME: data.tripName,
        DAYS_BEFORE: daysText(days),
        CANCELLED_AT: longDateTime(data.cancelledAt),
        AMOUNT_PAID: money(data.amount, data.currency),
        // From the amounts on the booking, not recomputed from dates.
        CHARGE_LABEL: `Cancellation charge · ${percentOf(data.cancellationFee, data.amount)}%`,
        CHARGE_AMOUNT: `−${money(data.cancellationFee, data.currency)}`,
        TRIP_PAGE_URL: tripPageUrl(data),
      };

      if (refund <= 0)
        return {
          id: EEMAIL_TEMPLATES.BILLING_BOOKING_CANCELLED_NO_REFUND,
          variables: common,
        };

      return {
        id: EEMAIL_TEMPLATES.BILLING_BOOKING_CANCELLED,
        variables: {
          ...common,
          REFUND_PERCENT: `${percentOf(refund, data.amount)}%`,
          REFUND_AMOUNT: money(refund, data.currency),
          PAYMENT_METHOD: method,
        },
      };
    }

    case 'transaction:refund-late-payment':
      return {
        id: EEMAIL_TEMPLATES.BILLING_REFUND_LATE_PAYMENT,
        variables: {
          USER_NAME: data.firstName,
          TRIP_SHORT: tripShort,
          DEPARTURE_DATE: shortDate(data.startDate),
          REFUND_AMOUNT: money(data.refundAmount, data.currency),
          BOOKING_REF: data.bookingCode,
          TRIP_NAME: data.tripName,
          PAID_AT: longDateTime(data.paidAt),
          PAYMENT_METHOD: method,
          TRIP_PAGE_URL: tripPageUrl(data),
        },
      };

    case 'transaction:refund-sent':
      return {
        id: EEMAIL_TEMPLATES.BILLING_REFUND_SENT,
        variables: {
          USER_NAME: data.firstName,
          REFUND_AMOUNT: money(data.refundAmount, data.currency),
          BOOKING_REF: data.bookingCode,
          REFUNDED_AT: longDateTime(data.refundedAt),
          PAYMENT_METHOD: method,
          BOOKING_URL: bookingUrl(data),
        },
      };

    case 'transaction:trip-pack':
      return {
        id: EEMAIL_TEMPLATES.TRIP_PACK,
        variables: {
          USER_NAME: data.firstName,
          TRIP_SHORT: tripShort,
          DAYS_TO_GO: plural(data.daysToGo, 'day'),
          DEPARTURE_DATE: shortDate(data.startDate),
          HERO_IMAGE_URL: data.heroImageUrl,
          HERO_IMAGE_ALT: data.heroImageAlt,
          FROM_POINT: fromPoint(data),
          MEET_AT: meetAt(data),
          COORDINATOR_NAME: data.coordinatorName,
          COORDINATOR_PHONE: data.coordinatorPhone,
          ...itineraryVariables(
            data.days.slice(0, EMAIL_ROW_SLOTS.DAY).map((d) => ({
              day: String(d.day).padStart(2, '0'),
              date: shortDate(addDays(data.startDate, d.day - 1)).toUpperCase(),
              text: d.title,
            })),
          ),
          HEADS_UP_TITLE: data.headsUp.title,
          HEADS_UP_BODY: data.headsUp.body,
          ...packingVariables(data.checklist.slice(0, EMAIL_ROW_SLOTS.PACK)),
          TRIP_URL: bookingUrl(data),
        },
      };

    case 'transaction:departure-tomorrow':
      return {
        id: EEMAIL_TEMPLATES.TRIP_DEPARTURE_TOMORROW,
        variables: {
          USER_NAME: data.firstName,
          DEPARTURE_DATE: shortDate(data.startDate).toUpperCase(),
          TRIP_SHORT: tripShort,
          BOOKING_REF: data.bookingCode,
          FROM_POINT: fromPoint(data),
          MEET_AT: meetAt(data),
          COORDINATOR_NAME: data.coordinatorName,
          COORDINATOR_PHONE: data.coordinatorPhone,
          HEADS_UP_TITLE: data.headsUp.title,
          HEADS_UP_BODY: data.headsUp.body,
          ...checklistVariables(data.checklist.slice(0, EMAIL_ROW_SLOTS.CHECK)),
          TRIP_URL: bookingUrl(data),
        },
      };

    case 'transaction:refund-failed':
      return {
        id: EEMAIL_TEMPLATES.BILLING_REFUND_FAILED,
        variables: {
          USER_NAME: data.firstName,
          REFUND_AMOUNT: money(data.refundAmount, data.currency),
          BOOKING_REF: data.bookingCode,
          TRIED_AT: longDateTime(data.triedAt),
          PAYMENT_METHOD: method,
          SUPPORT_PHONE: supportPhone() || 'our support line',
        },
      };
  }
};
