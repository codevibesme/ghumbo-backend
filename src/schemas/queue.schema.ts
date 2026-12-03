import z from 'zod';
import { NotificationChannelConfig } from './notifications.schema.js';

/*
========== SECURITY ==========
*/

export const VerifyAuthEvent = z.object({
  name: z.literal('verify:auth'),
  payload: z.object({
    type: z.literal(['sign-up', 'sign-in']),
    channelConfig: NotificationChannelConfig,
    firstName: z.string(),
    lastName: z.string(),
    challengeId: z.uuid(),
    expiresAt: z.string(),
    otp: z.string().length(6, { error: 'Must be 6 digits' }),
    requestedAt: z.string(),
    device: z.string().default(''),
    location: z.string().default(''),
  }),
});
export type TVerifyAuthEvent = z.infer<typeof VerifyAuthEvent>;

// A sign-in from a device this account hasn't used before (not the first one after sign-up).
export const NewSignInEvent = z.object({
  name: z.literal('security:new-sign-in'),
  payload: z.object({
    userId: z.string(),
    sessionId: z.string(),
    signedInAt: z.string(),
    device: z.string().default(''),
    location: z.string().default(''),
  }),
});
export type TNewSignInEvent = z.infer<typeof NewSignInEvent>;

export const SecurityMessageBody = z.object({
  category: z.literal('security'),
  event: z.discriminatedUnion('name', [VerifyAuthEvent, NewSignInEvent]),
});

export type TSecurityMessageBody = z.infer<typeof SecurityMessageBody>;

/*
========== PROMOTION ==========
*/

export const PromotionMessageBody = z.object({
  category: z.literal('promotion'),
  event: z.discriminatedUnion('name', [VerifyAuthEvent]),
});

/*
========== TRANSACTION ==========
*/

export const BookingCreated = z.object({
  name: z.literal('booking:created'),
  payload: z.object({
    bookingId: z.string(),
  }),
});
export type TBookingCreated = z.infer<typeof BookingCreated>;

export const BookingConfirmed = z.object({
  name: z.literal('booking:confirmed'),
  payload: z.object({
    bookingId: z.string(),
  }),
});
export type TBookingConfirmed = z.infer<typeof BookingConfirmed>;

export const BookingPaymentFailed = z.object({
  name: z.literal('booking:payment:failed'),
  payload: z.object({
    bookingId: z.string(),
    // Razorpay payment id of the failed attempt; one email per attempt.
    paymentId: z.string(),
  }),
});
export type TBookingPaymentFailed = z.infer<typeof BookingPaymentFailed>;

export const BookingExpired = z.object({
  name: z.literal('booking:expired'),
  payload: z.object({
    bookingId: z.string(),
  }),
});
export type TBookingExpired = z.infer<typeof BookingExpired>;

export const BookingCancelled = z.object({
  name: z.literal('booking:cancelled'),
  payload: z.object({
    bookingId: z.string(),
  }),
});
export type TBookingCancelled = z.infer<typeof BookingCancelled>;

export const BookingRefundInitiated = z.object({
  name: z.literal('booking:refund:initiated'),
  payload: z.object({
    paymentId: z.string(),
  }),
});
export type TBookingRefundInitiated = z.infer<typeof BookingRefundInitiated>;

export const BookingRefundProcessed = z.object({
  name: z.literal('booking:refund:processed'),
  payload: z.object({
    paymentId: z.string(),
  }),
});
export type TBookingRefundProcessed = z.infer<typeof BookingRefundProcessed>;

export const BookingRefundFailed = z.object({
  name: z.literal('booking:refund:failed'),
  payload: z.object({
    paymentId: z.string(),
  }),
});
export type TBookingRefundFailed = z.infer<typeof BookingRefundFailed>;

export const TransactionMessageBody = z.object({
  category: z.literal('transaction'),
  event: z.discriminatedUnion('name', [
    BookingCreated,
    BookingConfirmed,
    BookingPaymentFailed,
    BookingExpired,
    BookingCancelled,
    BookingRefundInitiated,
    BookingRefundProcessed,
    BookingRefundFailed,
  ]),
});

/*
========== LIFECYCLE ==========
*/

export const WelcomeEvent = z.object({
  name: z.literal('welcome'),
  payload: z.object({
    userId: z.string(),
  }),
});

export const LifecycleMessageBody = z.object({
  category: z.literal('lifecycle'),
  event: z.discriminatedUnion('name', [WelcomeEvent]),
});

/*
========== MESSAGE ==========
*/

export const MessageBody = z.discriminatedUnion('category', [
  SecurityMessageBody,
  PromotionMessageBody,
  TransactionMessageBody,
  LifecycleMessageBody,
]);

export type TMessageBody = z.infer<typeof MessageBody>;
