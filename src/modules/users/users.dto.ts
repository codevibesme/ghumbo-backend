import { OmitType, PartialType, PickType } from '@nestjs/swagger';
import { UserEntity } from '../../entities/users.entity.js';

export class UserDto extends UserEntity {}

export class UserDetailsDto extends PickType(UserDto, [
  'id',
  'firstName',
  'lastName',
  'email',
  'phone',
  'photo',
  'createdAt',
]) {}

export class CreateUserDto extends OmitType(UserDto, [
  'id',
  'createdAt',
  'updatedAt',
  'identities',
  'sessions',
  'bookings',
  'reviews',
  'travelers',
  'notificationPreference',
  'notifications',
]) {}

export class UpdateUserDto extends PartialType(
  OmitType(CreateUserDto, ['email', 'role']),
) {}
