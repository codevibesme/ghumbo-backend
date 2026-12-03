import z from 'zod';

const MAX_VALUE = 2000;
const text = z.string().trim().min(1).max(MAX_VALUE);
const url = z.url().max(MAX_VALUE);
const optionalText = text.optional();
const rowSlot = z.string().max(MAX_VALUE).optional();

export enum EEMAIL_TEMPLATES {
  AUTH_VERIFY_SIGN_IN = 'auth-verify-sign-in',
  AUTH_VERIFY_SIGN_UP = 'auth-verify-sign-up',
  SECURITY_NEW_SIGN_IN = 'security-new-sign-in',
  LIFECYCLE_WELCOME = 'lifecycle-welcome',
  TRIP_SEAT_CONFIRMED = 'trip-seat-confirmed',
  TRIP_PACK = 'trip-pack',
  TRIP_DEPARTURE_TOMORROW = 'trip-departure-tomorrow',
  LIFECYCLE_AFTER_TRIP = 'lifecycle-after-trip',
  LIFECYCLE_WAITLIST_OPEN = 'lifecycle-waitlist-open',
  LIFECYCLE_REVIEW_REMINDER = 'lifecycle-review-reminder',
  BILLING_PAYMENT_RECEIPT = 'billing-payment-receipt',
  TRIP_PAYMENT_FAILED = 'trip-payment-failed',
  BILLING_BOOKING_CANCELLED = 'billing-booking-cancelled',
  BILLING_BOOKING_CANCELLED_NO_REFUND = 'billing-booking-cancelled-no-refund',
  BILLING_REFUND_LATE_PAYMENT = 'billing-refund-late-payment',
  BILLING_REFUND_SENT = 'billing-refund-sent',
  BILLING_REFUND_FAILED = 'billing-refund-failed',
}

// verify:auth (sign-in / sign-up code). DEVICE and LOCATION fall back in the
// template ("Not available") when left out or empty (EmailService drops empty values).
const AuthVerifyVariables = z.strictObject({
  USER_NAME: text,
  CODE: text,
  EXPIRES_AT: text,
  REQUESTED_AT: text,
  DEVICE: optionalText,
  LOCATION: optionalText,
  ACCOUNT_EMAIL: z.email(),
});

export const AuthVerifySignInEmailTemplate = z.object({
  id: z.literal(EEMAIL_TEMPLATES.AUTH_VERIFY_SIGN_IN),
  variables: AuthVerifyVariables,
});

export const AuthVerifySignUpEmailTemplate = z.object({
  id: z.literal(EEMAIL_TEMPLATES.AUTH_VERIFY_SIGN_UP),
  variables: AuthVerifyVariables,
});

// security:new-sign-in. DEVICE / LOCATION fall back in the template when empty.
export const SecurityNewSignInEmailTemplate = z.object({
  id: z.literal(EEMAIL_TEMPLATES.SECURITY_NEW_SIGN_IN),
  variables: z.strictObject({
    USER_NAME: optionalText,
    SIGNED_IN_AT: text,
    DEVICE: optionalText,
    LOCATION: optionalText,
  }),
});

export const LifecycleWelcomeEmailTemplate = z.object({
  id: z.literal(EEMAIL_TEMPLATES.LIFECYCLE_WELCOME),
  variables: z.strictObject({
    USER_NAME: optionalText,
    ACCOUNT_EMAIL: z.email(),
    // Build with departureBoardVariables(trips) from utilities/email-blocks.ts
    TRIP_1_HTML: text,
    TRIP_2_HTML: rowSlot,
    TRIP_3_HTML: rowSlot,
    TRIP_4_HTML: rowSlot,
    UNSUBSCRIBE_LINK: url,
  }),
});

// booking:confirmed (trips@). Dates as 'Sat 26 Dec' / 'Sat 26 Dec → Tue 29 Dec 2026';
// mono rows are uppercased by the template.
export const TripSeatConfirmedEmailTemplate = z.object({
  id: z.literal(EEMAIL_TEMPLATES.TRIP_SEAT_CONFIRMED),
  variables: z.strictObject({
    USER_NAME: optionalText,
    TRIP_SHORT: text,
    DEPARTURE_DATE: text,
    BOOKING_REF: text,
    SEATS_TEXT: text,
    FROM_POINT: text,
    DURATION_PAX: text,
    DEPARTURE_DATES: text,
    MEET_AT: text,
    AMOUNT_PAID: text,
    PAYMENT_METHOD: text,
    PAID_DATE: text,
    TRIP_URL: url,
    TRIP_PACK_DATE: text,
  }),
});

