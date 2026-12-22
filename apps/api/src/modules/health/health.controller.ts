import { Controller, Get, HttpStatus } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ERROR_CODES } from '@media-booking/shared';
import { Public } from '../../common/decorators/public.decorator';
import { AppException } from '../../common/errors/app.exception';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { RedisService } from '../../infrastructure/redis/redis.service';

@ApiTags('Health')
@Public()
@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  @Get('live')
  @ApiOperation({ summary: 'Liveness probe — kiểm tra tiến trình API đang hoạt động' })
  @ApiResponse({ status: 200, description: 'API process is alive' })
  live() {
    return {
      status: 'ok',
      uptimeSeconds: Math.floor(process.uptime()),
    };
  }

  @Get('ready')
  @ApiOperation({ summary: 'Readiness probe — kiểm tra kết nối PostgreSQL và Redis' })
  @ApiResponse({ status: 200, description: 'All backing dependencies are healthy' })
  @ApiResponse({ status: 503, description: 'One or more dependencies are unavailable' })
  async ready() {
    const [databaseOk, redisOk] = await Promise.all([
      this.prisma.checkHealth(),
      this.redis.checkHealth(),
    ]);

    const checks = {
      database: databaseOk ? 'up' : 'down',
      redis: redisOk ? 'up' : 'down',
    };

    if (!databaseOk || !redisOk) {
      throw new AppException(
        HttpStatus.SERVICE_UNAVAILABLE,
        ERROR_CODES.SERVICE_UNAVAILABLE,
        'Hệ thống chưa sẵn sàng phục vụ do mất kết nối dịch vụ nền',
        Object.entries(checks)
          .filter(([, state]) => state === 'down')
          .map(([service]) => ({ field: service, message: `${service} is unavailable` })),
      );
    }

    return {
      status: 'ready',
      checks,
    };
  }
}
