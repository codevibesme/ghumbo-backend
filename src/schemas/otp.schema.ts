import z from 'zod';

export enum EOtpChannel {
  EMAIL = 'email',
  WHATSAPP = 'whatsapp',
}

export const ChallengeContext = z.object({
  type: z.literal(['sign-up', 'sign-in']),
  firstName: z.string(),
  lastName: z.string().default(''),
  email: z.string().nullable().default(null),
  phone: z.string().nullable().default(null),
});
export type TChallengeContext = z.infer<typeof ChallengeContext>;

export const CreateChallenge = z.object({
  channel: z.enum(EOtpChannel),
  destination: z.string(),
  challengeId: z.string(),
  expiresAt: z.string(),
  context: ChallengeContext,
});

export type TCreateChallenge = z.infer<typeof CreateChallenge>;

export const Challenge = CreateChallenge.omit({
  challengeId: true,
  expiresAt: true,
}).extend({
  otpHash: z.string(),
});

export type TChallenge = z.infer<typeof Challenge>;

export const CreateChallengeResponse = z.object({
  otp: z.string(),
  expiresAt: z.string(),
  expiresIn: z.number(),
  resendAfter: z.number(),
});
export type TCreateChallengeResponse = z.infer<typeof CreateChallengeResponse>;
