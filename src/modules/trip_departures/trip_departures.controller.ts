import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { TripDepartureService } from './trip_departures.service.js';
import type { Response } from 'express';
import { TripDepartureDto } from './trip_departures.dto.js';
import { PaginationReqDto } from '../misc/dto.js';

@Controller('departures')
@ApiTags('departures')
export class TripDepartureController {
  constructor(private readonly service: TripDepartureService) {}

  @Get('/trip/:tripId')
  @ApiOkResponse({ type: TripDepartureDto, isArray: true })
  @ApiParam({ name: 'tripId', type: 'string' })
  @ApiBadRequestResponse({ description: 'Bad request' })
  @ApiNotFoundResponse({ description: 'Not found' })
  async findAllByCountryName(
    @Res() res: Response,
    @Param('tripId') tripId: string,
  ) {
    const data = await this.service.findByTripId(tripId);

    return res.status(200).send(data);
  }

  @Get('/upcoming')
  @ApiQuery({ type: PaginationReqDto })
  @ApiOkResponse({ type: TripDepartureDto, isArray: true })
  @ApiBadRequestResponse({ description: 'Bad request' })
  async findUpcoming(
    @Res() res: Response,
    @Query() pageParams: PaginationReqDto,
  ) {
    const data = await this.service.findUpcoming(pageParams);

    return res.status(200).send(data);
  }
}
