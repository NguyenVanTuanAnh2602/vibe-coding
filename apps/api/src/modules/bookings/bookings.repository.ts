import { Injectable } from '@nestjs/common';
import type {
  Booking,
  BookingStatus,
  BookingStatusHistory,
  Crew,
  EventType,
  PaymentStatus,
  Prisma,
  Service,
  User,
} from '@prisma/client';
import {
  PrismaService,
  type PrismaTransactionClient,
} from '../../infrastructure/database/prisma.service';

type BookingWithRelations = Booking & {
  service: Pick<Service, 'id' | 'slug' | 'name' | 'basePriceVnd'>;
  assignedCrew?: Pick<Crew, 'id' | 'code' | 'name'> | null;
  verifier?: Pick<User, 'id' | 'fullName' | 'email'> | null;
  statusHistory?: Array<
    BookingStatusHistory & {
      actor?: Pick<User, 'id' | 'fullName'> | null;
    }
  >;
};

export interface PublicBookingView {
  id: string;
  bookingCode: string;
  status: string;
  paymentStatus: string;
  eventType: string;
  service: {
    id: string;
    slug: string;
    name: string;
  };
  serviceStartAt: Date;
  serviceEndAt: Date;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
  blockedStartAt: Date;
  blockedEndAt: Date;
  contactName: string;
  contactPhone: string;
  contactEmail: string | null;
  eventLocationAddress: string;
  customerNote: string;
  quotedPriceVnd: number;
  depositAmountVnd: number;
  cancelledReason: string | null;
  verifiedAt: Date | null;
  cancelledAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  statusHistory?: Array<{
    fromStatus: string | null;
    toStatus: string;
    reason: string | null;
    createdAt: Date;
  }>;
}

export interface AdminBookingView extends PublicBookingView {
  adminInternalNote: string | null;
  assignedCrew: {
    id: string;
    code: string;
    name: string;
  } | null;
  verifier: {
    id: string;
    fullName: string;
    email: string;
  } | null;
}

export function mapBookingToPublicView(record: BookingWithRelations): PublicBookingView {
  return {
    id: record.id,
    bookingCode: record.bookingCode,
    status: record.status,
    paymentStatus: record.paymentStatus,
    eventType: record.eventType,
    service: {
      id: record.service.id,
      slug: record.service.slug,
      name: record.service.name,
    },
    serviceStartAt: record.serviceStartAt,
    serviceEndAt: record.serviceEndAt,
    bufferBeforeMinutes: record.bufferBeforeMinutes,
    bufferAfterMinutes: record.bufferAfterMinutes,
    blockedStartAt: record.blockedStartAt,
    blockedEndAt: record.blockedEndAt,
    contactName: record.contactName,
    contactPhone: record.contactPhone,
    contactEmail: record.contactEmail,
    eventLocationAddress: record.eventLocationAddress,
    customerNote: record.customerNote,
    quotedPriceVnd: Number(record.quotedPriceVnd),
    depositAmountVnd: Number(record.depositAmountVnd),
    cancelledReason: record.cancelledReason,
    verifiedAt: record.verifiedAt,
    cancelledAt: record.cancelledAt,
    completedAt: record.completedAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    ...(record.statusHistory
      ? {
          statusHistory: record.statusHistory.map((h) => ({
            fromStatus: h.fromStatus,
            toStatus: h.toStatus,
            reason: h.reason,
            createdAt: h.createdAt,
          })),
        }
      : {}),
  };
}

export function mapBookingToAdminView(record: BookingWithRelations): AdminBookingView {
  return {
    ...mapBookingToPublicView(record),
    adminInternalNote: record.adminInternalNote,
    assignedCrew: record.assignedCrew ?? null,
    verifier: record.verifier ?? null,
  };
}

const BOOKING_INCLUDE = {
  service: {
    select: { id: true, slug: true, name: true, basePriceVnd: true },
  },
  assignedCrew: {
    select: { id: true, code: true, name: true },
  },
  verifier: {
    select: { id: true, fullName: true, email: true },
  },
  statusHistory: {
    orderBy: { createdAt: 'asc' as const },
    include: {
      actor: {
        select: { id: true, fullName: true },
      },
    },
  },
} satisfies Prisma.BookingInclude;