export const TripPackEmailTemplate = z.object({
  id: z.literal(EEMAIL_TEMPLATES.TRIP_PACK),
  variables: z.strictObject({
    USER_NAME: optionalText,
    TRIP_SHORT: text,
    DEPARTURE_DATE: text,
    HERO_IMAGE_URL: url,
    HERO_IMAGE_ALT: text,
    PICKUP_POINT: text,
    PICKUP_TIME: text,
    LEAVES_AT: text,
    COORDINATOR_NAME: text,
    COORDINATOR_PHONE: text,
    DAY_1_HTML: rowSlot,
    DAY_2_HTML: rowSlot,
    DAY_3_HTML: rowSlot,
    DAY_4_HTML: rowSlot,
    DAY_5_HTML: rowSlot,
    DAY_6_HTML: rowSlot,
    DAY_7_HTML: rowSlot,
    DAY_8_HTML: rowSlot,
    HEADS_UP_TITLE: text,
    HEADS_UP_BODY: text,
    PACK_1_HTML: rowSlot,
    PACK_2_HTML: rowSlot,
    PACK_3_HTML: rowSlot,
    PACK_4_HTML: rowSlot,
    PACK_5_HTML: rowSlot,
    PACK_6_HTML: rowSlot,
    PACK_7_HTML: rowSlot,
    PACK_8_HTML: rowSlot,
    TRIP_URL: url,
  }),
});

export const TripDepartureTomorrowEmailTemplate = z.object({
  id: z.literal(EEMAIL_TEMPLATES.TRIP_DEPARTURE_TOMORROW),
  variables: z.strictObject({
    USER_NAME: optionalText,
    DEPARTURE_DATE: text,
    BOOKING_REF: text,
    PICKUP_TIME: text,
    LEAVES_AT: text,
    PICKUP_POINT: text,
    COORDINATOR_NAME: text,
    COORDINATOR_PHONE: text,
    HEADS_UP_TITLE: text,
    HEADS_UP_BODY: text,
    CHECK_1_HTML: rowSlot,
    CHECK_2_HTML: rowSlot,
    CHECK_3_HTML: rowSlot,
    CHECK_4_HTML: rowSlot,
    CHECK_5_HTML: rowSlot,
    CHECK_6_HTML: rowSlot,
    TRIP_URL: url,
  }),
});

export const LifecycleAfterTripEmailTemplate = z.object({
  id: z.literal(EEMAIL_TEMPLATES.LIFECYCLE_AFTER_TRIP),
  variables: z.strictObject({
    USER_NAME: optionalText,
    TRIP_SHORT: text,
    TRIP_END_DATE: text,
    REVIEW_URL: url,
    REVIEWER_DISPLAY: text,
    // Build with nextTripVariables(trips) from utilities/email-blocks.ts
    NEXT_1_HTML: text,
    NEXT_2_HTML: rowSlot,
    NEXT_3_HTML: rowSlot,
    NEXT_4_HTML: rowSlot,
    UNSUBSCRIBE_LINK: url,
  }),
});

export const LifecycleWaitlistOpenEmailTemplate = z.object({
  id: z.literal(EEMAIL_TEMPLATES.LIFECYCLE_WAITLIST_OPEN),
  variables: z.strictObject({
    DESTINATION: text,
    DESTINATION_BLURB: text,
    DEPARTURE_DATES: text,
    PRICE_FROM: text,
    GROUP_SIZE: text,
    ACCESS_END_DATE: text,
    DESTINATION_URL: url,
    UNSUBSCRIBE_LINK: url,
  }),
});

export const LifecycleReviewReminderEmailTemplate = z.object({
  id: z.literal(EEMAIL_TEMPLATES.LIFECYCLE_REVIEW_REMINDER),
  variables: z.strictObject({
    USER_NAME: optionalText,
    TRIP_SHORT: text,
    TRIP_END_DATE: text,
    DAYS_SINCE: text,
    REVIEW_URL: url,
    REVIEWER_DISPLAY: text,
    UNSUBSCRIBE_LINK: url,
  }),
});

// booking:confirmed (billing@). No PDF invoice yet; the email is the receipt.
export const BillingPaymentReceiptEmailTemplate = z.object({
  id: z.literal(EEMAIL_TEMPLATES.BILLING_PAYMENT_RECEIPT),
  variables: z.strictObject({
    USER_NAME: optionalText,
    TRIP_SHORT: text,
    DEPARTURE_DATE: text,
    AMOUNT_PAID: text,
    PAID_AT: text,
    PAYMENT_METHOD: text,
    BOOKING_REF: text,
    TRIP_NAME: text,
    DEPARTURE_DATES: text,
    FARE_LINE: text,
    CANCEL_POLICY: text,
    BOOKING_URL: url,
  }),
});

// booking:payment:failed (trips@). HOLD_UNTIL is the hold's end time, '18:45 IST'.
export const TripPaymentFailedEmailTemplate = z.object({
  id: z.literal(EEMAIL_TEMPLATES.TRIP_PAYMENT_FAILED),
  variables: z.strictObject({
    USER_NAME: optionalText,
    TRIP_SHORT: text,
    SEATS_TEXT: text,
    HOLD_UNTIL: text,
    BOOKING_REF: text,
    TRIP_NAME: text,
    DEPARTURE_DATE: text,
    TRAVELLER_NAMES: text,
    AMOUNT_DUE: text,
    RETRY_URL: url,
  }),
});

