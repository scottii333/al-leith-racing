import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { AuthModule } from './auth/auth.module.js';
import { RateLimitModule } from './common/rate-limit.js';
import { UnexpectedErrorFilter } from './common/unexpected-error.filter.js';
import { UnknownAddressFilter } from './common/unknown-address.filter.js';
import { envSchema } from './config/env.js';
import { ContentHorsesModule } from './content/horses/content-horses.module.js';
import { DatabaseModule } from './database/database.module.js';
import { AuditModule } from './audit/audit.module.js';
import { PublicContentModule } from './content/public/public-content.module.js';
import { StableFactsModule } from './content/stable-facts/stable-facts.module.js';
import { ContentWinsModule } from './content/wins/content-wins.module.js';
import { ContentTrainersModule } from './content/trainers/trainers-admin.module.js';
import { DevicesModule } from './devices/devices.module.js';
import { ProfilesModule } from './profiles/profiles.module.js';
import { HealthModule } from './health/health.module.js';
import { HorsesModule } from './horses/horses.module.js';
import { HorseWinsModule } from './horse-wins/horse-wins.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { PushModule } from './push/push.module.js';
import { RaceDaysModule } from './race-days/race-days.module.js';
import { RaceEntriesModule } from './race-entries/race-entries.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { TranslationModule } from './translation/translation.module.js';
import { UpdatesModule } from './updates/updates.module.js';

// Sign-in must come before permissions: the permission check reads the member that sign-in found.
// Together they close every address by default; health checks open themselves with @Public().
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validationSchema: envSchema }),
    DatabaseModule,
    AuthenticationModule.forRoot({}),
    RateLimitModule,
    AuthorizationModule.forRoot(),
    AuthModule,
    HealthModule,
    HorsesModule,
    HorseWinsModule,
    RaceEntriesModule,
    UpdatesModule,
    ContentWinsModule,
    RaceDaysModule,
    NotificationsModule,
    PushModule,
    ReportsModule,
    DevicesModule,
    PublicContentModule,
    StableFactsModule,
    ContentHorsesModule,
    ProfilesModule,
    AuditModule,
    ContentTrainersModule,
    TranslationModule,
  ],
  // Every @Body, @Query and @Param schema is checked here, in the app and in the tests alike.
  // Every unexpected error is logged here too, so a failed save never writes its values to the log.
  providers: [
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
    { provide: APP_FILTER, useClass: UnexpectedErrorFilter },
    { provide: APP_FILTER, useClass: UnknownAddressFilter },
  ],
})
export class AppModule {}
