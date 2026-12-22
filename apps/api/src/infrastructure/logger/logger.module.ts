import { Module } from '@nestjs/common';
import { LoggerModule } from 'nestjs-pino';
import type { IncomingMessage } from 'http';
import { generateUuidV7 } from '../../common/utils/uuid.util';
import { AppConfigService } from '../../config/config.module';

@Module({
  imports: [
    LoggerModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => ({
        forRoutes: ['*splat'],
        pinoHttp: {
          level: config.get('LOG_LEVEL'),
          genReqId: (req: IncomingMessage): string => {
            const incoming = req.headers['x-request-id'];
            if (typeof incoming === 'string' && /^[a-zA-Z0-9._-]{8,64}$/.test(incoming)) {
              return incoming;
            }
            return `req_${generateUuidV7().replace(/-/g, '')}`;
          },
          redact: {
            paths: [
              'req.headers.authorization',
              'req.headers.cookie',
              'res.headers["set-cookie"]',
              '*.password',
              '*.currentPassword',
              '*.newPassword',
              '*.passwordHash',
              '*.refreshToken',
              '*.accessToken',
              '*.token',
            ],
            censor: '[REDACTED]',
          },
          transport: config.isDevelopment
            ? {
                target: 'pino-pretty',
                options: {
                  colorize: true,
                  singleLine: true,
                  translateTime: 'SYS:standard',
                  ignore: 'pid,hostname',
                },
              }
            : undefined,
        },
      }),
    }),
  ],
  exports: [LoggerModule],
})
export class AppLoggerModule {}