@Injectable()
export class BookingsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createBookingWithHistory(
    tx: PrismaTransactionClient,
    bookingData: Prisma.BookingUncheckedCreateInput,
    historyId: string,
  ): Promise<BookingWithRelations> {
    return tx.booking.create({
      data: {
        ...bookingData,
        statusHistory: {
          create: {
            id: historyId,
            fromStatus: null,
            toStatus: bookingData.status ?? 'PENDING',
            changedBy: null,
            reason: 'Khách hàng gửi yêu cầu đặt lịch trực tuyến',
          },
        },
      },
      include: BOOKING_INCLUDE,
    });
  }

  async findByCodeAndPhone(
    bookingCode: string,
    contactPhone: string,
  ): Promise<BookingWithRelations | null> {
    return this.prisma.booking.findFirst({
      where: {
        bookingCode,
        contactPhone,
        deletedAt: null,
      },
      include: BOOKING_INCLUDE,
    });
  }

  async findById(
    id: string,
    tx?: PrismaTransactionClient,
  ): Promise<BookingWithRelations | null> {
    const db = tx ?? this.prisma;
    return db.booking.findFirst({
      where: { id, deletedAt: null },
      include: BOOKING_INCLUDE,
    });
  }

  /** Reads the booking and holds its row, so concurrent edits of it run one after the other. */
  async findByIdForUpdate(
    id: string,
    tx: PrismaTransactionClient,
  ): Promise<BookingWithRelations | null> {
    await tx.$queryRaw`SELECT id FROM bookings WHERE id = ${id}::uuid FOR UPDATE`;
    return this.findById(id, tx);
  }

  async listPaginated(params: {
    page: number;
    limit: number;
    status?: BookingStatus;
    eventType?: EventType;
    assignedCrewId?: string;
    fromDate?: Date;
    toDate?: Date;
    search?: string;
  }): Promise<{ items: AdminBookingView[]; total: number }> {
    const where: Prisma.BookingWhereInput = {
      deletedAt: null,
      ...(params.status ? { status: params.status } : {}),
      ...(params.eventType ? { eventType: params.eventType } : {}),
      ...(params.assignedCrewId ? { assignedCrewId: params.assignedCrewId } : {}),
      ...(params.fromDate ? { serviceEndAt: { gte: params.fromDate } } : {}),
      ...(params.toDate ? { serviceStartAt: { lte: params.toDate } } : {}),
      ...(params.search
        ? {
            OR: [
              { bookingCode: { contains: params.search, mode: 'insensitive' } },
              { contactName: { contains: params.search, mode: 'insensitive' } },
              { contactPhone: { contains: params.search, mode: 'insensitive' } },
              { eventLocationAddress: { contains: params.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [rows, total] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
        where,
        include: BOOKING_INCLUDE,
        orderBy: [{ createdAt: 'desc' }],
        skip: (params.page - 1) * params.limit,
        take: params.limit,
      }),
      this.prisma.booking.count({ where }),
    ]);

    return {
      items: rows.map(mapBookingToAdminView),
      total,
    };
  }

  /** Returns false when the booking is no longer in the expected state (someone else changed it). */
  async updatePaymentStatus(
    id: string,
    from: PaymentStatus,
    to: PaymentStatus,
    expectedUpdatedAt?: Date,
  ): Promise<boolean> {
    const { count } = await this.prisma.booking.updateMany({
      where: { id, deletedAt: null, paymentStatus: from, updatedAt: expectedUpdatedAt },
      data: { paymentStatus: to },
    });
    return count === 1;
  }

  async updateWithHistory(
    tx: PrismaTransactionClient,
    id: string,
    data: Prisma.BookingUncheckedUpdateInput,
    history?: {
      id: string;
      fromStatus: BookingStatus;
      toStatus: BookingStatus;
      changedBy: string;
      reason?: string;
    },
  ): Promise<BookingWithRelations> {
    return tx.booking.update({
      where: { id },
      data: {
        ...data,
        ...(history
          ? {
              statusHistory: {
                create: {
                  id: history.id,
                  fromStatus: history.fromStatus,
                  toStatus: history.toStatus,
                  changedBy: history.changedBy,
                  reason: history.reason ?? null,
                },
              },
            }
          : {}),
      },
      include: BOOKING_INCLUDE,
    });
  }
}
