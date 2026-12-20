import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import type { Env } from '../config/env.js';
import { databaseConnection } from './connection.js';

// forRootAsync waits for the checked settings; forRoot would read DATABASE_URL before they are loaded.
@Module({
  imports: [
    DrizzleModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        drizzle,
        connection: {
          ...databaseConnection({
            DATABASE_URL: config.get('DATABASE_URL', { infer: true }),
            DATABASE_PASSWORD: config.get('DATABASE_PASSWORD', {
              infer: true,
            }),
            DATABASE_SSL: config.get('DATABASE_SSL', { infer: true }),
            DATABASE_SSL_CA_FILE: config.get('DATABASE_SSL_CA_FILE', {
              infer: true,
            }),
          }),
          max: config.get('DATABASE_POOL_MAX', { infer: true }),
          connectionTimeoutMillis: config.get('DATABASE_CONNECT_TIMEOUT_MS', {
            infer: true,
          }),
          statement_timeout: config.get('DATABASE_STATEMENT_TIMEOUT_MS', {
            infer: true,
          }),
          // A stuck open transaction would hold its locks for ever, so the database ends it.
          idle_in_transaction_session_timeout: 10_000,
        },
      }),
    }),
  ],
})
export class DatabaseModule {}
