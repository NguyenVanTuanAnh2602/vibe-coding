import * as argon2 from 'argon2';
import { PrismaClient, UserRole, UserStatus } from '@prisma/client';
import { generateUuidV7 } from '../src/common/utils/uuid.util';

const prisma = new PrismaClient();

async function seedAdmin(): Promise<void> {
  const email = (process.env.SEED_ADMIN_EMAIL ?? 'admin@mediabooking.local').trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD ?? 'Admin@123456!';
  const fullName = process.env.SEED_ADMIN_NAME ?? 'Quản Trị Viên Hệ Thống';
  const phone = process.env.SEED_ADMIN_PHONE ?? '0900000001';

  const existing = await prisma.user.findFirst({
    where: { email, deletedAt: null },
  });

  if (existing) {
    console.log(`[seed] Admin already exists: ${email}`);
    return;
  }

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });

  await prisma.user.create({
    data: {
      id: generateUuidV7(),
      email,
      phone,
      passwordHash,
      fullName,
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
    },
  });

  console.log(`[seed] Created initial admin: ${email}`);
}

async function seedCrews(): Promise<void> {
  const crews = [
    {
      code: 'CREW-01',
      name: 'Ekip 1',
      description: 'Ekip quay phim, chụp ảnh chủ lực (máy quay 4K, máy ảnh full-frame, âm thanh đồng bộ)',
      sortOrder: 1,
    },
    {
      code: 'CREW-02',
      name: 'Ekip 2',
      description: 'Ekip quay phim, chụp ảnh & flycam sự kiện (hỗ trợ đám hỷ, đám hiếu, lễ hội)',
      sortOrder: 2,
    },
  ];

  for (const crew of crews) {
    await prisma.crew.upsert({
      where: { code: crew.code },
      update: {
        name: crew.name,
        description: crew.description,
        sortOrder: crew.sortOrder,
      },
      create: {
        id: generateUuidV7(),
        ...crew,
        isActive: true,
      },
    });
  }

  console.log(`[seed] Ensured ${crews.length} default crews (CREW-01, CREW-02)`);
}

async function seedOperatingHours(): Promise<void> {
  for (let dayOfWeek = 0; dayOfWeek <= 6; dayOfWeek += 1) {
    await prisma.operatingHour.upsert({
      where: { dayOfWeek },
      update: {},
      create: {
        id: generateUuidV7(),
        dayOfWeek,
        openTime: '05:00',
        closeTime: '23:00',
        isOpen: true,
      },
    });
  }

  console.log('[seed] Ensured operating hours for all 7 days (05:00 - 23:00)');
}

