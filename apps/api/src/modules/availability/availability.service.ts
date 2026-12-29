import { HttpStatus, Injectable } from '@nestjs/common';
import {
  BOOKING_DEFAULTS,
  ERROR_CODES,
  type CalendarAvailabilityQuery,
  type CheckAvailabilityInput,
  type CreateCalendarBlockInput,
  type DayAvailabilityQuery,
  type DayAvailabilityStatus,
  type ListCalendarBlocksQuery,
  type UpdateOperatingHoursInput,
} from '@media-booking/shared';
import type { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { AppException } from '../../common/errors/app.exception';
import {
  buildVnDateTime,
  diffMinutes,
  enumerateDateRange,
  formatVnTimeHHmm,
  getVnDateString,
  getVnDayOfWeek,
} from '../../common/utils/time.util';
import { generateUuidV7 } from '../../common/utils/uuid.util';
import { AppConfigService } from '../../config/config.module';
import type { PrismaTransactionClient } from '../../infrastructure/database/prisma.service';
import { CACHE_KEYS } from '../../infrastructure/redis/cache-keys';
import { RedisService } from '../../infrastructure/redis/redis.service';
import { AuditService } from '../audit/audit.service';
import { CrewsService } from '../crews/crews.service';
import { ServicesService } from '../services/services.service';
import type { RequestMeta } from '../users/users.service';
import { AvailabilityRepository } from './availability.repository';
import { countAvailableCrews, type CrewCommitment } from './crew-capacity';
import {
  buildDayTimelineSegments,
  computeBlockedWindow,
  intervalsOverlap,
  summarizeDayStatus,
  type TimeInterval,
  type TimelineSegment,
} from './sweep-line.engine';

const AVAILABILITY_CACHE_TTL_SECONDS = 60;

export interface DayTimelineResult {
  date: string;
  dayOfWeek: number;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
  totalCrews: number;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
  status: DayAvailabilityStatus;
  segments: TimelineSegment[];
}

export interface WindowAvailabilityCheckResult {
  available: boolean;
  serviceStartAt: string;
  serviceEndAt: string;
  blockedStartAt: string;
  blockedEndAt: string;
  bufferBeforeMinutes: number;
  bufferAfterMinutes: number;
  totalCrews: number;
  peakBusyCrews: number;
  remainingCrews: number;
  reasonCode?: string;
  reasonMessage?: string;
}

@Injectable()
export class AvailabilityService {
  constructor(
    private readonly availabilityRepository: AvailabilityRepository,
    private readonly crewsService: CrewsService,
    private readonly servicesService: ServicesService,
    private readonly redis: RedisService,
    private readonly config: AppConfigService,
    private readonly auditService: AuditService,
  ) {}

  async invalidateCache(): Promise<void> {
    await this.redis.deleteByPattern(CACHE_KEYS.availabilityPattern);
  }

  async getCalendarOverview(query: CalendarAvailabilityQuery) {
    const dates = enumerateDateRange(query.from, query.to);
    if (dates.length === 0 || dates.length > BOOKING_DEFAULTS.MAX_CALENDAR_RANGE_DAYS) {
      throw new AppException(
        HttpStatus.BAD_REQUEST,
        ERROR_CODES.AVAILABILITY_INVALID_DATE_RANGE,
        `Khoảng ngày xem lịch không được vượt quá ${BOOKING_DEFAULTS.MAX_CALENDAR_RANGE_DAYS} ngày`,
      );
    }

    const cacheKey = CACHE_KEYS.availabilityCalendar(query.from, query.to, query.serviceId);
    const cached = await this.redis.getJson<unknown>(cacheKey);
    if (cached) return cached;

    const { bufferBeforeMinutes, bufferAfterMinutes } = await this.resolveBufferMinutes(
      query.serviceId,
    );

    const rangeStart = buildVnDateTime(query.from, '00:00');
    const rangeEnd = buildVnDateTime(query.to, '23:59');
    rangeEnd.setSeconds(59, 999);

    const [totalCrews, operatingHours, blocks, bookings] = await Promise.all([
      this.crewsService.getActiveCrewCount(),
      this.availabilityRepository.getAllOperatingHours(),
      this.availabilityRepository.findOverlappingCalendarBlocks(rangeStart, rangeEnd),
      this.availabilityRepository.findOverlappingActiveBookingWindows(rangeStart, rangeEnd),
    ]);

    const hoursByDay = new Map(operatingHours.map((h) => [h.dayOfWeek, h]));

    const studioBlocks: TimeInterval[] = blocks
      .filter((b) => b.crewId === null)
      .map((b) => ({ startAt: b.startAt, endAt: b.endAt }));

    const busyIntervals: TimeInterval[] = [
      ...blocks
        .filter((b) => b.crewId !== null && b.crew?.isActive)
        .map((b) => ({ startAt: b.startAt, endAt: b.endAt })),
      ...bookings.map((bk) => ({ startAt: bk.blockedStartAt, endAt: bk.blockedEndAt })),
    ];

    const days = dates.map((dateStr) => {
      const dayOfWeek = getVnDayOfWeek(dateStr);
      const hourCfg = hoursByDay.get(dayOfWeek);
      const isOpen = hourCfg?.isOpen ?? true;
      const openTime = hourCfg?.openTime ?? BOOKING_DEFAULTS.DEFAULT_OPEN_TIME;
      const closeTime = hourCfg?.closeTime ?? BOOKING_DEFAULTS.DEFAULT_CLOSE_TIME;

      const dayOpenAt = buildVnDateTime(dateStr, openTime);
      const dayCloseAt = buildVnDateTime(dateStr, closeTime);

      const segments = isOpen
        ? buildDayTimelineSegments(dayOpenAt, dayCloseAt, totalCrews, studioBlocks, busyIntervals)
        : [];
      const status = summarizeDayStatus(isOpen, totalCrews, segments);
      const busySegmentCount = segments.filter((s) => s.busyCrews > 0 || s.isClosed).length;

      return {
        date: dateStr,
        dayOfWeek,
        isOpen,
        openTime,
        closeTime,
        status,
        totalCrews,
        busySegmentCount,
      };
    });

    const result = {
      from: query.from,
      to: query.to,
      totalCrews,
      bufferBeforeMinutes,
      bufferAfterMinutes,
      days,
    };

    await this.redis.setJson(cacheKey, result, AVAILABILITY_CACHE_TTL_SECONDS);
    return result;
  }

  async getDayTimeline(query: DayAvailabilityQuery): Promise<DayTimelineResult> {
    const cacheKey = CACHE_KEYS.availabilityDay(query.date, query.serviceId);
    const cached = await this.redis.getJson<DayTimelineResult>(cacheKey);
    if (cached) return cached;

    const { bufferBeforeMinutes, bufferAfterMinutes } = await this.resolveBufferMinutes(
      query.serviceId,
    );

    const dayOfWeek = getVnDayOfWeek(query.date);
    const [totalCrews, hourCfg] = await Promise.all([
      this.crewsService.getActiveCrewCount(),
      this.availabilityRepository.getOperatingHourByDay(dayOfWeek),
    ]);

    const isOpen = hourCfg?.isOpen ?? true;
    const openTime = hourCfg?.openTime ?? BOOKING_DEFAULTS.DEFAULT_OPEN_TIME;
    const closeTime = hourCfg?.closeTime ?? BOOKING_DEFAULTS.DEFAULT_CLOSE_TIME;

    const dayOpenAt = buildVnDateTime(query.date, openTime);
    const dayCloseAt = buildVnDateTime(query.date, closeTime);

    const [blocks, bookings] = await Promise.all([
      this.availabilityRepository.findOverlappingCalendarBlocks(dayOpenAt, dayCloseAt),
      this.availabilityRepository.findOverlappingActiveBookingWindows(dayOpenAt, dayCloseAt),
    ]);

    const studioBlocks: TimeInterval[] = blocks
      .filter((b) => b.crewId === null)
      .map((b) => ({ startAt: b.startAt, endAt: b.endAt }));

    const busyIntervals: TimeInterval[] = [
      ...blocks
        .filter((b) => b.crewId !== null && b.crew?.isActive)
        .map((b) => ({ startAt: b.startAt, endAt: b.endAt })),
      ...bookings.map((bk) => ({ startAt: bk.blockedStartAt, endAt: bk.blockedEndAt })),
    ];

    const segments = isOpen
      ? buildDayTimelineSegments(dayOpenAt, dayCloseAt, totalCrews, studioBlocks, busyIntervals)
      : [];

    const result: DayTimelineResult = {
      date: query.date,
      dayOfWeek,
      isOpen,
      openTime,
      closeTime,
      totalCrews,
      bufferBeforeMinutes,
      bufferAfterMinutes,
      status: summarizeDayStatus(isOpen, totalCrews, segments),
      segments,
    };

    await this.redis.setJson(cacheKey, result, AVAILABILITY_CACHE_TTL_SECONDS);
    return result;
  }

  /**
   * Public endpoint check AND internal transactional check used by BookingsService.
   */
  async checkWindowAvailability(params: {
    serviceStartAt: Date;
    serviceEndAt: Date;
    bufferBeforeMinutes: number;
    bufferAfterMinutes: number;
    excludeBookingId?: string;
    tx?: PrismaTransactionClient;
  }): Promise<WindowAvailabilityCheckResult> {
    const {
      serviceStartAt,
      serviceEndAt,
      bufferBeforeMinutes,
      bufferAfterMinutes,
      excludeBookingId,
      tx,
    } = params;

    const minDuration = this.config.get('BOOKING_MIN_DURATION_MINUTES');
    const maxDuration = this.config.get('BOOKING_MAX_DURATION_MINUTES');
    const durationMinutes = diffMinutes(serviceStartAt, serviceEndAt);

    const { blockedStartAt, blockedEndAt } = computeBlockedWindow(
      serviceStartAt,
      serviceEndAt,
      bufferBeforeMinutes,
      bufferAfterMinutes,
    );

    const activeCrews = await this.crewsService.getActiveCrews(tx);
    const totalCrews = activeCrews.length;

    const buildUnavailable = (
      reasonCode: string,
      reasonMessage: string,
      peakBusyCrews = totalCrews,
    ): WindowAvailabilityCheckResult => ({
      available: false,
      serviceStartAt: serviceStartAt.toISOString(),
      serviceEndAt: serviceEndAt.toISOString(),
      blockedStartAt: blockedStartAt.toISOString(),
      blockedEndAt: blockedEndAt.toISOString(),
      bufferBeforeMinutes,
      bufferAfterMinutes,
      totalCrews,
      peakBusyCrews,
      remainingCrews: Math.max(0, totalCrews - peakBusyCrews),
      reasonCode,
      reasonMessage,
    });

    if (durationMinutes < minDuration || durationMinutes > maxDuration) {
      return buildUnavailable(
        ERROR_CODES.BOOKING_INVALID_TIME_RANGE,
        `Thời lượng sự kiện phải từ ${minDuration} phút đến ${maxDuration} phút`,
        0,
      );
    }

    if (serviceStartAt.getTime() <= Date.now()) {
      return buildUnavailable(
        ERROR_CODES.BOOKING_IN_PAST,
        'Không thể đặt lịch cho thời điểm trong quá khứ',
        0,
      );
    }

    // Validate actual customer event time falls within operating hours
    const startDateStr = getVnDateString(serviceStartAt);
    const startDayOfWeek = getVnDayOfWeek(startDateStr);
    const hourCfg = await this.availabilityRepository.getOperatingHourByDay(startDayOfWeek, tx);
    const isOpen = hourCfg?.isOpen ?? true;
    const openTime = hourCfg?.openTime ?? BOOKING_DEFAULTS.DEFAULT_OPEN_TIME;
    const closeTime = hourCfg?.closeTime ?? BOOKING_DEFAULTS.DEFAULT_CLOSE_TIME;

    if (!isOpen) {
      return buildUnavailable(
        ERROR_CODES.BOOKING_OUTSIDE_OPERATING_HOURS,
        'Studio không nhận lịch vào ngày này',
      );
    }

    const dayOpenAt = buildVnDateTime(startDateStr, openTime);
    const dayCloseAt = buildVnDateTime(startDateStr, closeTime);
    if (
      serviceStartAt.getTime() < dayOpenAt.getTime() ||
      serviceEndAt.getTime() > dayCloseAt.getTime()
    ) {
      return buildUnavailable(
        ERROR_CODES.BOOKING_OUTSIDE_OPERATING_HOURS,
        `Thời gian sự kiện phải nằm trong giờ phục vụ (${openTime} - ${closeTime})`,
        0,
      );
    }

    if (totalCrews <= 0) {
      return buildUnavailable(
        ERROR_CODES.BOOKING_SLOT_UNAVAILABLE,
        'Hiện chưa có ekip nào đang hoạt động để nhận lịch',
        0,
      );
    }

    const activeCrewIds = activeCrews.map((c) => c.id);
    const { blocks, commitments } = await this.loadCrewCommitments(
      blockedStartAt,
      blockedEndAt,
      activeCrewIds,
      { excludeBookingId, tx },
    );

    const blockedWindow: TimeInterval = { startAt: blockedStartAt, endAt: blockedEndAt };

    // Studio-wide block immediately closes the window
    const blockingStudio = blocks.find(
      (b) => b.crewId === null && intervalsOverlap(blockedWindow, { startAt: b.startAt, endAt: b.endAt }),
    );
    if (blockingStudio) {
      return buildUnavailable(
        ERROR_CODES.BOOKING_SLOT_UNAVAILABLE,
        `Lịch đang tạm khóa trong khung giờ này (${blockingStudio.reason})`,
        totalCrews,
      );
    }

    const remainingCrews = countAvailableCrews(blockedWindow, activeCrewIds, commitments);
    const peakBusyCrews = totalCrews - remainingCrews;

    if (remainingCrews < 1) {
      const blockedRangeLabel = `${formatVnTimeHHmm(blockedStartAt)} - ${formatVnTimeHHmm(blockedEndAt)}`;
      return buildUnavailable(
        ERROR_CODES.BOOKING_SLOT_UNAVAILABLE,
        `Không còn ekip nào rảnh trọn khoảng giữ lịch ${blockedRangeLabel} (đã bao gồm ${bufferBeforeMinutes} phút di chuyển trước & ${bufferAfterMinutes} phút sau). Vui lòng chọn khung giờ khác.`,
        peakBusyCrews,
      );
    }

    return {
      available: true,
      serviceStartAt: serviceStartAt.toISOString(),
      serviceEndAt: serviceEndAt.toISOString(),
      blockedStartAt: blockedStartAt.toISOString(),
      blockedEndAt: blockedEndAt.toISOString(),
      bufferBeforeMinutes,
      bufferAfterMinutes,
      totalCrews,
      peakBusyCrews,
      remainingCrews,
    };
  }

  async checkAvailabilityForPublicRequest(
    input: CheckAvailabilityInput,
  ): Promise<WindowAvailabilityCheckResult> {
    const service = await this.servicesService.findActiveServiceById(input.serviceId);
    if (!service) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ERROR_CODES.SERVICE_NOT_FOUND,
        'Gói dịch vụ không tồn tại hoặc đã ngừng cung cấp',
      );
    }

    return this.checkWindowAvailability({
      serviceStartAt: new Date(input.serviceStartAt),
      serviceEndAt: new Date(input.serviceEndAt),
      bufferBeforeMinutes: service.bufferBeforeMinutes,
      bufferAfterMinutes: service.bufferAfterMinutes,
    });
  }

  /**
   * Checks whether a specific crew is free throughout [blockedStartAt, blockedEndAt).
   * Used when Admin assigns a crew to a booking or reschedules an assigned booking.
   */
  async hasSpecificCrewConflict(params: {
    crewId: string;
    blockedStartAt: Date;
    blockedEndAt: Date;
    excludeBookingId?: string;
    tx?: PrismaTransactionClient;
  }): Promise<boolean> {
    const [blocks, assignedBookings] = await Promise.all([
      this.availabilityRepository.findOverlappingCalendarBlocks(
        params.blockedStartAt,
        params.blockedEndAt,
        params.tx,
      ),
      this.availabilityRepository.findOverlappingActiveBookingWindows(
        params.blockedStartAt,
        params.blockedEndAt,
        {
          excludeBookingId: params.excludeBookingId,
          assignedCrewId: params.crewId,
          tx: params.tx,
        },
      ),
    ]);

    if (assignedBookings.length > 0) return true;

    return blocks.some((b) => b.crewId === null || b.crewId === params.crewId);
  }

  // --- Admin Operating Hours & Calendar Blocks ---
  async getOperatingHours() {
    return this.availabilityRepository.getAllOperatingHours();
  }

  async updateOperatingHours(
    actor: AuthenticatedUser,
    input: UpdateOperatingHoursInput,
    meta: RequestMeta,
  ) {
    const updated = await this.availabilityRepository.replaceOperatingHours(
      input.hours.map((h) => ({
        id: generateUuidV7(),
        dayOfWeek: h.dayOfWeek,
        openTime: h.openTime,
        closeTime: h.closeTime,
        isOpen: h.isOpen,
      })),
    );

    await this.invalidateCache();

    await this.auditService.record({
      actorId: actor.id,
      action: 'OPERATING_HOURS_UPDATED',
      entityType: 'operating_hour',
      ipAddress: meta.ipAddress,
      requestId: meta.requestId,
    });

    return updated;
  }

  async listCalendarBlocks(query: ListCalendarBlocksQuery) {
    return this.availabilityRepository.listCalendarBlocks({
      from: query.from ? new Date(query.from) : undefined,
      to: query.to ? new Date(query.to) : undefined,
      crewId: query.crewId,
    });
  }

  async createCalendarBlock(
    actor: AuthenticatedUser,
    input: CreateCalendarBlockInput,
    meta: RequestMeta,
  ) {
    if (input.crewId) {
      const crew = await this.crewsService.findActiveCrewById(input.crewId);
      if (!crew) {
        throw new AppException(
          HttpStatus.NOT_FOUND,
          ERROR_CODES.CREW_NOT_FOUND,
          'Ekip không tồn tại hoặc đang ngừng hoạt động',
        );
      }
    }

    const created = await this.availabilityRepository.createCalendarBlock({
      id: generateUuidV7(),
      crewId: input.crewId ?? null,
      startAt: new Date(input.startAt),
      endAt: new Date(input.endAt),
      reason: input.reason,
      createdBy: actor.id,
    });

    await this.invalidateCache();

    await this.auditService.record({
      actorId: actor.id,
      action: 'CALENDAR_BLOCK_CREATED',
      entityType: 'calendar_block',
      entityId: created.id,
      metadata: { crewId: created.crewId, startAt: input.startAt, endAt: input.endAt },
      ipAddress: meta.ipAddress,
      requestId: meta.requestId,
    });

    return created;
  }

  async deleteCalendarBlock(actor: AuthenticatedUser, id: string, meta: RequestMeta) {
    const existing = await this.availabilityRepository.findCalendarBlockById(id);
    if (!existing) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ERROR_CODES.CALENDAR_BLOCK_NOT_FOUND,
        'Không tìm thấy lịch khóa',
      );
    }

    await this.availabilityRepository.deleteCalendarBlock(id);
    await this.invalidateCache();

    await this.auditService.record({
      actorId: actor.id,
      action: 'CALENDAR_BLOCK_DELETED',
      entityType: 'calendar_block',
      entityId: id,
      ipAddress: meta.ipAddress,
      requestId: meta.requestId,
    });

    return { deleted: true };
  }

  /**
   * Loads everything that decides who can work in [startAt, endAt). Bookings without a crew can
   * be moved between crews, so whatever overlaps them matters too, even outside the window.
   */
  private async loadCrewCommitments(
    startAt: Date,
    endAt: Date,
    activeCrewIds: readonly string[],
    options: { excludeBookingId?: string; tx?: PrismaTransactionClient },
  ) {
    const from = new Date(startAt);
    const to = new Date(endAt);

    for (;;) {
      const [blocks, bookings] = await Promise.all([
        this.availabilityRepository.findOverlappingCalendarBlocks(from, to, options.tx),
        this.availabilityRepository.findOverlappingActiveBookingWindows(from, to, options),
      ]);

      const commitments: CrewCommitment[] = [
        ...blocks
          .filter((b) => b.crewId !== null && b.crew?.isActive)
          .map((b) => ({ startAt: b.startAt, endAt: b.endAt, crewId: b.crewId })),
        ...bookings.map((bk) => ({
          startAt: bk.blockedStartAt,
          endAt: bk.blockedEndAt,
          // Work of a crew that is no longer active has to be handed to another crew
          crewId:
            bk.assignedCrewId && activeCrewIds.includes(bk.assignedCrewId)
              ? bk.assignedCrewId
              : null,
        })),
      ];

      const flexible = commitments.filter((c) => c.crewId === null);
      const nextFrom = Math.min(from.getTime(), ...flexible.map((c) => c.startAt.getTime()));
      const nextTo = Math.max(to.getTime(), ...flexible.map((c) => c.endAt.getTime()));
      if (nextFrom === from.getTime() && nextTo === to.getTime()) return { blocks, commitments };
      from.setTime(nextFrom);
      to.setTime(nextTo);
    }
  }

  private async resolveBufferMinutes(serviceId?: string): Promise<{
    bufferBeforeMinutes: number;
    bufferAfterMinutes: number;
  }> {
    if (serviceId) {
      const service = await this.servicesService.findActiveServiceById(serviceId);
      if (service) {
        return {
          bufferBeforeMinutes: service.bufferBeforeMinutes,
          bufferAfterMinutes: service.bufferAfterMinutes,
        };
      }
    }

    return {
      bufferBeforeMinutes: this.config.get('BOOKING_DEFAULT_BUFFER_BEFORE_MINUTES'),
      bufferAfterMinutes: this.config.get('BOOKING_DEFAULT_BUFFER_AFTER_MINUTES'),
    };
  }
}
