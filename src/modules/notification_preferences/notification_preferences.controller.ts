import { Body, Controller, Patch, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { NotificationPreferenceService } from './notification_preferences.service.js';
import type { Response } from 'express';
import { UpdateNotificationPreferenceDto } from './notification_preferences.dto.js';
import { type AuthenticatedUserReq } from '../../interfaces/index.js';
import { JwtAuthGuard } from '../authentication/guards/jwt-auth.guard.js';

@Controller('notification-preferences')
@ApiTags('notification-preferences')
export class NotificationPreferenceController {
  constructor(private readonly service: NotificationPreferenceService) {}

  @Patch()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOkResponse({ description: 'Preference updated successfully' })
  async update(
    @Req() req: AuthenticatedUserReq,
    @Res() res: Response,
    @Body() body: UpdateNotificationPreferenceDto,
  ) {
    await this.service.update(req.user.userId, body, null);

    return res.status(200).send('Preference updated successfully');
  }
}