async function seedCatalog(): Promise<void> {
  const categories = [
    {
      slug: 'dam-hy-cuoi-hoi',
      name: 'Đám hỷ & Cưới hỏi',
      description: 'Dịch vụ quay phim phóng sự cưới, quay truyền thống và chụp ảnh lễ ăn hỏi, lễ cưới trọn gói.',
      icon: 'heart',
      sortOrder: 1,
    },
    {
      slug: 'dam-hieu-tang-le',
      name: 'Đám hiếu & Tang lễ',
      description: 'Dịch vụ quay phim, chụp ảnh tang lễ trang nghiêm, kín đáo, bàn giao nhanh cho gia đình.',
      icon: 'flower',
      sortOrder: 2,
    },
    {
      slug: 'le-hoi-van-hoa',
      name: 'Lễ hội & Văn hóa',
      description: 'Quay chụp lễ hội truyền thống, hội làng, khai mạc sự kiện cộng đồng kết hợp flycam.',
      icon: 'sparkles',
      sortOrder: 3,
    },
    {
      slug: 'su-kien-doanh-nghiep',
      name: 'Sự kiện & Doanh nghiệp',
      description: 'Quay chụp khai trương, hội nghị, tiệc tất niên và livestream sự kiện đa góc máy.',
      icon: 'briefcase',
      sortOrder: 4,
    },
  ];

  const categoryMap = new Map<string, string>();
  for (const cat of categories) {
    const record = await prisma.serviceCategory.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        icon: cat.icon,
        sortOrder: cat.sortOrder,
      },
      create: {
        id: generateUuidV7(),
        ...cat,
        isActive: true,
      },
    });
    categoryMap.set(cat.slug, record.id);
  }

  const services = [
    {
      categorySlug: 'dam-hy-cuoi-hoi',
      slug: 'combo-quay-chup-phong-su-cuoi',
      name: 'Combo Quay & Chụp Phóng Sự Cưới',
      shortDescription: 'Ghi lại trọn vẹn cảm xúc lễ gia tiên và tiệc cưới với 1 máy quay 4K + 1 máy ảnh chuyên nghiệp.',
      description:
        'Gói dịch vụ phù hợp cho lễ ăn hỏi, lễ đón dâu và tiệc cưới. Ekip có mặt sớm 1 giờ để khảo sát ánh sáng, âm thanh và sắp xếp thiết bị, đảm bảo không bỏ lỡ bất kỳ khoảnh khắc quan trọng nào.',
      eventTypes: ['WEDDING'],
      basePriceVnd: BigInt(6500000),
      depositPercent: 30,
      defaultDurationMinutes: 240,
      bufferBeforeMinutes: 60,
      bufferAfterMinutes: 60,
      deliverables: [
        '1 Video Highlight phóng sự 4K (3 - 5 phút)',
        '1 Video truyền thống đầy đủ nghi lễ Full HD',
        '300+ ảnh chỉnh màu chuyên nghiệp bàn giao qua Google Drive',
      ],
      sortOrder: 1,
    },
    {
      categorySlug: 'dam-hy-cuoi-hoi',
      slug: 'chup-anh-le-an-hoi-truyen-thong',
      name: 'Chụp Ảnh Lễ Ăn Hỏi & Đón Dâu Truyền Thống',
      shortDescription: 'Gói chụp ảnh truyền thống sắc nét, đầy đủ hình gia đình và nghi thức.',
      description:
        'Tập trung ghi lại trọn vẹn nghi thức ăn hỏi, đón dâu và ảnh lưu niệm cùng người thân hai họ. Phù hợp với lễ gọn trong buổi sáng hoặc buổi chiều.',
      eventTypes: ['WEDDING'],
      basePriceVnd: BigInt(2800000),
      depositPercent: 20,
      defaultDurationMinutes: 180,
      bufferBeforeMinutes: 60,
      bufferAfterMinutes: 60,
      deliverables: [
        'Toàn bộ ảnh gốc chất lượng cao',
        '150+ ảnh chọn lọc chỉnh sáng & màu chuẩn in ấn',
        'Hỗ trợ thiết kế file in album theo yêu cầu',
      ],
      sortOrder: 2,
    },
    {
      categorySlug: 'dam-hieu-tang-le',
      slug: 'quay-chup-tang-le-trang-nghiem',
      name: 'Quay Phim & Chụp Ảnh Tang Lễ Trang Nghiêm',
      shortDescription: 'Ekip tác nghiệp kín đáo, tôn nghiêm, ghi lại lễ viếng, lễ truy điệu và lễ an táng.',
      description:
        'Dịch vụ chuyên biệt cho đám hiếu với tác phong nghiêm túc, trang phục chỉnh tề, di chuyển nhẹ nhàng không ảnh hưởng nghi lễ gia đình. Hỗ trợ bàn giao file gấp cho người thân ở xa.',
      eventTypes: ['FUNERAL'],
      basePriceVnd: BigInt(3500000),
      depositPercent: 0,
      defaultDurationMinutes: 240,
      bufferBeforeMinutes: 60,
      bufferAfterMinutes: 60,
      deliverables: [
        '1 Video tư liệu tang lễ dựng gọn gàng, âm thanh rõ ràng',
        'Toàn bộ ảnh lễ viếng & nghi thức chỉnh sáng trang trọng',
        'Bàn giao bản xem online trong vòng 24 - 48 giờ',
      ],
      sortOrder: 3,
    },
    {
      categorySlug: 'le-hoi-van-hoa',
      slug: 'quay-chup-le-hoi-kem-flycam',
      name: 'Quay Chụp Lễ Hội & Flycam Toàn Cảnh',
      shortDescription: 'Ghi hình mặt đất 4K kết hợp flycam góc rộng cho lễ hội truyền thống, rước kiệu, hội làng.',
      description:
        'Bắt trọn không khí sôi động, quy mô đoàn rước và khung cảnh toàn khu vực lễ hội từ trên cao bằng flycam chuyên dụng, kết hợp quay phỏng vấn và ảnh tư liệu truyền thông.',
      eventTypes: ['FESTIVAL', 'OTHER'],
      basePriceVnd: BigInt(7500000),
      depositPercent: 30,
      defaultDurationMinutes: 240,
      bufferBeforeMinutes: 60,
      bufferAfterMinutes: 60,
      deliverables: [
        '1 Video recap lễ hội 4K kết hợp cảnh flycam (4 - 6 phút)',
        '200+ ảnh sự kiện chất lượng cao đăng báo & mạng xã hội',
        'Toàn bộ footage gốc lưu trữ theo yêu cầu',
      ],
      sortOrder: 4,
    },
    {
      categorySlug: 'su-kien-doanh-nghiep',
      slug: 'quay-chup-khai-truong-hoi-nghi',
      name: 'Quay Phim & Chụp Ảnh Khai Trương / Hội Nghị',
      shortDescription: 'Gói truyền thông chuyên nghiệp cho lễ khai trương, khánh thành, hội thảo doanh nghiệp.',
      description:
        'Đáp ứng tiêu chuẩn hình ảnh thương hiệu cho doanh nghiệp: chụp ảnh backdrop, cắt băng khánh thành, diễn giả, khách mời và dựng video recap nhanh để đăng truyền thông ngay sau sự kiện.',
      eventTypes: ['CORPORATE', 'OTHER'],
      basePriceVnd: BigInt(5200000),
      depositPercent: 30,
      defaultDurationMinutes: 180,
      bufferBeforeMinutes: 60,
      bufferAfterMinutes: 60,
      deliverables: [
        '1 Video Highlight khai trương / sự kiện (2 - 3 phút)',
        '20 ảnh gửi nhanh trong ngày để đăng fanpage / báo chí',
        '200+ ảnh hoàn thiện chỉnh màu sau 48 giờ',
      ],
      sortOrder: 5,
    },
    {
      categorySlug: 'su-kien-doanh-nghiep',
      slug: 'livestream-su-kien-da-goc-may',
      name: 'Livestream Sự Kiện Đa Góc Máy (Facebook / YouTube)',
      shortDescription: 'Phát trực tiếp ổn định Full HD với bàn trộn hình, âm thanh sạch, chèn logo và tiêu đề.',
      description:
        'Phù hợp cho lễ cưới có người thân ở xa, lễ hội cộng đồng hoặc hội thảo doanh nghiệp cần phát trực tiếp sắc nét lên Facebook, YouTube với 2 góc máy chuyển cảnh chuyên nghiệp.',
      eventTypes: ['CORPORATE', 'WEDDING', 'FESTIVAL', 'OTHER'],
      basePriceVnd: BigInt(6000000),
      depositPercent: 30,
      defaultDurationMinutes: 180,
      bufferBeforeMinutes: 60,
      bufferAfterMinutes: 60,
      deliverables: [
        'Phát trực tiếp ổn định 1080p với 2 góc máy + bàn trộn hình',
        'Chèn khung logo, hạ đề tên chương trình theo bộ nhận diện',
        'Bàn giao file ghi hình toàn bộ buổi livestream',
      ],
      sortOrder: 6,
    },
  ];

  for (const svc of services) {
    const categoryId = categoryMap.get(svc.categorySlug);
    if (!categoryId) {
      throw new Error(`Missing category for slug ${svc.categorySlug}`);
    }
    const { categorySlug: _ignored, ...data } = svc;
    await prisma.service.upsert({
      where: { slug: svc.slug },
      update: {
        categoryId,
        ...data,
      },
      create: {
        id: generateUuidV7(),
        categoryId,
        ...data,
        isActive: true,
      },
    });
  }

  console.log(`[seed] Ensured ${categories.length} categories and ${services.length} services`);
}

async function main(): Promise<void> {
  await seedAdmin();
  await seedCrews();
  await seedOperatingHours();
  await seedCatalog();
  console.log('[seed] Database seed completed successfully.');
}

main()
  .catch((err: unknown) => {
    console.error('[seed] Failed to seed database:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
