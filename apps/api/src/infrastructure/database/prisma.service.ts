import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';

export type PrismaTransactionClient = Prisma.TransactionClient;

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log:
        process.env.NODE_ENV === 'development'
          ? ['warn', 'error']
          : ['error'],
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
    this.logger.log('Connected to PostgreSQL via Prisma');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
    this.logger.log('Disconnected from PostgreSQL');
  }

  async checkHealth(): Promise<boolean> {
    try {
      await this.$queryRaw`SELECT 1`;
      return true;
    } catch (error) {
      this.logger.error({ err: error }, 'PostgreSQL health check failed');
      return false;
    }
  }

  /**
   * Acquires PostgreSQL transaction-scoped advisory locks for a set of YYYY-MM-DD date keys
   * in deterministic ascending order to prevent deadlocks during concurrent booking writes.
   */
  async acquireBookingDateLocks(
    tx: PrismaTransactionClient,
    dateKeys: readonly string[],
  ): Promise<void> {
    const uniqueSorted = [...new Set(dateKeys)].sort();
    for (const dateKey of uniqueSorted) {
      const lockNamespace = 'media_booking_date';
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${lockNamespace}), hashtext(${dateKey}))`;
    }
  }
}
