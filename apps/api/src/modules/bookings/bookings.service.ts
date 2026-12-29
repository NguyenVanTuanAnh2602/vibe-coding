import { HttpStatus, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  ERROR_CODES,
  type AdminListBookingsQuery,
  type AdminUpdateBookingInput,
  type AdminUpdateBookingPaymentInput,
  type AdminUpdateBookingStatusInput,
  type BookingStatus,
  type CreateGuestBookingInput,
  type EventType,
  type LookupBookingInput,
} from '@media-booking/shared';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { AppException } from '../../common/errors/app.exception';
import type { PaginatedResult } from '../../common/interceptors/response-envelope.interceptor';
import { sha256Hex } from '../../common/utils/hash.util';
import { buildVnDateTime, getAffectedVnDates } from '../../common/utils/time.util';
import { generateBookingCode, generateUuidV7 } from '../../common/utils/uuid.util';
import { AppConfigService } from '../../config/config.module';
import {
  PrismaService,
  type PrismaTransactionClient,
} from '../../infrastructure/database/prisma.service';
import { CACHE_KEYS } from '../../infrastructure/redis/cache-keys';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { AuditService } from '../audit/audit.service';
import { AvailabilityService } from '../availability/availability.service';
import { computeBlockedWindow } from '../availability/sweep-line.engine';
import { CrewsService } from '../crews/crews.service';
import { ServicesService } from '../services/services.service';
import type { RequestMeta } from '../users/users.service';
import { assertValidPaymentTransition } from './booking-payment';
import { assertValidBookingTransition } from './booking-state-machine';
import {
  type AdminBookingView,
  BookingsRepository,
  mapBookingToAdminView,
  mapBookingToPublicView,
  type PublicBookingView,
} from './bookings.repository';
import {
  BOOKING_EVENTS,
  type BookingCreatedEvent,
  type BookingStatusChangedEvent,
} from './events/booking.events';

@Injectable()
export class BookingsService {
  constructor(
    private readonly bookingsRepository: BookingsRepository,
    private readonly servicesService: ServicesService,
    private readonly crewsService: CrewsService,
    private readonly availabilityService: AvailabilityService,
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly config: AppConfigService,
    private readonly eventEmitter: EventEmitter2,
    private readonly auditService: AuditService,
  ) {}

