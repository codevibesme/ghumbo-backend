import {
  Controller,
  Get,
  Param,
  Patch,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { PaginatedResponseDto, PaginationReqDto } from '../misc/dto.js';
import {
  InAppNotificationItemDto,
  InAppUnreadCountDto,
} from './in_app_notifications.dto.js';
import { InAppNotificationService } from './in_app_notifications.service.js';
import type { Response } from 'express';
import { type AuthenticatedUserReq } from '../../interfaces/index.js';
import { JwtAuthGuard } from '../authentication/guards/jwt-auth.guard.js';

@Controller('in-app-notifications')
@ApiTags('in-app-notifications')
export class InAppNotificationController {
  constructor(private readonly service: InAppNotificationService) {}

  // Last 30 days, newest first, copy already built.
  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiQuery({ type: PaginationReqDto })
  @ApiOkResponse({ type: PaginatedResponseDto<InAppNotificationItemDto> })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  async list(
    @Req() req: AuthenticatedUserReq,
    @Res() res: Response,
    @Query() pageParams: PaginationReqDto,
  ) {
    const result = await this.service.findForUser(req.user.userId, pageParams);

    return res.status(200).send(result);
  }

  @Get('/unread-count')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOkResponse({ type: InAppUnreadCountDto })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  async unreadCount(@Req() req: AuthenticatedUserReq, @Res() res: Response) {
    const count = await this.service.countUnread(req.user.userId);

    return res.status(200).send({ count });
  }

  @Patch('/read/all')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiOkResponse({ description: 'Ok' })
  async readAll(@Req() req: AuthenticatedUserReq, @Res() res: Response) {
    await this.service.markAllRead(req.user.userId, null);

    return res.status(200).send('OK');
  }

  @Patch('/read/:notificationId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('JWT-auth')
  @ApiParam({ name: 'notificationId', type: String })
  @ApiOkResponse({ description: 'Ok' })
  async read(
    @Req() req: AuthenticatedUserReq,
    @Res() res: Response,
    @Param('notificationId') notificationId: string,
  ) {
    await this.service.markRead(req.user.userId, notificationId, null);

    return res.status(200).send('OK');
  }
}
