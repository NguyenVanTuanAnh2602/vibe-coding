import { Injectable } from '@nestjs/common';
import { BookingStatus, type Prisma } from '@prisma/client';
import {
  PrismaService,
  type PrismaTransactionClient,
} from '../../infrastructure/database/prisma.service';

const ACTIVE_PRISMA_BOOKING_STATUSES: BookingStatus[] = [
  BookingStatus.PENDING,
  BookingStatus.CONFIRMED,
  BookingStatus.IN_PROGRESS,
];

@Injectable()
export class AvailabilityRepository {
  constructor(private readonly prisma: PrismaService) {}

  async getAllOperatingHours(tx?: PrismaTransactionClient) {
    const db = tx ?? this.prisma;
    return db.operatingHour.findMany({
      orderBy: { dayOfWeek: 'asc' },
    });
  }

  async getOperatingHourByDay(dayOfWeek: number, tx?: PrismaTransactionClient) {
    const db = tx ?? this.prisma;
    return db.operatingHour.findUnique({
      where: { dayOfWeek },
    });
  }

  async replaceOperatingHours(
    hours: Array<{
      id: string;
      dayOfWeek: number;
      openTime: string;
      closeTime: string;
      isOpen: boolean;
    }>,
  ) {
    return this.prisma.$transaction(
      hours.map((item) =>
        this.prisma.operatingHour.upsert({
          where: { dayOfWeek: item.dayOfWeek },
          update: {
            openTime: item.openTime,
            closeTime: item.closeTime,
            isOpen: item.isOpen,
          },
          create: item,
        }),
      ),
    );
  }

  async findOverlappingCalendarBlocks(
    rangeStart: Date,
    rangeEnd: Date,
    tx?: PrismaTransactionClient,
  ) {
    const db = tx ?? this.prisma;
    return db.calendarBlock.findMany({
      where: {
        startAt: { lt: rangeEnd },
        endAt: { gt: rangeStart },
      },
      include: {
        crew: {
          select: { id: true, code: true, name: true, isActive: true },
        },
      },
      orderBy: { startAt: 'asc' },
    });
  }

  async findOverlappingActiveBookingWindows(
    rangeStart: Date,
    rangeEnd: Date,
    options?: { excludeBookingId?: string; assignedCrewId?: string; tx?: PrismaTransactionClient },
  ) {
    const db = options?.tx ?? this.prisma;
    return db.booking.findMany({
      where: {
        deletedAt: null,
        status: { in: ACTIVE_PRISMA_BOOKING_STATUSES },
        blockedStartAt: { lt: rangeEnd },
        blockedEndAt: { gt: rangeStart },
        ...(options?.excludeBookingId ? { id: { not: options.excludeBookingId } } : {}),
        ...(options?.assignedCrewId ? { assignedCrewId: options.assignedCrewId } : {}),
      },
      select: {
        id: true,
        assignedCrewId: true,
        blockedStartAt: true,
        blockedEndAt: true,
      },
    });
  }

  async listCalendarBlocks(params: { from?: Date; to?: Date; crewId?: string }) {
    const where: Prisma.CalendarBlockWhereInput = {
      ...(params.crewId ? { crewId: params.crewId } : {}),
      ...(params.from ? { endAt: { gt: params.from } } : {}),
      ...(params.to ? { startAt: { lt: params.to } } : {}),
    };

    return this.prisma.calendarBlock.findMany({
      where,
      include: {
        crew: {
          select: { id: true, code: true, name: true },
        },
      },
      orderBy: { startAt: 'asc' },
    });
  }

  async findCalendarBlockById(id: string) {
    return this.prisma.calendarBlock.findUnique({ where: { id } });
  }

  async createCalendarBlock(data: Prisma.CalendarBlockUncheckedCreateInput) {
    return this.prisma.calendarBlock.create({
      data,
      include: {
        crew: {
          select: { id: true, code: true, name: true },
        },
      },
    });
  }

  async deleteCalendarBlock(id: string): Promise<void> {
    await this.prisma.calendarBlock.delete({ where: { id } });
  }
}
