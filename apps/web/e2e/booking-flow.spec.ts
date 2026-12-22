import { expect, test } from '@playwright/test';

/**
 * End-to-End Browser Flow:
 * 1. Guest visits /booking, sees Solar + Lunar calendar & ±1h buffer preview
 * 2. Guest submits booking with mandatory fields (Name, Phone, Address, Requirement Note)
 * 3. Guest copies bookingCode and checks status on /booking/lookup
 * 4. Admin logs in at /login and sees the new PENDING booking in /admin/bookings
 *
 * Prerequisite: Run `pnpm infra:up` and `pnpm dev` before executing `pnpm --filter @media-booking/web test:e2e`.
 */
test.describe('Guest Booking -> Lookup -> Admin Verification E2E', () => {
  test('completes full booking lifecycle on desktop & mobile', async ({ page }) => {
    const phone = '0918887766';
    const guestName = 'Nguyễn E2E Test';

    // 1. Open Booking Page
    await page.goto('/booking');
    await expect(
      page.getByRole('heading', { name: /Xem Lịch & Đặt Lịch Dịch Vụ/i }),
    ).toBeVisible();

    // Verify Solar + Lunar calendar subtitle & ±1h buffer preview are rendered
    await expect(page.getByText(/Âm lịch Việt Nam/i)).toBeVisible();
    await expect(page.getByText(/Hệ thống giữ lịch ekip/i)).toBeVisible();

    // 2. Fill mandatory Guest booking fields
    await page.getByLabel(/Họ và tên khách hàng/i).fill(guestName);
    await page.getByLabel(/Số điện thoại/i).fill(phone);
    await page
      .getByLabel(/Địa chỉ tổ chức sự kiện/i)
      .fill('Số 88 Phố Huế, Hai Bà Trưng, Hà Nội');
    await page
      .getByLabel(/Mô tả chi tiết yêu cầu/i)
      .fill('Cần quay phim phóng sự cưới 4K và chụp ảnh đầy đủ lễ gia tiên buổi sáng.');

    await page.getByRole('button', { name: /Gửi yêu cầu đặt lịch/i }).click();

    // 3. Verify success confirmation card & extract bookingCode
    await expect(page.getByText(/Đã tiếp nhận yêu cầu đặt lịch/i)).toBeVisible({
      timeout: 15_000,
    });
    const codeText = await page.locator('p.font-mono').first().innerText();
    expect(codeText).toMatch(/^BK-\d{8}-[A-Z0-9]{4}$/);

    // 4. Lookup booking as Guest
    await page.getByRole('link', { name: /Tra cứu trạng thái đơn/i }).click();
    await expect(page).toHaveURL(/\/booking\/lookup/);
    await expect(page.getByText(codeText)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText(/Chờ CSKH xác minh/i).first()).toBeVisible();

    // 5. Log into Admin Portal & verify booking appears
    await page.goto('/login');
    await page
      .getByLabel(/Email/i)
      .fill(process.env.SEED_ADMIN_EMAIL ?? 'admin@mediabooking.local');
    await page
      .getByLabel(/Mật khẩu/i)
      .fill(process.env.SEED_ADMIN_PASSWORD ?? 'Admin@123456!');
    await page.getByRole('button', { name: /Đăng nhập/i }).click();

    await expect(page).toHaveURL(/\/admin$/, { timeout: 15_000 });
    await page.goto('/admin/bookings');
    await expect(page.getByText(codeText)).toBeVisible({ timeout: 10_000 });
  });
});
