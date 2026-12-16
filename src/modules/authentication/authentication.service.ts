import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import {
  AuthChallengeDto,
  AuthSuccessResponseDto,
  SignInDto,
  SignUpDto,
  VerifyOtpDto,
} from './authentication.dto.js';
import { UserService } from '../users/users.service.js';
import { AuthIdentityService } from '../auth_identities/auth_identities.service.js';
import { EAuthIdentityProvider } from '../../schemas/auth_identities.schema.js';
import { JwtUtilityService } from '../../utilities/jwt/jwt.service.js';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { ETokenFor } from '../../schemas/jwt.schema.js';
import { AuthSessionService } from '../auth_sessions/auth_sessions.service.js';
import {
  AuthSessionDto,
  UserSessionSignatureDto,
} from '../auth_sessions/auth_sessions.dto.js';
import { EUserRole } from '../../schemas/users.schema.js';
import { TxnHelperService } from '../../helpers/txn.service.js';
import { OtpService } from '../../lib/otp/otp.service.js';
import { Profile } from 'passport-google-oauth20';
import { EMediaType, TAsset } from '../../schemas/misc.schema.js';
import { EntityManager } from 'typeorm';
import {
  ACCESS_TOKEN_VALIDITY,
  REFRESH_TOKEN_VALIDITY,
} from './authentication.constant.js';
import { UserDto } from '../users/users.dto.js';
import { getSessionInfo } from '../../utilities/get-session-info.js';
import { NotificationPreferenceService } from '../notification_preferences/notification_preferences.service.js';
import { QueueService } from '../../lib/queue/queue.service.js';
import { QUEUES } from '../../lib/queue/queue.config.js';
import { EOtpChannel } from '../../schemas/otp.schema.js';

@Injectable()
export class AuthenticationService {
  private readonly logger = new Logger(AuthenticationService.name);

  constructor(
    private readonly userService: UserService,
    private readonly authIdentityService: AuthIdentityService,
    private readonly authSessionService: AuthSessionService,
    private readonly otpService: OtpService,
    private readonly notificationPreferenceService: NotificationPreferenceService,
    private readonly queueService: QueueService,
    private readonly jwt: JwtUtilityService,
    private readonly txn: TxnHelperService,
  ) {}

  // A sign-in from a device this account hasn't used before. Not on the very first
  // session (sign-up), and not when the client sends no x-device-id.
  private async isNewDevice(
    userId: string,
    deviceId: string,
  ): Promise<boolean> {
    if (!deviceId) return false;
    const { hasAny, hasDevice } =
      await this.authSessionService.getDeviceHistory(userId, deviceId);
    return hasAny && !hasDevice;
  }

  // Best effort: a queue hiccup must never block a sign-in.
  private async notifyNewSignIn(
    userId: string,
    session: AuthSessionDto,
  ): Promise<void> {
    try {
      await this.queueService.notify(QUEUES.SECURITY.name, {
        id: randomUUID(),
        body: {
          category: 'security',
          event: {
            name: 'security:new-sign-in',
            payload: {
              userId,
              sessionId: session.id,
              signedInAt: (session.createdAt ?? new Date()).toISOString(),
              device: session.sessionInfo?.device ?? '',
              location: session.sessionInfo?.location ?? '',
            },
          },
        },
      });
    } catch (err) {
      this.logger.error(`Failed to publish new sign-in for ${userId}`, err);
    }
  }

  private async sendSignUpEmail(user: UserDto) {
    if (!user.email) {
      return;
    }
  }

  private createRefreshToken() {
    const refreshToken = randomBytes(32).toString('hex');
    const refreshTokenHash = createHash('sha256')
      .update(refreshToken)
      .digest('hex');

    return {
      refreshToken,
      refreshTokenHash,
    };
  }

  private toProfilePhoto(url: string): TAsset {
    return {
      label: 'Profile Photo',
      description: 'Profile photo of the user',
      thumbnail_url: url,
      url,
      type: EMediaType.IMAGE,
      sort_order: 0,
    };
  }

  private async savePhotoIfMissing(
    user: UserDto,
    photo: string | null,
    txn: EntityManager | null,
  ): Promise<void> {
    if (!photo || user.photo) return;

    await this.userService.update(
      user.id,
      { photo: this.toProfilePhoto(photo) },
      txn,
    );
  }

