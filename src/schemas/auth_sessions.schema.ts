import z from 'zod';

export const SessionInfo = z.object({
  location: z.string(),
  device: z.string(),
});

export type TSessionInfo = z.infer<typeof SessionInfo>;