  async createGuestBooking(
    input: CreateGuestBookingInput,
    meta: RequestMeta,
  ): Promise<PublicBookingView> {
    await this.enforceGuestBookingRateLimits(meta.ipAddress ?? 'unknown', input.contactPhone);

    const service = await this.servicesService.findActiveServiceById(input.serviceId);
    if (!service) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ERROR_CODES.SERVICE_NOT_FOUND,
        'Gói dịch vụ không tồn tại hoặc đã ngừng cung cấp',
      );
    }

    const serviceStartAt = new Date(input.serviceStartAt);
    const serviceEndAt = new Date(input.serviceEndAt);
    const { blockedStartAt, blockedEndAt } = computeBlockedWindow(
      serviceStartAt,
      serviceEndAt,
      service.bufferBeforeMinutes,
      service.bufferAfterMinutes,
    );

    const affectedDates = getAffectedVnDates(blockedStartAt, blockedEndAt);

    const created = await this.prisma.$transaction(async (tx) => {
      // Prevent race conditions across concurrent booking attempts on overlapping dates
      await this.prisma.acquireBookingDateLocks(tx, affectedDates);

      const availability = await this.availabilityService.checkWindowAvailability({
        serviceStartAt,
        serviceEndAt,
        bufferBeforeMinutes: service.bufferBeforeMinutes,
        bufferAfterMinutes: service.bufferAfterMinutes,
        tx,
      });

      if (!availability.available) {
        const httpStatus =
          availability.reasonCode === ERROR_CODES.BOOKING_SLOT_UNAVAILABLE
            ? HttpStatus.CONFLICT
            : HttpStatus.BAD_REQUEST;
        throw new AppException(
          httpStatus,
          availability.reasonCode ?? ERROR_CODES.BOOKING_SLOT_UNAVAILABLE,
          availability.reasonMessage ?? 'Khung giờ đã chọn hiện không khả dụng',
          [
            {
              field: 'serviceStartAt',
              message: `Khoảng giữ lịch ekip: ${availability.blockedStartAt} -> ${availability.blockedEndAt} (Còn ${availability.remainingCrews}/${availability.totalCrews} ekip)`,
            },
          ],
        );
      }

      const bookingId = generateUuidV7();
      const bookingCode = generateBookingCode(serviceStartAt);
      const depositAmount = Math.round((service.basePriceVnd * service.depositPercent) / 100);

      return this.bookingsRepository.createBookingWithHistory(
        tx,
        {
          id: bookingId,
          bookingCode,
          serviceId: service.id,
          eventType: input.eventType,
          serviceStartAt,
          serviceEndAt,
          bufferBeforeMinutes: service.bufferBeforeMinutes,
          bufferAfterMinutes: service.bufferAfterMinutes,
          blockedStartAt,
          blockedEndAt,
          contactName: input.contactName,
          contactPhone: input.contactPhone,
          contactEmail: input.contactEmail ?? null,
          eventLocationAddress: input.eventLocationAddress,
          customerNote: input.customerNote,
          quotedPriceVnd: BigInt(service.basePriceVnd),
          depositAmountVnd: BigInt(depositAmount),
          status: 'PENDING',
          paymentStatus: 'UNPAID',
        },
        generateUuidV7(),
      );
    });

    await this.availabilityService.invalidateCache();

    const eventPayload: BookingCreatedEvent = {
      bookingId: created.id,
      bookingCode: created.bookingCode,
      serviceName: created.service.name,
      eventType: created.eventType as EventType,
      serviceStartAt: created.serviceStartAt,
      serviceEndAt: created.serviceEndAt,
      blockedStartAt: created.blockedStartAt,
      blockedEndAt: created.blockedEndAt,
      contactName: created.contactName,
      contactPhone: created.contactPhone,
      contactEmail: created.contactEmail,
      eventLocationAddress: created.eventLocationAddress,
      customerNote: created.customerNote,
      quotedPriceVnd: Number(created.quotedPriceVnd),
    };
    this.eventEmitter.emit(BOOKING_EVENTS.CREATED, eventPayload);

    return mapBookingToPublicView(created);
  }

  async lookupGuestBooking(input: LookupBookingInput): Promise<PublicBookingView> {
    const booking = await this.bookingsRepository.findByCodeAndPhone(
      input.bookingCode,
      input.contactPhone,
    );

    if (!booking) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ERROR_CODES.BOOKING_NOT_FOUND,
        'Không tìm thấy lịch đặt khớp với mã đơn và số điện thoại đã nhập',
      );
    }

    return mapBookingToPublicView(booking);
  }

  // --- Admin / CSKH Operations ---
  async listAdminBookings(
    query: AdminListBookingsQuery,
  ): Promise<PaginatedResult<AdminBookingView>> {
    const fromDate = query.fromDate ? buildVnDateTime(query.fromDate, '00:00') : undefined;
    const toDate = query.toDate
      ? new Date(buildVnDateTime(query.toDate, '23:59').getTime() + 59_999)
      : undefined;

    const { items, total } = await this.bookingsRepository.listPaginated({
      page: query.page,
      limit: query.limit,
      status: query.status,
      eventType: query.eventType,
      assignedCrewId: query.assignedCrewId,
      fromDate,
      toDate,
      search: query.search,
    });

    return {
      items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async getAdminBookingById(id: string): Promise<AdminBookingView> {
    const booking = await this.bookingsRepository.findById(id);
    if (!booking) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ERROR_CODES.BOOKING_NOT_FOUND,
        'Không tìm thấy đơn đặt lịch',
      );
    }
    return mapBookingToAdminView(booking);
  }

  async updateBookingStatus(
    id: string,
    input: AdminUpdateBookingStatusInput,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<AdminBookingView> {
    const toStatus = input.status as BookingStatus;

    const { updated, fromStatus } = await this.prisma.$transaction(async (tx) => {
      const existing = await this.loadBookingForEdit(tx, id, input.expectedUpdatedAt);
      const fromStatus = existing.status as BookingStatus;
      assertValidBookingTransition(fromStatus, toStatus);

      const affectedDates = getAffectedVnDates(existing.blockedStartAt, existing.blockedEndAt);
      await this.prisma.acquireBookingDateLocks(tx, affectedDates);

      const crewIdToAssign =
        input.assignedCrewId !== undefined ? input.assignedCrewId : existing.assignedCrewId;

      if (crewIdToAssign && ['CONFIRMED', 'IN_PROGRESS'].includes(toStatus)) {
        const crew = await this.crewsService.findActiveCrewById(crewIdToAssign, tx);
        if (!crew) {
          throw new AppException(
            HttpStatus.NOT_FOUND,
            ERROR_CODES.CREW_NOT_FOUND,
            'Ekip được phân công không tồn tại hoặc đang ngừng hoạt động',
          );
        }

        const crewConflict = await this.availabilityService.hasSpecificCrewConflict({
          crewId: crewIdToAssign,
          blockedStartAt: existing.blockedStartAt,
          blockedEndAt: existing.blockedEndAt,
          excludeBookingId: existing.id,
          tx,
        });

        if (crewConflict) {
          throw new AppException(
            HttpStatus.CONFLICT,
            ERROR_CODES.BOOKING_CREW_CONFLICT,
            `Ekip "${crew.name}" đã có lịch trùng hoặc bị khóa trong khoảng thời gian này`,
          );
        }
      }

      const now = new Date();
      const updated = await this.bookingsRepository.updateWithHistory(
        tx,
        id,
        {
          status: toStatus,
          ...(input.assignedCrewId !== undefined ? { assignedCrewId: input.assignedCrewId } : {}),
          ...(input.adminInternalNote !== undefined
            ? { adminInternalNote: input.adminInternalNote }
            : {}),
          ...(input.quotedPriceVnd !== undefined
            ? { quotedPriceVnd: BigInt(input.quotedPriceVnd) }
            : {}),
          ...(toStatus === 'CONFIRMED'
            ? { verifiedBy: actor.id, verifiedAt: existing.verifiedAt ?? now }
            : {}),
          ...(toStatus === 'CANCELLED' || toStatus === 'REJECTED'
            ? { cancelledAt: now, cancelledReason: input.reason ?? null }
            : {}),
          ...(toStatus === 'COMPLETED' ? { completedAt: now } : {}),
        },
        {
          id: generateUuidV7(),
          fromStatus,
          toStatus,
          changedBy: actor.id,
          reason: input.reason,
        },
      );
      return { updated, fromStatus };
    });

    await this.availabilityService.invalidateCache();

    await this.auditService.record({
      actorId: actor.id,
      action: 'BOOKING_STATUS_UPDATED',
      entityType: 'booking',
      entityId: id,
      metadata: {
        bookingCode: updated.bookingCode,
        fromStatus,
        toStatus,
        assignedCrewId: updated.assignedCrewId,
      },
      ipAddress: meta.ipAddress,
      requestId: meta.requestId,
    });

    const eventPayload: BookingStatusChangedEvent = {
      bookingId: updated.id,
      bookingCode: updated.bookingCode,
      serviceName: updated.service.name,
      fromStatus,
      toStatus,
      serviceStartAt: updated.serviceStartAt,
      serviceEndAt: updated.serviceEndAt,
      contactName: updated.contactName,
      contactEmail: updated.contactEmail,
      reason: input.reason ?? null,
    };
    this.eventEmitter.emit(BOOKING_EVENTS.STATUS_CHANGED, eventPayload);

    return mapBookingToAdminView(updated);
  }

  async updateBookingPayment(
    id: string,
    input: AdminUpdateBookingPaymentInput,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<AdminBookingView> {
    const existing = await this.getAdminBookingById(id);
    this.assertNotStale(existing.updatedAt, input.expectedUpdatedAt);
    const fromStatus = input.expectedPaymentStatus;
    const toStatus = input.paymentStatus;
    assertValidPaymentTransition(fromStatus, toStatus, existing.depositAmountVnd);

    const saved = await this.bookingsRepository.updatePaymentStatus(
      id,
      fromStatus,
      toStatus,
      input.expectedUpdatedAt ? new Date(input.expectedUpdatedAt) : undefined,
    );
    if (!saved) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ERROR_CODES.BOOKING_PAYMENT_CONFLICT,
        'Thanh toán của đơn này vừa được người khác cập nhật. Vui lòng đóng và mở lại đơn để xem trạng thái mới nhất',
      );
    }

    await this.auditService.record({
      actorId: actor.id,
      action: 'BOOKING_PAYMENT_UPDATED',
      entityType: 'booking',
      entityId: id,
      metadata: {
        bookingCode: existing.bookingCode,
        fromStatus,
        toStatus,
        quotedPriceVnd: existing.quotedPriceVnd,
        depositAmountVnd: existing.depositAmountVnd,
      },
      ipAddress: meta.ipAddress,
      requestId: meta.requestId,
    });

    return this.getAdminBookingById(id);
  }

  async updateAdminBooking(
    id: string,
    input: AdminUpdateBookingInput,
    actor: AuthenticatedUser,
    meta: RequestMeta,
  ): Promise<AdminBookingView> {
    const isRescheduling = Boolean(input.serviceStartAt && input.serviceEndAt);

    const updated = await this.prisma.$transaction(async (tx) => {
      const existing = await this.loadBookingForEdit(tx, id, input.expectedUpdatedAt);
      const nextServiceStartAt = isRescheduling
        ? new Date(input.serviceStartAt!)
        : existing.serviceStartAt;
      const nextServiceEndAt = isRescheduling
        ? new Date(input.serviceEndAt!)
        : existing.serviceEndAt;

      const { blockedStartAt: nextBlockedStartAt, blockedEndAt: nextBlockedEndAt } =
        computeBlockedWindow(
          nextServiceStartAt,
          nextServiceEndAt,
          existing.bufferBeforeMinutes,
          existing.bufferAfterMinutes,
        );

      const affectedDates = [
        ...getAffectedVnDates(existing.blockedStartAt, existing.blockedEndAt),
        ...getAffectedVnDates(nextBlockedStartAt, nextBlockedEndAt),
      ];

      await this.prisma.acquireBookingDateLocks(tx, affectedDates);

      if (isRescheduling && ['PENDING', 'CONFIRMED', 'IN_PROGRESS'].includes(existing.status)) {
        const availability = await this.availabilityService.checkWindowAvailability({
          serviceStartAt: nextServiceStartAt,
          serviceEndAt: nextServiceEndAt,
          bufferBeforeMinutes: existing.bufferBeforeMinutes,
          bufferAfterMinutes: existing.bufferAfterMinutes,
          excludeBookingId: existing.id,
          tx,
        });

        if (!availability.available) {
          throw new AppException(
            availability.reasonCode === ERROR_CODES.BOOKING_SLOT_UNAVAILABLE
              ? HttpStatus.CONFLICT
              : HttpStatus.BAD_REQUEST,
            availability.reasonCode ?? ERROR_CODES.BOOKING_SLOT_UNAVAILABLE,
            availability.reasonMessage ?? 'Khung giờ dời lịch mới không còn trống',
          );
        }
      }

      const nextCrewId =
        input.assignedCrewId !== undefined ? input.assignedCrewId : existing.assignedCrewId;

      if (nextCrewId && ['PENDING', 'CONFIRMED', 'IN_PROGRESS'].includes(existing.status)) {
        const crew = await this.crewsService.findActiveCrewById(nextCrewId, tx);
        if (!crew) {
          throw new AppException(
            HttpStatus.NOT_FOUND,
            ERROR_CODES.CREW_NOT_FOUND,
            'Ekip được phân công không tồn tại hoặc đang ngừng hoạt động',
          );
        }

        const crewConflict = await this.availabilityService.hasSpecificCrewConflict({
          crewId: nextCrewId,
          blockedStartAt: nextBlockedStartAt,
          blockedEndAt: nextBlockedEndAt,
          excludeBookingId: existing.id,
          tx,
        });

        if (crewConflict) {
          throw new AppException(
            HttpStatus.CONFLICT,
            ERROR_CODES.BOOKING_CREW_CONFLICT,
            `Ekip "${crew.name}" đã bị trùng lịch trong khoảng thời gian này`,
          );
        }
      }

      return this.bookingsRepository.updateWithHistory(tx, id, {
        ...(input.assignedCrewId !== undefined ? { assignedCrewId: input.assignedCrewId } : {}),
        ...(input.adminInternalNote !== undefined
          ? { adminInternalNote: input.adminInternalNote }
          : {}),
        ...(input.quotedPriceVnd !== undefined
          ? { quotedPriceVnd: BigInt(input.quotedPriceVnd) }
          : {}),
        ...(input.eventLocationAddress !== undefined
          ? { eventLocationAddress: input.eventLocationAddress }
          : {}),
        ...(input.customerNote !== undefined ? { customerNote: input.customerNote } : {}),
        ...(isRescheduling
          ? {
              serviceStartAt: nextServiceStartAt,
              serviceEndAt: nextServiceEndAt,
              blockedStartAt: nextBlockedStartAt,
              blockedEndAt: nextBlockedEndAt,
            }
          : {}),
      });
    });

    await this.availabilityService.invalidateCache();

    await this.auditService.record({
      actorId: actor.id,
      action: 'BOOKING_UPDATED',
      entityType: 'booking',
      entityId: id,
      metadata: {
        bookingCode: updated.bookingCode,
        rescheduled: isRescheduling,
        assignedCrewId: updated.assignedCrewId,
      },
      ipAddress: meta.ipAddress,
      requestId: meta.requestId,
    });

    return mapBookingToAdminView(updated);
  }

  /** Decisions about an edit must use this copy: it cannot change until the transaction ends. */
  private async loadBookingForEdit(
    tx: PrismaTransactionClient,
    id: string,
    expectedUpdatedAt?: string,
  ) {
    const booking = await this.bookingsRepository.findByIdForUpdate(id, tx);
    if (!booking) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ERROR_CODES.BOOKING_NOT_FOUND,
        'Không tìm thấy đơn đặt lịch',
      );
    }
    this.assertNotStale(booking.updatedAt, expectedUpdatedAt);
    return booking;
  }

  private assertNotStale(updatedAt: Date, expectedUpdatedAt?: string): void {
    if (expectedUpdatedAt && new Date(expectedUpdatedAt).getTime() !== updatedAt.getTime()) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ERROR_CODES.BOOKING_STALE,
        'Đơn này vừa được người khác cập nhật. Vui lòng đóng và mở lại đơn để xem thông tin mới nhất',
      );
    }
  }

  private async enforceGuestBookingRateLimits(
    ipAddress: string,
    contactPhone: string,
  ): Promise<void> {
    const ttlSeconds = this.config.get('GUEST_BOOKING_RATE_LIMIT_TTL_SECONDS');
    const maxRequests = this.config.get('GUEST_BOOKING_RATE_LIMIT_MAX');

    const ipKey = CACHE_KEYS.guestBookingRateLimit('ip', sha256Hex(ipAddress).slice(0, 24));
    const phoneKey = CACHE_KEYS.guestBookingRateLimit('phone', sha256Hex(contactPhone).slice(0, 24));

    const [ipCount, phoneCount] = await Promise.all([
      this.redis.incrementWithWindow(ipKey, ttlSeconds),
      this.redis.incrementWithWindow(phoneKey, ttlSeconds),
    ]);

    if (ipCount > maxRequests || phoneCount > maxRequests) {
      throw new AppException(
        HttpStatus.TOO_MANY_REQUESTS,
        ERROR_CODES.TOO_MANY_REQUESTS,
        'Bạn đã gửi quá nhiều yêu cầu đặt lịch trong thời gian ngắn. Vui lòng thử lại sau ít phút hoặc gọi trực tiếp hotline.',
      );
    }
  }
}
