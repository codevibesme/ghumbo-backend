import { Injectable } from '@nestjs/common';
import { Resend } from 'resend';
import { TSendEmailTemplate } from '../../schemas/emails.schema.js';

// Outside production, send with the `local-*` copy of each Resend template so
// template edits never touch what prod sends (same Resend account for both).
const templateAlias = (id: string): string =>
  process.env.ENV === 'production' ? id : `local-${id}`;

// Resend only applies a variable's fallback when the key is missing, so drop
// empty values (unknown device, unused row slots) instead of sending ''.
const presentVariables = (
  variables: Record<string, string | undefined>,
): Record<string, string> =>
  Object.fromEntries(
    Object.entries(variables).filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === 'string' && entry[1].trim() !== '',
    ),
  );

@Injectable()
export class EmailService {
  private readonly client: Resend;

  constructor() {
    this.client = new Resend(process.env.RESEND_API_KEY);
  }

  async sendWithTemplate(data: TSendEmailTemplate): Promise<void> {
    const response = await this.client.emails.send(
      {
        to: [data.to],
        template: {
          id: templateAlias(data.template.id),
          variables: presentVariables(data.template.variables),
        },
        attachments: data.attachments,
        scheduledAt: data.scheduledAt,
        headers: data.unsubscribeUrl
          ? {
              'List-Unsubscribe': `<${data.unsubscribeUrl}>, <mailto:unsubscribe@ghumbo.com?subject=unsubscribed>`,
              'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
            }
          : {},
      },
      {
        idempotencyKey: data.idempotencyKey,
      },
    );

    if (response.error) {
      throw response.error;
    }
  }
}
