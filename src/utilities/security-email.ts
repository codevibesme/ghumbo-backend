import {
  EEMAIL_TEMPLATES,
  TSendEmailTemplate,
} from '../schemas/emails.schema.js';
import {
  TNotificationTransient,
  TSecurityNotificationData,
} from '../schemas/notification_data.schema.js';
import { formatDateTimeIST, formatTimeIST } from './date-format.js';

// Formats a security notification's stored data (plus any transient secret, like
// the sign-in code) into its Resend template's variables (scripts/emails/templates.mjs).

/** 264043 → "264 043", easier to read and type */
const formatOtp = (otp: string): string =>
  otp.length === 6 ? `${otp.slice(0, 3)} ${otp.slice(3)}` : otp;

export const buildSecurityEmailTemplate = (
  email: string,
  data: TSecurityNotificationData,
  transient: TNotificationTransient = {},
): TSendEmailTemplate['template'] => {
  switch (data.category) {
    case 'security:verify-auth': {
      // The code is never stored, so this only works on the first send.
      if (!transient.otp)
        throw new Error('verify-auth needs the code; it is not stored');

      return {
        id:
          data.type === 'sign-up'
            ? EEMAIL_TEMPLATES.AUTH_VERIFY_SIGN_UP
            : EEMAIL_TEMPLATES.AUTH_VERIFY_SIGN_IN,
        variables: {
          ACCOUNT_EMAIL: email,
          CODE: formatOtp(transient.otp),
          DEVICE: data.device || undefined,
          EXPIRES_AT: formatTimeIST(new Date(data.expiresAt)),
          REQUESTED_AT: formatDateTimeIST(new Date(data.requestedAt)),
          USER_NAME: data.firstName,
          LOCATION: data.location || undefined,
        },
      };
    }

    case 'security:new-sign-in':
      return {
        id: EEMAIL_TEMPLATES.SECURITY_NEW_SIGN_IN,
        variables: {
          USER_NAME: data.firstName || undefined,
          SIGNED_IN_AT: formatDateTimeIST(new Date(data.signedInAt)),
          // Empty → the template's fallback ("a new device" / "Not available").
          DEVICE: data.device || undefined,
          LOCATION: data.location || undefined,
        },
      };
  }
};