// booking:cancelled (billing@). CHARGE_AMOUNT carries its own sign, '−₹2,340'.
export const BillingBookingCancelledEmailTemplate = z.object({
  id: z.literal(EEMAIL_TEMPLATES.BILLING_BOOKING_CANCELLED),
  variables: z.strictObject({
    USER_NAME: optionalText,
    TRIP_SHORT: text,
    BOOKING_REF: text,
    TRIP_NAME: text,
    DAYS_BEFORE: text,
    REFUND_PERCENT: text,
    REFUND_AMOUNT: text,
    CANCELLED_AT: text,
    PAYMENT_METHOD: text,
    LANDS_BY: text,
    AMOUNT_PAID: text,
    CHARGE_LABEL: text,
    CHARGE_AMOUNT: text,
    TRIP_PAGE_URL: url,
  }),
});

// booking:cancelled with a ₹0 refund (under 7 days before departure).
export const BillingBookingCancelledNoRefundEmailTemplate = z.object({
  id: z.literal(EEMAIL_TEMPLATES.BILLING_BOOKING_CANCELLED_NO_REFUND),
  variables: z.strictObject({
    USER_NAME: optionalText,
    TRIP_SHORT: text,
    BOOKING_REF: text,
    TRIP_NAME: text,
    DAYS_BEFORE: text,
    CANCELLED_AT: text,
    AMOUNT_PAID: text,
    CHARGE_LABEL: text,
    CHARGE_AMOUNT: text,
    TRIP_PAGE_URL: url,
  }),
});

// booking:refund:initiated, only when the refund is for a late payment (billing@).
export const BillingRefundLatePaymentEmailTemplate = z.object({
  id: z.literal(EEMAIL_TEMPLATES.BILLING_REFUND_LATE_PAYMENT),
  variables: z.strictObject({
    USER_NAME: optionalText,
    TRIP_SHORT: text,
    DEPARTURE_DATE: text,
    REFUND_AMOUNT: text,
    BOOKING_REF: text,
    TRIP_NAME: text,
    PAID_AT: text,
    PAYMENT_METHOD: text,
    LANDS_BY: text,
    TRIP_PAGE_URL: url,
  }),
});

// booking:refund:processed (billing@).
export const BillingRefundSentEmailTemplate = z.object({
  id: z.literal(EEMAIL_TEMPLATES.BILLING_REFUND_SENT),
  variables: z.strictObject({
    USER_NAME: optionalText,
    REFUND_AMOUNT: text,
    BOOKING_REF: text,
    REFUNDED_AT: text,
    PAYMENT_METHOD: text,
    CHASE_AFTER: text,
    BOOKING_URL: url,
  }),
});

// booking:refund:failed (billing@). SUPPORT_PHONE from GHUMBO_PHONE.
export const BillingRefundFailedEmailTemplate = z.object({
  id: z.literal(EEMAIL_TEMPLATES.BILLING_REFUND_FAILED),
  variables: z.strictObject({
    USER_NAME: optionalText,
    REFUND_AMOUNT: text,
    BOOKING_REF: text,
    TRIED_AT: text,
    PAYMENT_METHOD: text,
    SUPPORT_PHONE: text,
  }),
});

export const EmailTemplate = z.discriminatedUnion('id', [
  AuthVerifySignInEmailTemplate,
  AuthVerifySignUpEmailTemplate,
  SecurityNewSignInEmailTemplate,
  LifecycleWelcomeEmailTemplate,
  TripSeatConfirmedEmailTemplate,
  TripPackEmailTemplate,
  TripDepartureTomorrowEmailTemplate,
  LifecycleAfterTripEmailTemplate,
  LifecycleWaitlistOpenEmailTemplate,
  LifecycleReviewReminderEmailTemplate,
  BillingPaymentReceiptEmailTemplate,
  TripPaymentFailedEmailTemplate,
  BillingBookingCancelledEmailTemplate,
  BillingBookingCancelledNoRefundEmailTemplate,
  BillingRefundLatePaymentEmailTemplate,
  BillingRefundSentEmailTemplate,
  BillingRefundFailedEmailTemplate,
]);

export type TEmailTemplatePayload = z.infer<typeof EmailTemplate>;

export const EmailAttachment = z.object({
  path: url,
  filename: text,
});

export const SendEmailTemplate = z.object({
  to: text,
  template: EmailTemplate,
  attachments: z.array(EmailAttachment).optional(),
  idempotencyKey: optionalText,
  scheduledAt: optionalText,
  unsubscribeUrl: optionalText,
});

export type TSendEmailTemplate = z.infer<typeof SendEmailTemplate>;
