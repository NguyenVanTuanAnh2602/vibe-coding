import { Inject, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { EVENT_TYPE_LABELS_VI } from '@media-booking/shared';
import { formatVnDateTimeDisplay } from '../../common/utils/time.util';
import { AppConfigService } from '../../config/config.module';
import { EMAIL_PORT, type EmailPort } from '../../infrastructure/mail/email.port';
import {
  AUTH_EVENTS,
  type AdminUserInvitedEvent,
  type PasswordResetRequestedEvent,
} from '../auth/events/auth.events';
import {
  BOOKING_EVENTS,
  type BookingCreatedEvent,
  type BookingStatusChangedEvent,
} from '../bookings/events/booking.events';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(amount) + ' VNĐ';
}

@Injectable()
export class NotificationsListener {
  private readonly logger = new Logger(NotificationsListener.name);

  constructor(
    @Inject(EMAIL_PORT) private readonly emailPort: EmailPort,
    private readonly config: AppConfigService,
  ) {}

  @OnEvent(AUTH_EVENTS.PASSWORD_RESET_REQUESTED)
  async handlePasswordResetRequested(event: PasswordResetRequestedEvent): Promise<void> {
    const appUrl = this.config.get('NEXT_PUBLIC_APP_URL');
    const resetLink = `${appUrl}/reset-password?token=${encodeURIComponent(event.rawToken)}`;

    await this.safeSend({
      to: event.email,
      subject: '[Media Booking] Yêu cầu đặt lại mật khẩu',
      text: `Xin chào ${event.fullName},\n\nVui lòng truy cập đường dẫn sau để đặt lại mật khẩu (hết hạn sau ${event.expiresInMinutes} phút):\n${resetLink}\n\nNếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email.`,
      html: `<p>Xin chào <strong>${escapeHtml(event.fullName)}</strong>,</p>
        <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản quản trị của bạn.</p>
        <p><a href="${escapeHtml(resetLink)}">Nhấn vào đây để đặt lại mật khẩu</a> (hiệu lực trong ${event.expiresInMinutes} phút).</p>
        <p>Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email này.</p>`,
    });
  }

  @OnEvent(AUTH_EVENTS.ADMIN_USER_INVITED)
  async handleAdminUserInvited(event: AdminUserInvitedEvent): Promise<void> {
    const appUrl = this.config.get('NEXT_PUBLIC_APP_URL');
    const setupLink = `${appUrl}/reset-password?token=${encodeURIComponent(event.rawSetupToken)}`;

    await this.safeSend({
      to: event.email,
      subject: '[Media Booking] Mời kích hoạt tài khoản Quản trị / CSKH',
      text: `Xin chào ${event.fullName},\n\nBạn vừa được tạo tài khoản Quản trị/CSKH. Vui lòng thiết lập mật khẩu tại:\n${setupLink}\n(Hiệu lực ${event.expiresInMinutes} phút).`,
      html: `<p>Xin chào <strong>${escapeHtml(event.fullName)}</strong>,</p>
        <p>Tài khoản Quản trị / CSKH của bạn đã được khởi tạo.</p>
        <p><a href="${escapeHtml(setupLink)}">Thiết lập mật khẩu ngay</a> (hiệu lực ${event.expiresInMinutes} phút).</p>`,
    });
  }

