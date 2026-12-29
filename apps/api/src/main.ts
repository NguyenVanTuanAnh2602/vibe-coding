import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { AppConfigService } from './config/config.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });

  const logger = app.get(Logger);
  app.useLogger(logger);

  const config = app.get(AppConfigService);
  const apiPrefix = config.get('API_PREFIX');
  const apiPort = config.get('API_PORT');
  const corsOrigins = config.get('CORS_ORIGINS');

  // Behind a reverse proxy, take req.ip (rate limits, audit log) from X-Forwarded-For
  app.set('trust proxy', config.get('TRUST_PROXY_HOPS'));

  // Security headers & cookie parsing
  app.use(
    helmet({
      contentSecurityPolicy: config.isProduction ? undefined : false,
      crossOriginEmbedderPolicy: false,
    }),
  );
  app.use(cookieParser());

  // Strict CORS whitelist
  app.enableCors({
    origin: corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Request-Id',
      'Idempotency-Key',
      'X-Requested-With',
    ],
    exposedHeaders: ['X-Request-Id'],
  });

  app.setGlobalPrefix(apiPrefix);

  if (config.get('SWAGGER_ENABLED')) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle('Media Booking Platform API')
      .setDescription(
        'RESTful API v1 cho nền tảng Đặt lịch Dịch vụ Truyền thông (Đám hỷ, Đám hiếu, Lễ hội, Sự kiện).',
      )
      .setVersion('1.0.0')
      .addBearerAuth(
        {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Access token dành cho tài khoản Admin / CSKH',
        },
        'access-token',
      )
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup(`${apiPrefix}/docs`, app, document, {
      swaggerOptions: {
        persistAuthorization: true,
      },
    });
  }

  // Enable NestJS lifecycle hooks for clean SIGTERM/SIGINT graceful shutdown
  app.enableShutdownHooks();

  await app.listen(apiPort, '0.0.0.0');
  logger.log(
    `API listening on http://localhost:${apiPort}/${apiPrefix} (env=${config.get('NODE_ENV')})`,
  );
  if (config.get('SWAGGER_ENABLED')) {
    logger.log(`Swagger docs available at http://localhost:${apiPort}/${apiPrefix}/docs`);
  }
}

void bootstrap();
