// import z from 'zod';
// import { SendEmailTemplate } from './emails.schema.js';

import z from 'zod';
import { TripHub } from './trips.schema.js';

// export const SendEmailNotification = z.object({
//   channel: z.literal('email'),
//   destination: z.string(),
//   userId: z.string().optional(),
//   payload: SendEmailTemplate,
//   idempotencyKey: z.string(),
// });

// export const SendNotification = z.discriminatedUnion('channel', [
//   SendEmailNotification,
// ]);

// export type TSendNotification = z.infer<typeof SendNotification>;

// The code itself is never stored: it reaches NotificationService as a transient
// value for the first send only (see TNotificationTransient).
export const VerifyAuthData = z.object({
  category: z.literal('security:verify-auth'),
  type: z.literal(['sign-up', 'sign-in']),
  firstName: z.string(),
  lastName: z.string(),
  device: z.string(),
  location: z.string(),
  requestedAt: z.string(),
  expiresAt: z.string(),
});

// Transaction notifications store booking facts (not formatted copy), so a retry
// rebuilds the same email. NotificationService formats them into template variables.
const TransactionBookingData = z.object({
  bookingId: z.string(),
  bookingCode: z.string(),
  firstName: z.string(),
  tripName: z.string(),
  tripSlug: z.string(),
  destinationName: z.string(),
  startDate: z.string(),
  endDate: z.string(),
  travelerNames: z.array(z.string()),
  travelerCount: z.number(),
  sourceHubs: z.array(TripHub),
  destinationHub: TripHub,
  currency: z.string(),
  amount: z.string(),
  paymentMethod: z.string().nullable(),
});

export const TripSeatConfirmedData = TransactionBookingData.extend({
  category: z.literal('transaction:trip-seat-confirmed'),
  paidAt: z.string(),
});

export const PaymentReceiptData = TransactionBookingData.extend({
  category: z.literal('transaction:payment-receipt'),
  paidAt: z.string(),
});

export const PaymentFailedData = TransactionBookingData.extend({
  category: z.literal('transaction:payment-failed'),
  holdUntil: z.string(),
});

export const BookingCancelledData = TransactionBookingData.extend({
  category: z.literal('transaction:booking-cancelled'),
  cancelledAt: z.string(),
  refundAmount: z.string(),
  cancellationFee: z.string(),
});

export const RefundLatePaymentData = TransactionBookingData.extend({
  category: z.literal('transaction:refund-late-payment'),
  paidAt: z.string(),
  refundAmount: z.string(),
});

export const RefundSentData = TransactionBookingData.extend({
  category: z.literal('transaction:refund-sent'),
  refundAmount: z.string(),
  refundedAt: z.string(),
});

export const RefundFailedData = TransactionBookingData.extend({
  category: z.literal('transaction:refund-failed'),
  refundAmount: z.string(),
  triedAt: z.string(),
});

// Trip pack (7 days out) and see-you-tomorrow (1 day out). Where to meet comes
// from the booking's hubs. The coordinator and the trip's packing facts are copied in when the notification is created,
// so a retry sends the same email even if the trip is edited in between.
const ChecklistItem = z.object({ title: z.string(), body: z.string() });

const TripBriefingData = TransactionBookingData.extend({
  coordinatorName: z.string(),
  coordinatorPhone: z.string(),
  headsUp: ChecklistItem,
  checklist: z.array(ChecklistItem),
});

export const TripPackData = TripBriefingData.extend({
  category: z.literal('transaction:trip-pack'),
  /** Whole days from the send date to departure (IST), 2–7. */
  daysToGo: z.number().int(),
  heroImageUrl: z.string(),
  heroImageAlt: z.string(),
  days: z.array(z.object({ day: z.number(), title: z.string() })),
});

export const TripDepartureTomorrowData = TripBriefingData.extend({
  category: z.literal('transaction:departure-tomorrow'),
});

export const NewSignInData = z.object({
  category: z.literal('security:new-sign-in'),
  firstName: z.string(),
  device: z.string(),
  location: z.string(),
  signedInAt: z.string(),
});

export const NotificationData = z.discriminatedUnion('category', [
  VerifyAuthData,
  NewSignInData,
  TripSeatConfirmedData,
  PaymentReceiptData,
  PaymentFailedData,
  BookingCancelledData,
  RefundLatePaymentData,
  RefundSentData,
  RefundFailedData,
  TripPackData,
  TripDepartureTomorrowData,
]);

export type TNotificationData = z.infer<typeof NotificationData>;
export type TTransactionNotificationData = Extract<
  TNotificationData,
  { category: `transaction:${string}` }
>;
export type TSecurityNotificationData = Extract<
  TNotificationData,
  { category: `security:${string}` }
>;

// Secrets used for one send and never written to notifications.data.
export type TNotificationTransient = {
  otp?: string;
};
