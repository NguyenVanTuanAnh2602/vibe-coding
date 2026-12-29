import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { INestApplication } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'crypto';
import type { AddressInfo } from 'net';
import { PrismaClient } from '@prisma/client';
import Redis from 'ioredis';
// Import compiled AppModule so NestJS decorator metadata emitted by tsc is intact
const { AppModule } = require('../dist/app.module') as { AppModule: unknown };

interface ApiEnvelope<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Array<{ field?: string; message: string }>;
  };
  meta: {
    requestId: string;
    timestamp: string;
    pagination?: { page: number; limit: number; total: number; totalPages: number };
  };
}

function extractRefreshCookie(setCookieHeader: string | null): string {
  if (!setCookieHeader) return '';
  const match = /mb_refresh_token=([^;]+)/.exec(setCookieHeader);
  return match ? `mb_refresh_token=${match[1]}` : '';
}

describe('Media Booking API — Full Integration Suite', () => {
  let app: INestApplication;
  let baseUrl: string;
  let prisma: PrismaClient;
  let redis: Redis;

  const TEST_DATE = '2027-06-15';
  const TEST_PHONE_1 = '0911223344';
  const TEST_PHONE_2 = '0911223355';
  const TEST_PHONE_3 = '0911223366';
  const TEST_PHONE_4 = '0911223377';

  let adminAccessToken = '';
  let serviceId = '';
  let crew1Id = '';
  let crew2Id = '';
  let booking1Id = '';
  let booking1Code = '';
  let booking2Id = '';
  const createdBookingIds: string[] = [];

  async function apiFetch<T = unknown>(
    path: string,
    init?: RequestInit,
  ): Promise<{ status: number; headers: Headers; body: ApiEnvelope<T> }> {
    const res = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: {
        'content-type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
    const body = (await res.json()) as ApiEnvelope<T>;
    return { status: res.status, headers: res.headers, body };
  }

  async function cleanupTestData(): Promise<void> {
    const startRange = new Date(`${TEST_DATE}T00:00:00+07:00`);
    const endRange = new Date(`${TEST_DATE}T23:59:59+07:00`);
    await prisma.booking.deleteMany({
      where: {
        serviceStartAt: { gte: startRange, lte: endRange },
      },
    });
    await prisma.idempotencyKey.deleteMany({
      where: { key: { startsWith: 'itest-' } },
    });
    const rateKeys = await redis.keys('ratelimit:guest-booking:*');
    if (rateKeys.length > 0) await redis.del(...rateKeys);
    const availKeys = await redis.keys('availability:*');
    if (availKeys.length > 0) await redis.del(...availKeys);
  }

  beforeAll(async () => {
    prisma = new PrismaClient();
    redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379/0');
    await cleanupTestData();

    app = await NestFactory.create(AppModule as Parameters<typeof NestFactory.create>[0], {
      logger: false,
    });
    app.use(cookieParser());
    app.setGlobalPrefix('api/v1');
    await app.listen(0, '127.0.0.1');

    const address = app.getHttpServer().address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${address.port}/api/v1`;
  });

  afterAll(async () => {
    await cleanupTestData();
    await app.close();
    await redis.quit();
    await prisma.$disconnect();
  });

  it('returns healthy live & ready probes with correlation requestId', async () => {
    const live = await apiFetch<{ status: string }>('/health/live');
    expect(live.status).toBe(200);
    expect(live.body.success).toBe(true);
    expect(live.body.data?.status).toBe('ok');
    expect(live.headers.get('x-request-id')).toMatch(/^req_/);

    const ready = await apiFetch<{ status: string; checks: { database: string; redis: string } }>(
      '/health/ready',
    );
    expect(ready.status).toBe(200);
    expect(ready.body.data?.checks).toEqual({ database: 'up', redis: 'up' });
  });

  it('blocks unauthenticated access to Admin routes', async () => {
    const res = await apiFetch('/admin/bookings');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error?.code).toBe('AUTH_UNAUTHORIZED');
  });

  it('authenticates Admin, rotates refresh token, and revokes family on token reuse', async () => {
    const login = await apiFetch<{ accessToken: string; user: { email: string; role: string } }>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({
          email: process.env.SEED_ADMIN_EMAIL,
          password: process.env.SEED_ADMIN_PASSWORD,
        }),
      },
    );
    expect(login.status).toBe(200);
    expect(login.body.data?.user.role).toBe('ADMIN');
    const cookie1 = extractRefreshCookie(login.headers.get('set-cookie'));
    expect(cookie1).toContain('mb_refresh_token=');

    // Rotate refresh token once
    const refresh1 = await apiFetch<{ accessToken: string }>('/auth/refresh', {
      method: 'POST',
      headers: { cookie: cookie1 },
    });
    expect(refresh1.status).toBe(200);
    const cookie2 = extractRefreshCookie(refresh1.headers.get('set-cookie'));
    expect(cookie2).not.toBe(cookie1);

    // Replay revoked cookie1 -> Reuse Detection must fire and revoke entire family!
    const replay = await apiFetch('/auth/refresh', {
      method: 'POST',
      headers: { cookie: cookie1 },
    });
    expect(replay.status).toBe(401);
    expect(replay.body.error?.code).toBe('AUTH_TOKEN_REUSE_DETECTED');

    // Cookie2 (same family) must now also be rejected
    const familyRevoked = await apiFetch('/auth/refresh', {
      method: 'POST',
      headers: { cookie: cookie2 },
    });
    expect(familyRevoked.status).toBe(401);

    // Fresh login for remaining admin tests
    const freshLogin = await apiFetch<{ accessToken: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: process.env.SEED_ADMIN_EMAIL,
        password: process.env.SEED_ADMIN_PASSWORD,
      }),
    });
    expect(freshLogin.status).toBe(200);
    adminAccessToken = freshLogin.body.data!.accessToken;

    const me = await apiFetch<{ email: string; passwordHash?: string }>('/users/me', {
      headers: { authorization: `Bearer ${adminAccessToken}` },
    });
    expect(me.status).toBe(200);
    expect(me.body.data?.passwordHash).toBeUndefined();
  });

  it('lists public service catalog and seeded 2 crews', async () => {
    const categories = await apiFetch<Array<{ slug: string }>>('/service-categories');
    expect(categories.status).toBe(200);
    expect(categories.body.data!.length).toBeGreaterThanOrEqual(4);

    const services = await apiFetch<
      Array<{ id: string; bufferBeforeMinutes: number; bufferAfterMinutes: number }>
    >('/services?limit=10');
    expect(services.status).toBe(200);
    expect(services.body.data!.length).toBeGreaterThanOrEqual(6);
    expect(services.body.data![0]!.bufferBeforeMinutes).toBe(60);
    expect(services.body.data![0]!.bufferAfterMinutes).toBe(60);
    serviceId = services.body.data![0]!.id;

    const crews = await apiFetch<Array<{ id: string; code: string }>>('/admin/crews', {
      headers: { authorization: `Bearer ${adminAccessToken}` },
    });
    expect(crews.status).toBe(200);
    expect(crews.body.data!.length).toBeGreaterThanOrEqual(2);
    crew1Id = crews.body.data![0]!.id;
    crew2Id = crews.body.data![1]!.id;
  });

  it('enforces mandatory Guest fields, Idempotency-Key, ±1h buffer, and 2-crew Sweep-Line capacity', async () => {
    // 1. Availability check preview: 08:00-10:00 -> blocked 07:00-11:00
    const check = await apiFetch<{
      available: boolean;
      blockedStartAt: string;
      blockedEndAt: string;
      totalCrews: number;
      remainingCrews: number;
    }>('/availability/check', {
      method: 'POST',
      body: JSON.stringify({
        serviceId,
        serviceStartAt: `${TEST_DATE}T08:00:00+07:00`,
        serviceEndAt: `${TEST_DATE}T10:00:00+07:00`,
      }),
    });
    expect(check.status).toBe(200);
    expect(check.body.data?.available).toBe(true);
    expect(check.body.data?.blockedStartAt).toBe(new Date(`${TEST_DATE}T07:00:00+07:00`).toISOString());
    expect(check.body.data?.blockedEndAt).toBe(new Date(`${TEST_DATE}T11:00:00+07:00`).toISOString());
    expect(check.body.data?.totalCrews).toBe(2);

    // 2. Reject missing mandatory fields
    const invalidGuest = await apiFetch('/bookings', {
      method: 'POST',
      headers: { 'idempotency-key': 'itest-invalid-payload-001' },
      body: JSON.stringify({
        serviceId,
        eventType: 'WEDDING',
        serviceStartAt: `${TEST_DATE}T08:00:00+07:00`,
        serviceEndAt: `${TEST_DATE}T10:00:00+07:00`,
        contactName: 'Nguyễn Văn A',
        contactPhone: TEST_PHONE_1,
      }),
    });
    expect(invalidGuest.status).toBe(400);
    expect(invalidGuest.body.error?.code).toBe('VALIDATION_ERROR');

    // 3. Reject missing Idempotency-Key
    const missingKey = await apiFetch('/bookings', {
      method: 'POST',
      body: JSON.stringify({
        serviceId,
        eventType: 'WEDDING',
        serviceStartAt: `${TEST_DATE}T08:00:00+07:00`,
        serviceEndAt: `${TEST_DATE}T10:00:00+07:00`,
        contactName: 'Nguyễn Văn A',
        contactPhone: TEST_PHONE_1,
        eventLocationAddress: 'Số 123 Đường Láng, Đống Đa, Hà Nội',
        customerNote: 'Cần quay phim phóng sự lễ đón dâu và tiệc cưới buổi sáng',
      }),
    });
    expect(missingKey.status).toBe(400);
    expect(missingKey.body.error?.code).toBe('IDEMPOTENCY_KEY_REQUIRED');

    // 4. Booking #1: 08:00-10:00 (blocked 07:00-11:00)
    const booking1Payload = {
      serviceId,
      eventType: 'WEDDING',
      serviceStartAt: `${TEST_DATE}T08:00:00+07:00`,
      serviceEndAt: `${TEST_DATE}T10:00:00+07:00`,
      contactName: 'Nguyễn Văn An',
      contactPhone: TEST_PHONE_1,
      contactEmail: 'khach1@mediabooking.local',
      eventLocationAddress: 'Số 123 Đường Láng, Đống Đa, Hà Nội',
      customerNote: 'Quay phim chụp ảnh lễ đón dâu lúc 8h sáng, gia đình cần có mặt chuẩn bị trước',
    };
    const b1 = await apiFetch<{
      id: string;
      bookingCode: string;
      status: string;
      blockedStartAt: string;
      blockedEndAt: string;
    }>('/bookings', {
      method: 'POST',
      headers: { 'idempotency-key': 'itest-booking-key-001' },
      body: JSON.stringify(booking1Payload),
    });
    expect(b1.status).toBe(201);
    expect(b1.body.data?.status).toBe('PENDING');
    expect(b1.body.data?.blockedStartAt).toBe(new Date(`${TEST_DATE}T07:00:00+07:00`).toISOString());
    expect(b1.body.data?.blockedEndAt).toBe(new Date(`${TEST_DATE}T11:00:00+07:00`).toISOString());
    booking1Id = b1.body.data!.id;
    booking1Code = b1.body.data!.bookingCode;
    createdBookingIds.push(booking1Id);

    // 5. Idempotent replay with same key returns exact same booking without creating duplicate
    const b1Replay = await apiFetch<{ id: string; bookingCode: string }>('/bookings', {
      method: 'POST',
      headers: { 'idempotency-key': 'itest-booking-key-001' },
      body: JSON.stringify(booking1Payload),
    });
    expect(b1Replay.status).toBe(201);
    expect(b1Replay.headers.get('x-idempotent-replay')).toBe('true');
    expect(b1Replay.body.data?.id).toBe(booking1Id);

    // 6. Booking #2: 09:00-11:00 (blocked 08:00-12:00) -> fills 2nd crew!
    const b2 = await apiFetch<{ id: string }>('/bookings', {
      method: 'POST',
      headers: { 'idempotency-key': 'itest-booking-key-002' },
      body: JSON.stringify({
        serviceId,
        eventType: 'FESTIVAL',
        serviceStartAt: `${TEST_DATE}T09:00:00+07:00`,
        serviceEndAt: `${TEST_DATE}T11:00:00+07:00`,
        contactName: 'Trần Thị Bình',
        contactPhone: TEST_PHONE_2,
        eventLocationAddress: 'Đình làng Cổ Loa, Đông Anh, Hà Nội',
        customerNote: 'Quay chụp khai mạc lễ hội truyền thống và rước kiệu buổi sáng',
      }),
    });
    expect(b2.status).toBe(201);
    booking2Id = b2.body.data!.id;
    createdBookingIds.push(booking2Id);

    // 7. Booking #3 overlapping 08:00-11:00 where 2/2 crews are busy -> MUST return 409!
    const b3 = await apiFetch('/bookings', {
      method: 'POST',
      headers: { 'idempotency-key': 'itest-booking-key-003' },
      body: JSON.stringify({
        serviceId,
        eventType: 'FUNERAL',
        serviceStartAt: `${TEST_DATE}T09:30:00+07:00`,
        serviceEndAt: `${TEST_DATE}T10:30:00+07:00`,
        contactName: 'Lê Văn Cường',
        contactPhone: TEST_PHONE_3,
        eventLocationAddress: 'Nhà tang lễ số 5 Trần Thánh Tông, Hà Nội',
        customerNote: 'Cần quay phim chụp ảnh lễ viếng tang lễ trang nghiêm',
      }),
    });
    expect(b3.status).toBe(409);
    expect(b3.body.error?.code).toBe('BOOKING_SLOT_UNAVAILABLE');

    // 8. Booking #4 touching boundary 12:00-14:00 (blocked 11:00-15:00) -> MUST succeed (1 crew frees at 11:00)!
    const b4 = await apiFetch<{ id: string }>('/bookings', {
      method: 'POST',
      headers: { 'idempotency-key': 'itest-booking-key-004' },
      body: JSON.stringify({
        serviceId,
        eventType: 'CORPORATE',
        serviceStartAt: `${TEST_DATE}T12:00:00+07:00`,
        serviceEndAt: `${TEST_DATE}T14:00:00+07:00`,
        contactName: 'Phạm Minh Đức',
        contactPhone: TEST_PHONE_4,
        eventLocationAddress: 'Tầng 5 Tòa nhà ABC, Cầu Giấy, Hà Nội',
        customerNote: 'Quay chụp khai trương văn phòng công ty buổi trưa và đầu giờ chiều',
      }),
    });
    expect(b4.status).toBe(201);
    createdBookingIds.push(b4.body.data!.id);

    // 9. Public Day Timeline merges [08:00-11:00] (B1+B2) & [11:00-12:00] (B2+B4) into [08:00-12:00] fully booked without leaking customer PII
    const dayTimeline = await apiFetch<{
      status: string;
      segments: Array<{ startAt: string; endAt: string; isFullyBooked: boolean; busyCrews: number }>;
    }>(`/availability/day?date=${TEST_DATE}`);
    expect(dayTimeline.status).toBe(200);
    expect(dayTimeline.body.data?.status).toBe('LIMITED');
    const serialized = JSON.stringify(dayTimeline.body.data);
    expect(serialized).not.toContain('Nguyễn Văn An');
    expect(serialized).not.toContain(TEST_PHONE_1);
    expect(
      dayTimeline.body.data?.segments.some(
        (seg) =>
          seg.startAt === new Date(`${TEST_DATE}T08:00:00+07:00`).toISOString() &&
          seg.endAt === new Date(`${TEST_DATE}T12:00:00+07:00`).toISOString() &&
          seg.isFullyBooked === true &&
          seg.busyCrews === 2,
      ),
    ).toBe(true);
  });

  it('verifies Guest booking lookup privacy and Admin verification with crew conflict check', async () => {
    // Admin confirms Booking #1 with Ekip 1 and an internal CSKH note
    const confirm1 = await apiFetch<{
      status: string;
      verifiedAt: string | null;
      assignedCrew: { id: string } | null;
      adminInternalNote: string | null;
    }>(`/admin/bookings/${booking1Id}/status`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${adminAccessToken}` },
      body: JSON.stringify({
        status: 'CONFIRMED',
        assignedCrewId: crew1Id,
        reason: 'CSKH đã gọi điện xác minh thông tin gia đình',
        adminInternalNote: 'Khách yêu cầu có mặt sớm, nội bộ CSKH ghi chú bảo mật',
      }),
    });
    expect(confirm1.status).toBe(200);
    expect(confirm1.body.data?.status).toBe('CONFIRMED');
    expect(confirm1.body.data?.verifiedAt).toBeTruthy();
    expect(confirm1.body.data?.assignedCrew?.id).toBe(crew1Id);

    // Guest lookup returns confirmed status & history, and MUST NOT leak adminInternalNote!
    const lookup = await apiFetch<{
      bookingCode: string;
      status: string;
      adminInternalNote?: string;
      statusHistory: Array<{ toStatus: string }>;
    }>('/bookings/lookup', {
      method: 'POST',
      body: JSON.stringify({
        bookingCode: booking1Code,
        contactPhone: TEST_PHONE_1,
      }),
    });
    expect(lookup.status).toBe(200);
    expect(lookup.body.data?.status).toBe('CONFIRMED');
    expect(lookup.body.data?.adminInternalNote).toBeUndefined();
    expect(lookup.body.data?.statusHistory.map((h) => h.toStatus)).toEqual([
      'PENDING',
      'CONFIRMED',
    ]);

    // Admin tries assigning SAME Ekip 1 to overlapping Booking #2 -> 409 BOOKING_CREW_CONFLICT!
    const conflictAssign = await apiFetch(`/admin/bookings/${booking2Id}/status`, {
      method: 'PATCH',
      headers: { authorization: `Bearer ${adminAccessToken}` },
      body: JSON.stringify({
        status: 'CONFIRMED',
        assignedCrewId: crew1Id,
      }),
    });
    expect(conflictAssign.status).toBe(409);
    expect(conflictAssign.body.error?.code).toBe('BOOKING_CREW_CONFLICT');

    // Admin assigns Ekip 2 to Booking #2 -> 200 OK!
    const confirm2 = await apiFetch<{ status: string; assignedCrew: { id: string } | null }>(
      `/admin/bookings/${booking2Id}/status`,
      {
        method: 'PATCH',
        headers: { authorization: `Bearer ${adminAccessToken}` },
        body: JSON.stringify({
          status: 'CONFIRMED',
          assignedCrewId: crew2Id,
          reason: 'Đã xác minh qua điện thoại và điều phối Ekip 2',
        }),
      },
    );
    expect(confirm2.status).toBe(200);
    expect(confirm2.body.data?.assignedCrew?.id).toBe(crew2Id);
  });

  it('records deposit and full payment by hand, persists it, and guards against stale screens', async () => {
    type PaymentView = { status: string; paymentStatus: string; depositAmountVnd: number };
    const auth = { authorization: `Bearer ${adminAccessToken}` };
    const patchPayment = (id: string, expectedPaymentStatus: string, paymentStatus: string) =>
      apiFetch<PaymentView>(`/admin/bookings/${id}/payment`, {
        method: 'PATCH',
        headers: auth,
        body: JSON.stringify({ paymentStatus, expectedPaymentStatus }),
      });
    const reload = async (id: string) =>
      (await apiFetch<PaymentView>(`/admin/bookings/${id}`, { headers: auth })).body.data!;

    const unauthenticated = await apiFetch(`/admin/bookings/${booking1Id}/payment`, {
      method: 'PATCH',
      body: JSON.stringify({ paymentStatus: 'PAID', expectedPaymentStatus: 'UNPAID' }),
    });
    expect(unauthenticated.status).toBe(401);

    await prisma.booking.update({
      where: { id: booking1Id },
      data: { depositAmountVnd: BigInt(1_950_000) },
    });
    const before = await reload(booking1Id);
    expect(before.paymentStatus).toBe('UNPAID');

    const deposit = await patchPayment(booking1Id, 'UNPAID', 'DEPOSIT_PAID');
    expect(deposit.status).toBe(200);
    expect(deposit.body.data?.paymentStatus).toBe('DEPOSIT_PAID');
    expect(await reload(booking1Id)).toMatchObject({
      paymentStatus: 'DEPOSIT_PAID',
      status: before.status,
    });

    const paid = await patchPayment(booking1Id, 'DEPOSIT_PAID', 'PAID');
    expect(paid.status).toBe(200);
    expect((await reload(booking1Id)).paymentStatus).toBe('PAID');

    // A screen still showing UNPAID must not downgrade PAID to DEPOSIT_PAID
    const stale = await patchPayment(booking1Id, 'UNPAID', 'DEPOSIT_PAID');
    expect(stale.status).toBe(409);
    expect(stale.body.error?.code).toBe('BOOKING_PAYMENT_CONFLICT');
    expect((await reload(booking1Id)).paymentStatus).toBe('PAID');

    const correction = await patchPayment(booking1Id, 'PAID', 'UNPAID');
    expect(correction.status).toBe(200);
    expect((await reload(booking1Id)).paymentStatus).toBe('UNPAID');

    const invalid = await patchPayment(booking1Id, 'UNPAID', 'REFUNDED');
    expect(invalid.status).toBe(400);

    // Booking without a deposit cannot be marked as deposit paid
    await prisma.booking.update({
      where: { id: booking2Id },
      data: { depositAmountVnd: BigInt(0) },
    });
    const noDeposit = await patchPayment(booking2Id, 'UNPAID', 'DEPOSIT_PAID');
    expect(noDeposit.status).toBe(400);
    expect(noDeposit.body.error?.code).toBe('BOOKING_INVALID_PAYMENT_TRANSITION');

    const audits = await prisma.auditLog.findMany({
      where: { entityId: booking1Id, action: 'BOOKING_PAYMENT_UPDATED' },
    });
    expect(audits).toHaveLength(3);
    expect(audits.every((entry) => entry.actorId !== null)).toBe(true);
  });

  it('reschedules a booking while still preventing double-booking', async () => {
    interface Rescheduled {
      serviceStartAt: string;
      blockedStartAt: string;
      blockedEndAt: string;
      assignedCrew: { id: string } | null;
    }
    const at = (hhmm: string) => `${TEST_DATE}T${hhmm}:00+07:00`;
    const reschedule = (id: string, start: string, end: string, assignedCrewId?: string) =>
      apiFetch<Rescheduled>(`/admin/bookings/${id}`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${adminAccessToken}` },
        body: JSON.stringify({
          serviceStartAt: at(start),
          serviceEndAt: at(end),
          ...(assignedCrewId ? { assignedCrewId } : {}),
        }),
      });
    const booking4Id = createdBookingIds[2]!;

    // Both crews are busy 08:00-11:00 -> booking #4 cannot move there and must keep its old time
    const full = await reschedule(booking4Id, '09:00', '10:00');
    expect(full.status).toBe(409);
    expect(full.body.error?.code).toBe('BOOKING_SLOT_UNAVAILABLE');
    const unchanged = await apiFetch<Rescheduled>(`/admin/bookings/${booking4Id}`, {
      headers: { authorization: `Bearer ${adminAccessToken}` },
    });
    expect(unchanged.body.data?.serviceStartAt).toBe(new Date(at('12:00')).toISOString());

    // A booking must not conflict with its own old slot, and the ±1h hold moves with it
    const nudged = await reschedule(booking1Id, '07:30', '09:30');
    expect(nudged.status).toBe(200);
    expect(nudged.body.data?.blockedStartAt).toBe(new Date(at('06:30')).toISOString());
    expect(nudged.body.data?.blockedEndAt).toBe(new Date(at('10:30')).toISOString());

    // Ekip 2 is on booking #2 (held 08:00-12:00)
    const crewBusy = await reschedule(booking1Id, '07:00', '09:00', crew2Id);
    expect(crewBusy.status).toBe(409);
    expect(crewBusy.body.error?.code).toBe('BOOKING_CREW_CONFLICT');

    // Time and crew can change together
    const moved = await reschedule(booking1Id, '16:00', '18:00', crew2Id);
    expect(moved.status).toBe(200);
    expect(moved.body.data?.assignedCrew?.id).toBe(crew2Id);

    const outsideHours = await reschedule(booking1Id, '22:30', '23:30');
    expect(outsideHours.status).toBe(400);
    expect(outsideHours.body.error?.code).toBe('BOOKING_OUTSIDE_OPERATING_HOURS');

    // Only one crew is left next to booking #2: two simultaneous moves -> exactly one wins
    const race = await Promise.all([
      reschedule(booking1Id, '09:30', '10:30', crew1Id),
      reschedule(booking4Id, '09:30', '10:30'),
    ]);
    expect(race.map((r) => r.status).sort()).toEqual([200, 409]);
  });

  it('refuses a booking when no single crew is free for the whole window', async () => {
    const at = (hhmm: string) => new Date(`${TEST_DATE}T${hhmm}:00+07:00`);
    await prisma.booking.deleteMany({ where: { id: { in: createdBookingIds } } });
    const admin = await prisma.user.findFirstOrThrow({ where: { deletedAt: null } });
    const blockIds = [randomUUID(), randomUUID()];
    const check = (start: string, end: string) =>
      apiFetch<{ available: boolean; remainingCrews: number }>('/availability/check', {
        method: 'POST',
        body: JSON.stringify({
          serviceId,
          serviceStartAt: at(start).toISOString(),
          serviceEndAt: at(end).toISOString(),
        }),
      });

    try {
      await prisma.calendarBlock.createMany({
        data: [
          { crewId: crew1Id, startAt: at('08:00'), endAt: at('10:00') },
          { crewId: crew2Id, startAt: at('12:00'), endAt: at('14:00') },
        ].map((b, i) => ({ ...b, id: blockIds[i]!, reason: 'itest', createdBy: admin.id })),
      });

      // Held 09:00-13:00: crew 1 is missing at the start, crew 2 at the end
      const gap = await check('10:00', '12:00');
      expect(gap.body.data).toMatchObject({ available: false, remainingCrews: 0 });
      // Held 10:00-13:00: crew 1 is free throughout
      const fits = await check('11:00', '12:00');
      expect(fits.body.data).toMatchObject({ available: true, remainingCrews: 1 });
    } finally {
      await prisma.calendarBlock.deleteMany({ where: { id: { in: blockIds } } });
    }
  });

  it('creates one booking when the same request is sent several times at once', async () => {
    await prisma.booking.deleteMany({ where: { id: { in: createdBookingIds } } });
    const rateKeys = await redis.keys('ratelimit:guest-booking:*');
    if (rateKeys.length > 0) await redis.del(...rateKeys);

    const payload = {
      serviceId,
      eventType: 'WEDDING',
      serviceStartAt: `${TEST_DATE}T08:00:00+07:00`,
      serviceEndAt: `${TEST_DATE}T10:00:00+07:00`,
      contactName: 'Khách Bấm Nhiều Lần',
      contactPhone: TEST_PHONE_1,
      eventLocationAddress: 'Số 123 Đường Láng, Đống Đa, Hà Nội',
      customerNote: 'Quay phim lễ đón dâu, mạng chập chờn nên gửi lại',
    };
    const send = (body: object) =>
      apiFetch<{ id: string }>('/bookings', {
        method: 'POST',
        headers: { 'idempotency-key': 'itest-concurrent-key-001' },
        body: JSON.stringify(body),
      });

    // A rejected request must not use up its key
    expect((await send({ ...payload, contactName: '' })).status).toBe(400);

    const results = await Promise.all(Array.from({ length: 4 }, () => send(payload)));
    expect(results.map((r) => r.status)).toEqual([201, 201, 201, 201]);
    const ids = new Set(results.map((r) => r.body.data!.id));
    expect(ids.size).toBe(1);
    expect(await prisma.booking.count({ where: { contactName: payload.contactName } })).toBe(1);
    expect((await send({ ...payload, contactName: 'Người khác' })).status).toBe(409);
    [booking1Id] = [...ids] as [string];
  });

  it('does not let two staff members overwrite each other', async () => {
    type View = { status: string; updatedAt: string; adminInternalNote: string | null };
    const patch = (path: string, body: object) =>
      apiFetch<View>(`/admin/bookings/${booking1Id}${path}`, {
        method: 'PATCH',
        headers: { authorization: `Bearer ${adminAccessToken}` },
        body: JSON.stringify(body),
      });
    const reload = async () =>
      (
        await apiFetch<View>(`/admin/bookings/${booking1Id}`, {
          headers: { authorization: `Bearer ${adminAccessToken}` },
        })
      ).body.data!;

    const opened = await reload();
    const saved = await patch('', {
      adminInternalNote: 'Ghi chú của A',
      expectedUpdatedAt: opened.updatedAt,
    });
    expect(saved.status).toBe(200);

    // B still has the old screen open
    for (const [path, body] of [
      ['', { adminInternalNote: null }],
      ['/status', { status: 'CONFIRMED', assignedCrewId: null }],
      ['/payment', { paymentStatus: 'PAID', expectedPaymentStatus: 'UNPAID' }],
    ] as const) {
      const stale = await patch(path, { ...body, expectedUpdatedAt: opened.updatedAt });
      expect(stale.status).toBe(409);
      expect(stale.body.error?.code).toBe('BOOKING_STALE');
    }
    expect(await reload()).toMatchObject({ status: 'PENDING', adminInternalNote: 'Ghi chú của A' });

    // Even without the screen version, opposite decisions at the same moment cannot both succeed
    const race = await Promise.all([
      patch('/status', { status: 'CONFIRMED' }),
      patch('/status', { status: 'REJECTED' }),
    ]);
    expect(race.map((r) => r.status).sort()).toEqual([200, 400]);
    const history = await prisma.bookingStatusHistory.count({ where: { bookingId: booking1Id } });
    expect(history).toBe(2);
  });

  it('edits a service and publishes the new price, description and image', async () => {
    const authHeaders = { authorization: `Bearer ${adminAccessToken}` };
    const categories = await apiFetch<Array<{ id: string }>>('/admin/service-categories', {
      headers: authHeaders,
    });
    const created = await apiFetch<{ id: string; slug: string }>('/admin/services', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        categoryId: categories.body.data![0]!.id,
        name: `Gói kiểm thử ${Date.now()}`,
        shortDescription: 'Mô tả ngắn ban đầu',
        description: 'Mô tả chi tiết ban đầu của gói',
        eventTypes: ['WEDDING', 'FESTIVAL'],
        basePriceVnd: 1000000,
        deliverables: ['Video 4K'],
      }),
    });
    expect(created.status).toBe(201);
    const { id, slug } = created.body.data!;

    try {
      const updated = await apiFetch(`/admin/services/${id}`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({
          basePriceVnd: 1250000,
          description: 'Mô tả chi tiết đã được sửa',
          thumbnailUrl: 'https://example.com/anh.jpg',
        }),
      });
      expect(updated.status).toBe(200);

      const published = await apiFetch(`/services/${slug}`);
      expect(published.body.data).toMatchObject({
        basePriceVnd: 1250000,
        description: 'Mô tả chi tiết đã được sửa',
        thumbnailUrl: 'https://example.com/anh.jpg',
        shortDescription: 'Mô tả ngắn ban đầu',
        eventTypes: ['WEDDING', 'FESTIVAL'],
        deliverables: ['Video 4K'],
      });

      const badImage = await apiFetch(`/admin/services/${id}`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ thumbnailUrl: 'anh.jpg' }),
      });
      expect(badImage.status).toBe(400);
    } finally {
      await prisma.service.delete({ where: { id } });
    }
  });
});
