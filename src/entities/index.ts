import { CountryEntity } from './countries.entity.js';
import { DestinationEntity } from './destinations.entity.js';
import { TripDepartureEntity } from './trip_departures.entity.js';
import { TripEntity } from './trips.entity.js';
import { AuthSessionEntity } from './auth_sessions.entity.js';
import { UserEntity } from './users.entity.js';
import { AuthIdentityEntity } from './auth_identities.entity.js';
import { TripReviewEntity } from './trip_reviews.entity.js';
import { TravelerEntity } from './travelers.entity.js';
import { BookingEntity } from './bookings.entity.js';
import { BookingTravelerEntity } from './booking_travelers.entity.js';
import { NotificationEntity } from './notifications.entity.js';
import { InAppNotificationEntity } from './in_app_notifications.entity.js';
import { NotificationPreferenceEntity } from './notification_preferences.entity.js';
import { NotificationOutboxEntity } from './notification_outboxes.entity.js';

const ENTITIES = [
  UserEntity,
  AuthIdentityEntity,
  AuthSessionEntity,
  CountryEntity,
  DestinationEntity,
  TripEntity,
  TripDepartureEntity,
  TripReviewEntity,
  TravelerEntity,
  BookingEntity,
  BookingTravelerEntity,
  NotificationEntity,
  InAppNotificationEntity,
  NotificationPreferenceEntity,
  NotificationOutboxEntity,
];

export default ENTITIES;