  private async validateSignUp(record: SignUpDto): Promise<void> {
    const existingUser = await this.userService.findByEmailOrPhone(
      record.email,
      record.phone,
    );

    if (existingUser) {
      throw new ConflictException('Account already exists.');
    }

    const existingAuthIdentity =
      await this.authIdentityService.findByProviderAndProviderUserId(
        record.email
          ? EAuthIdentityProvider.EMAIL
          : EAuthIdentityProvider.PHONE,
        record.email ?? record.phone ?? '',
      );
    if (existingAuthIdentity) {
      throw new ConflictException('Account already exists');
    }
  }

  private async completeSignUp(
    record: SignUpDto,
    userSessionSignature: UserSessionSignatureDto,
  ): Promise<AuthSuccessResponseDto> {
    await this.validateSignUp(record);

    let accessToken: string;

    const { refreshToken, refreshTokenHash } = this.createRefreshToken();

    const { user, session } = await this.txn.run(async (txnManager) => {
      const user = await this.userService.create(
        {
          firstName: record.firstName,
          lastName: record.lastName ?? '',
          email: record.email,
          phone: record.phone,
          photo: record.photo ? this.toProfilePhoto(record.photo) : null,
          role: EUserRole.CUSTOMER,
        },
        txnManager,
      );

      await this.notificationPreferenceService.createDefault(
        user.id,
        txnManager,
      );

      await this.authIdentityService.create(
        {
          provider: record.email
            ? EAuthIdentityProvider.EMAIL
            : EAuthIdentityProvider.PHONE,
          providerUserId: record.email ?? record.phone ?? '',
          userId: user.id,
        },
        txnManager,
      );

      const session = await this.authSessionService.create(
        {
          expiresAt: new Date(Date.now() + REFRESH_TOKEN_VALIDITY),
          refreshTokenHash: refreshTokenHash,
          revokedAt: null,
          userId: user.id,
          lastUsedAt: new Date(),
          deviceId: userSessionSignature.deviceId,
          ipAddress: userSessionSignature.ipAddress,
          userAgent: userSessionSignature.userAgent,
          sessionInfo: await getSessionInfo(
            userSessionSignature.ipAddress,
            userSessionSignature.userAgent,
          ),
        },
        txnManager,
      );

      return { user, session };
    });

    accessToken = await this.jwt.sign(
      {
        type: ETokenFor.USER,
        role: user.role,
        userId: user.id,
        firstName: user.firstName,
        email: user.email,
        phone: user.phone,
        lastName: user.lastName,
        session: {
          id: session.id,
          expiresAt: session.expiresAt,
          revokedAt: session.revokedAt,
          lastUsedAt: session.lastUsedAt,
        },
      },
      ACCESS_TOKEN_VALIDITY,
    );

    // TODO: SEND WELCOME EVENT
    /*
    {
      event: 'sign-up:welcome'
      payload: {
        userId
      }
    }
    */

    return {
      refreshToken: refreshToken,
      accessToken: accessToken,
    };
  }

  private async validateSignIn(record: SignInDto): Promise<{
    userId: string;
    firstName: string;
    lastName: string;
    email: string | null;
    phone: string | null;
    userRole: EUserRole;
  }> {
    const user = await this.userService.findByEmailOrPhoneOrThrow(
      record.email,
      record.phone,
    );

    await this.authIdentityService.findByUserIdAndProviderOrThrow(
      user.id,
      record.email ? EAuthIdentityProvider.EMAIL : EAuthIdentityProvider.PHONE,
    );

    return {
      userId: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      userRole: user.role,
    };
  }

  private async completeSignIn(
    record: SignInDto,
    userSessionSignature: UserSessionSignatureDto,
  ): Promise<AuthSuccessResponseDto> {
    const { userId, firstName, lastName, email, phone, userRole } =
      await this.validateSignIn(record);

    const { refreshToken, refreshTokenHash } = this.createRefreshToken();
    const newDevice = await this.isNewDevice(
      userId,
      userSessionSignature.deviceId,
    );

    const session = await this.authSessionService.create(
      {
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_VALIDITY),
        refreshTokenHash: refreshTokenHash,
        revokedAt: null,
        userId,
        lastUsedAt: new Date(),
        deviceId: userSessionSignature.deviceId,
        ipAddress: userSessionSignature.ipAddress,
        userAgent: userSessionSignature.userAgent,
        sessionInfo: await getSessionInfo(
          userSessionSignature.ipAddress,
          userSessionSignature.userAgent,
        ),
      },
      null,
    );

