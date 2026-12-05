import z from 'zod';

export enum ENotificationCategory {
  PROMOTION = 'promotion',
  TRANSACTION = 'transaction',
  SECURITY = 'security',
  LIFECYCLE = 'lifecycle',
}

export enum ENotificationChannel {
  EMAIL = 'email',
  WHATSAPP = 'whatsapp',
  IN_APP = 'in_app',
}

export const EmailChannelConfig = z.object({
  channel: z.literal('email'),
  email: z.string(),
});

export const WhatsAppChannelConfig = z.object({
  channel: z.literal('whatsapp'),
  phone: z.string(),
});

export const InAppChannelConfig = z.object({
  channel: z.literal('in_app'),
  userId: z.ulid(),
});

export const NotificationChannelConfig = z.discriminatedUnion('channel', [
  EmailChannelConfig,
  WhatsAppChannelConfig,
  InAppChannelConfig,
]);

export type TNotificationChannelConfig = z.infer<
  typeof NotificationChannelConfig
>;
export type TEmailChannelConfig = z.infer<typeof EmailChannelConfig>;
export type TWhatsAppChannelConfig = z.infer<typeof WhatsAppChannelConfig>;
export type TInAppChannelConfig = z.infer<typeof InAppChannelConfig>;