  @OnEvent(BOOKING_EVENTS.CREATED)
  async handleBookingCreated(event: BookingCreatedEvent): Promise<void> {
    const cskhEmail = this.config.get('CSKH_NOTIFICATION_EMAIL');
    const eventTypeLabel = EVENT_TYPE_LABELS_VI[event.eventType] ?? event.eventType;
    const serviceWindow = `${formatVnDateTimeDisplay(event.serviceStartAt)} → ${formatVnDateTimeDisplay(event.serviceEndAt)}`;
    const blockedWindow = `${formatVnDateTimeDisplay(event.blockedStartAt)} → ${formatVnDateTimeDisplay(event.blockedEndAt)}`;

    // 1. Notify CSKH immediately for phone verification
    await this.safeSend({
      to: cskhEmail,
      subject: `[Đơn mới ${event.bookingCode}] ${event.contactName} - ${event.contactPhone}`,
      text: [
        `Có yêu cầu đặt lịch mới cần CSKH gọi điện xác minh:`,
        `- Mã đơn: ${event.bookingCode}`,
        `- Khách hàng: ${event.contactName} (${event.contactPhone})`,
        `- Dịch vụ: ${event.serviceName} (${eventTypeLabel})`,
        `- Thời gian sự kiện: ${serviceWindow}`,
        `- Khung giữ lịch ekip (±1h di chuyển): ${blockedWindow}`,
        `- Địa chỉ: ${event.eventLocationAddress}`,
        `- Giá tham khảo: ${formatVnd(event.quotedPriceVnd)}`,
        `- Mô tả yêu cầu: ${event.customerNote}`,
      ].join('\n'),
      html: `<h3>Yêu cầu đặt lịch mới cần gọi xác minh</h3>
        <ul>
          <li><strong>Mã đơn:</strong> ${escapeHtml(event.bookingCode)}</li>
          <li><strong>Khách hàng:</strong> ${escapeHtml(event.contactName)} — <strong>${escapeHtml(event.contactPhone)}</strong></li>
          <li><strong>Dịch vụ:</strong> ${escapeHtml(event.serviceName)} (${escapeHtml(eventTypeLabel)})</li>
          <li><strong>Thời gian làm việc thực tế:</strong> ${escapeHtml(serviceWindow)}</li>
          <li><strong>Khung giữ lịch ekip (±1h):</strong> ${escapeHtml(blockedWindow)}</li>
          <li><strong>Địa chỉ tổ chức:</strong> ${escapeHtml(event.eventLocationAddress)}</li>
          <li><strong>Giá tham khảo:</strong> ${escapeHtml(formatVnd(event.quotedPriceVnd))}</li>
          <li><strong>Mô tả yêu cầu:</strong> ${escapeHtml(event.customerNote)}</li>
        </ul>`,
    });

    // 2. Send acknowledgment to customer if email provided
    if (event.contactEmail) {
      const appUrl = this.config.get('NEXT_PUBLIC_APP_URL');
      await this.safeSend({
        to: event.contactEmail,
        subject: `[Xác nhận tiếp nhận ${event.bookingCode}] Yêu cầu đặt lịch dịch vụ truyền thông`,
        text: `Xin chào ${event.contactName},\n\nChúng tôi đã tiếp nhận yêu cầu đặt lịch ${event.serviceName} (${serviceWindow}).\nMã đơn của bạn: ${event.bookingCode}.\nBộ phận CSKH sẽ sớm gọi điện tới số ${event.contactPhone} để xác minh chi tiết.\nTra cứu trạng thái tại: ${appUrl}/booking/lookup`,
        html: `<p>Xin chào <strong>${escapeHtml(event.contactName)}</strong>,</p>
          <p>Chúng tôi đã tiếp nhận yêu cầu đặt lịch <strong>${escapeHtml(event.serviceName)}</strong>.</p>
          <ul>
            <li><strong>Mã đơn:</strong> ${escapeHtml(event.bookingCode)}</li>
            <li><strong>Thời gian sự kiện:</strong> ${escapeHtml(serviceWindow)}</li>
            <li><strong>Địa chỉ:</strong> ${escapeHtml(event.eventLocationAddress)}</li>
          </ul>
          <p>Bộ phận Chăm sóc Khách hàng sẽ gọi điện tới số <strong>${escapeHtml(event.contactPhone)}</strong> để xác minh và chốt lịch trong thời gian sớm nhất.</p>
          <p>Bạn có thể <a href="${escapeHtml(`${appUrl}/booking/lookup`)}">tra cứu trạng thái đơn tại đây</a>.</p>`,
      });
    }
  }

  @OnEvent(BOOKING_EVENTS.STATUS_CHANGED)
  async handleBookingStatusChanged(event: BookingStatusChangedEvent): Promise<void> {
    if (!event.contactEmail) return;

    const statusLabelMap: Record<string, string> = {
      CONFIRMED: 'Đã xác minh & chốt lịch',
      IN_PROGRESS: 'Đang thực hiện',
      COMPLETED: 'Đã hoàn thành',
      CANCELLED: 'Đã hủy',
      REJECTED: 'Không thể tiếp nhận',
    };

    const statusLabel = statusLabelMap[event.toStatus] ?? event.toStatus;
    const serviceWindow = `${formatVnDateTimeDisplay(event.serviceStartAt)} → ${formatVnDateTimeDisplay(event.serviceEndAt)}`;

    await this.safeSend({
      to: event.contactEmail,
      subject: `[Cập nhật đơn ${event.bookingCode}] ${statusLabel}`,
      text: `Xin chào ${event.contactName},\n\nĐơn đặt lịch ${event.bookingCode} (${event.serviceName}, ${serviceWindow}) vừa được cập nhật trạng thái: ${statusLabel}.${event.reason ? `\nGhi chú: ${event.reason}` : ''}`,
      html: `<p>Xin chào <strong>${escapeHtml(event.contactName)}</strong>,</p>
        <p>Đơn đặt lịch <strong>${escapeHtml(event.bookingCode)}</strong> (${escapeHtml(event.serviceName)}) vừa được cập nhật sang trạng thái: <strong>${escapeHtml(statusLabel)}</strong>.</p>
        <p><strong>Thời gian sự kiện:</strong> ${escapeHtml(serviceWindow)}</p>
        ${event.reason ? `<p><strong>Ghi chú:</strong> ${escapeHtml(event.reason)}</p>` : ''}`,
    });
  }

  private async safeSend(payload: Parameters<EmailPort['send']>[0]): Promise<void> {
    try {
      await this.emailPort.send(payload);
    } catch (error) {
      this.logger.warn(
        { err: error, subject: payload.subject },
        'Non-fatal: failed to send notification email',
      );
    }
  }
}