    if (newDevice) await this.notifyNewSignIn(userId, session);

    const accessToken = await this.jwt.sign(
      {
        type: ETokenFor.USER,
        role: userRole,
        userId,
        firstName,
        lastName,
        email,
        phone,
        session: {
          id: session.id,
          expiresAt: session.expiresAt,
          revokedAt: session.revokedAt,
          lastUsedAt: session.lastUsedAt,
        },
      },
      ACCESS_TOKEN_VALIDITY,
    );

    return {
      refreshToken: refreshToken,
      accessToken: accessToken,
    };
  }

  async signUp(
    record: SignUpDto,
    userSessionSignature: UserSessionSignatureDto,
  ): Promise<AuthChallengeDto> {
    await this.validateSignUp(record);

    const { ipAddress, userAgent } = userSessionSignature;
    const { location, device } = await getSessionInfo(ipAddress, userAgent);

    const challengeId = randomUUID();

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 1000 * 60 * 5);

    const challenge = await this.otpService.createChallenge({
      challengeId,
      expiresAt: expiresAt.toISOString(),
      destination: (record.email || record.phone)!,
      context: {
        email: record.email,
        phone: record.phone,
        type: 'sign-up',
        firstName: record.firstName,
        lastName: record.lastName ?? '',
      },
      channel: record.email ? EOtpChannel.EMAIL : EOtpChannel.WHATSAPP,
    });

    await this.queueService.notify(QUEUES.SECURITY.name, {
      id: randomUUID(),
      body: {
        category: 'security',
        event: {
          name: 'verify:auth',
          payload: {
            type: 'sign-up',
            challengeId: challengeId,
            expiresAt: expiresAt.toISOString(),
            otp: challenge.otp,
            firstName: record.firstName,
            lastName: record.lastName ?? '',
            channelConfig: record.email
              ? {
                  channel: 'email',
                  email: record.email,
                }
              : {
                  channel: 'whatsapp',
                  phone: record.phone!,
                },
            requestedAt: now.toISOString(),
            location,
            device,
          },
        },
      },
    });

    return {
      challengeId,
      expiresAt,
      expiresIn: challenge.expiresIn,
      resendAfter: challenge.resendAfter,
    };
  }

  async signIn(
    record: SignInDto,
    userSessionSignature: UserSessionSignatureDto,
  ): Promise<AuthChallengeDto> {
    await this.validateSignIn(record);

    const { ipAddress, userAgent } = userSessionSignature;
    const { location, device } = await getSessionInfo(ipAddress, userAgent);

    const challengeId = randomUUID();

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 1000 * 5 * 60);

    const user = await this.userService.findByEmailOrPhone(
      record.email,
      record.phone,
    );
    if (!user) {
      throw new BadRequestException('Invalid email or phone');
    }

    const challenge = await this.otpService.createChallenge({
      challengeId,
      expiresAt: expiresAt.toISOString(),
      destination: (record.email || record.phone)!,
      context: {
        email: record.email,
        phone: record.phone,
        type: 'sign-in',
        firstName: user.firstName,
        lastName: user.lastName,
      },
      channel: record.email ? EOtpChannel.EMAIL : EOtpChannel.WHATSAPP,
    });

    await this.queueService.notify(QUEUES.SECURITY.name, {
      id: randomUUID(),
      body: {
        category: 'security',
        event: {
          name: 'verify:auth',
          payload: {
            type: 'sign-in',
            challengeId: challengeId,
            expiresAt: expiresAt.toISOString(),
            otp: challenge.otp,
            firstName: user.firstName,
            lastName: user.lastName,
            channelConfig: record.email
              ? {
                  channel: 'email',
                  email: record.email,
                }
              : {
                  channel: 'whatsapp',
                  phone: record.phone!,
                },
            requestedAt: now.toISOString(),
            location,
            device,
          },
        },
      },
    });

    return {
      challengeId,
      expiresAt,
      expiresIn: challenge.expiresIn,
      resendAfter: challenge.resendAfter,
    };
  }

  async verifyOtpAndCompleteAuth(
    record: VerifyOtpDto,
    userSessionSignature: UserSessionSignatureDto,
  ): Promise<AuthSuccessResponseDto> {
    const context = await this.otpService.validateOtp(
      record.challengeId,
      record.otp,
    );

    if (context.type == 'sign-up')
      return await this.completeSignUp(context, userSessionSignature);

    if (context.type == 'sign-in')
      return await this.completeSignIn(context, userSessionSignature);

    throw new BadRequestException('Invalid verify Request');
  }

  async refresh(refreshToken: string): Promise<AuthSuccessResponseDto> {
    const refreshTokenHash = createHash('sha256')
      .update(refreshToken)
      .digest('hex');
    const authSession =
      await this.authSessionService.findByRefreshTokenHashOrThrow(
        refreshTokenHash,
      );

    if (authSession.revokedAt || authSession.expiresAt <= new Date()) {
      throw new UnauthorizedException('Session has expired.');
    }

    const user = await this.userService.findByIdOrThrow(authSession.userId);

    const {
      refreshToken: newRefreshToken,
      refreshTokenHash: newRefreshTokenHash,
    } = this.createRefreshToken();

    const updatedAuthSession = await this.authSessionService.rotateRefreshToken(
      authSession.id,
      authSession.refreshTokenHash,
      newRefreshTokenHash,
    );

    const accessToken = await this.jwt.sign(
      {
        type: ETokenFor.USER,
        role: user.role,
        userId: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        session: {
          id: updatedAuthSession.id,
          expiresAt: updatedAuthSession.expiresAt,
          revokedAt: updatedAuthSession.revokedAt,
          lastUsedAt: updatedAuthSession.lastUsedAt,
        },
      },
      ACCESS_TOKEN_VALIDITY,
    );

    return {
      accessToken,
      refreshToken: newRefreshToken,
    };
  }

  async signOut(refreshToken: string): Promise<void> {
    const refreshTokenHash = createHash('sha256')
      .update(refreshToken)
      .digest('hex');

    const authSession =
      await this.authSessionService.findByRefreshTokenHash(refreshTokenHash);

    if (authSession && !authSession.revokedAt) {
      await this.authSessionService.revokeSession(authSession.id);
    }
  }

  async linkGoogleProvider(
    user: UserDto,
    providerUserId: string,
    photo: string | null,
    refreshToken: string,
    refreshTokenHash: string,
    userSessionSignature: UserSessionSignatureDto,
  ) {
    let accessToken: string;

    const newDevice = await this.isNewDevice(
      user.id,
      userSessionSignature.deviceId,
    );

    const { session } = await this.txn.run(async (txnManager) => {
      await this.authIdentityService.create(
        {
          provider: EAuthIdentityProvider.GOOGLE,
          providerUserId,
          userId: user.id,
        },
        txnManager,
      );

      await this.savePhotoIfMissing(user, photo, txnManager);

      const session = await this.authSessionService.create(
        {
          expiresAt: new Date(Date.now() + REFRESH_TOKEN_VALIDITY),
          refreshTokenHash: refreshTokenHash,
          revokedAt: null,
          userId: user.id,
          lastUsedAt: new Date(),
          deviceId: userSessionSignature.deviceId,
          ipAddress: userSessionSignature.ipAddress,
          userAgent: userSessionSignature.userAgent,
          sessionInfo: await getSessionInfo(
            userSessionSignature.ipAddress,
            userSessionSignature.userAgent,
          ),
        },
        txnManager,
      );

      return { session };
    });

    if (newDevice) await this.notifyNewSignIn(user.id, session);

    accessToken = await this.jwt.sign(
      {
        type: ETokenFor.USER,
        role: user.role,
        userId: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        session: {
          id: session.id,
          expiresAt: session.expiresAt,
          revokedAt: session.revokedAt,
          lastUsedAt: session.lastUsedAt,
        },
      },
      ACCESS_TOKEN_VALIDITY,
    );

    return {
      refreshToken: refreshToken,
      accessToken: accessToken,
    };
  }

  async validateGoogleUser(
    profile: Profile,
    userSessionSignature: UserSessionSignatureDto,
  ): Promise<AuthSuccessResponseDto> {
    const providerUserId = profile.id;
    const email = profile.emails?.[0]?.value?.toLowerCase() || null;
    const isEmailVerified = profile.emails?.[0]?.verified || false;
    // Google usually splits the name; fall back to the display name
    const [displayFirst = 'User', ...displayRest] = (profile.displayName || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const firstName = profile.name?.givenName?.trim() || displayFirst;
    const lastName = profile.name?.familyName?.trim() ?? displayRest.join(' ');
    const photo = profile.photos?.[0]?.value || null;

    if (!email || !isEmailVerified) {
      throw new UnauthorizedException(
        'Google account must provide a verified email',
      );
    }

    const authIdentity =
      await this.authIdentityService.findByProviderAndProviderUserId(
        EAuthIdentityProvider.GOOGLE,
        providerUserId,
      );

    const { refreshToken, refreshTokenHash } = this.createRefreshToken();

    if (authIdentity) {
      const user = await this.userService.findByIdOrThrow(authIdentity.userId);

      // Accounts linked before photos were saved on linking get theirs now.
      await this.savePhotoIfMissing(user, photo, null);

      const newDevice = await this.isNewDevice(
        user.id,
        userSessionSignature.deviceId,
      );

      const session = await this.authSessionService.create(
        {
          expiresAt: new Date(Date.now() + REFRESH_TOKEN_VALIDITY),
          refreshTokenHash: refreshTokenHash,
          revokedAt: null,
          userId: user.id,
          lastUsedAt: new Date(),
          deviceId: userSessionSignature.deviceId,
          ipAddress: userSessionSignature.ipAddress,
          userAgent: userSessionSignature.userAgent,
          sessionInfo: await getSessionInfo(
            userSessionSignature.ipAddress,
            userSessionSignature.userAgent,
          ),
        },
        null,
      );

      if (newDevice) await this.notifyNewSignIn(user.id, session);

      const accessToken = await this.jwt.sign(
        {
          type: ETokenFor.USER,
          role: user.role,
          userId: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phone: user.phone,
          session: {
            id: session.id,
            expiresAt: session.expiresAt,
            revokedAt: session.revokedAt,
            lastUsedAt: session.lastUsedAt,
          },
        },
        ACCESS_TOKEN_VALIDITY,
      );

      return {
        refreshToken: refreshToken,
        accessToken: accessToken,
      };
    }

    const existingEmailUser = await this.userService.findByEmailOrPhone(
      email,
      null,
    );
    if (existingEmailUser) {
      return await this.linkGoogleProvider(
        existingEmailUser,
        providerUserId,
        photo,
        refreshToken,
        refreshTokenHash,
        userSessionSignature,
      );
    }

    let accessToken: string;

    const { user, session } = await this.txn.run(async (txnManager) => {
      const user = await this.userService.create(
        {
          firstName: firstName.slice(0, 50),
          lastName: lastName.slice(0, 50),
          email: email,
          phone: null,
          photo: photo ? this.toProfilePhoto(photo) : null,
          role: EUserRole.CUSTOMER,
        },
        txnManager,
      );

      await this.notificationPreferenceService.createDefault(
        user.id,
        txnManager,
      );

      await this.authIdentityService.create(
        {
          provider: EAuthIdentityProvider.GOOGLE,
          providerUserId,
          userId: user.id,
        },
        txnManager,
      );

      await this.authIdentityService.create(
        {
          provider: EAuthIdentityProvider.EMAIL,
          providerUserId: email,
          userId: user.id,
        },
        txnManager,
      );

      const session = await this.authSessionService.create(
        {
          expiresAt: new Date(Date.now() + REFRESH_TOKEN_VALIDITY),
          refreshTokenHash: refreshTokenHash,
          revokedAt: null,
          userId: user.id,
          lastUsedAt: new Date(),
          deviceId: userSessionSignature.deviceId,
          ipAddress: userSessionSignature.ipAddress,
          userAgent: userSessionSignature.userAgent,
          sessionInfo: await getSessionInfo(
            userSessionSignature.ipAddress,
            userSessionSignature.userAgent,
          ),
        },
        txnManager,
      );

      return { user, session };
    });

    accessToken = await this.jwt.sign(
      {
        type: ETokenFor.USER,
        role: user.role,
        userId: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        session: {
          id: session.id,
          expiresAt: session.expiresAt,
          revokedAt: session.revokedAt,
          lastUsedAt: session.lastUsedAt,
        },
      },
      ACCESS_TOKEN_VALIDITY,
    );

    return {
      refreshToken: refreshToken,
      accessToken: accessToken,
    };
  }
}
