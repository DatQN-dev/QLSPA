const { Client } = require('pg');

async function main() {
  const client = new Client({
    host: 'localhost',
    port: 5432,
    user: 'postgres',
    password: '200504',
    database: 'quanlyspa',
  });

  try {
    await client.connect();
    console.log('✅ Kết nối DB thành công để Seed dữ liệu');

    // 1. Seed KHUYEN_MAI
    const khuyenMaiValues = [
      "('KM001', 'Chào bạn mới', 'PHAN_TRAM', 15.00, 'ALL', 0, '2026-01-01', '2026-12-31', true, 'Giảm 15% cho khách hàng mới', NOW(), NOW())",
      "('KM002', 'Tri ân khách quen', 'PHAN_TRAM', 20.00, 'LOYAL', 3, '2026-04-01', '2026-05-31', true, 'Giảm 20% cho khách đã làm dịch vụ từ 3 lần trở lên', NOW(), NOW())",
      "('KM003', 'Khuyến mãi cuối tuần', 'PHAN_TRAM', 10.00, 'ALL', 0, '2026-04-10', '2026-10-31', true, 'Giảm 10% các dịch vụ cuối tuần', NOW(), NOW())",
      "('KM004', 'Mùa lễ hội rạng rỡ', 'PHAN_TRAM', 25.00, 'ALL', 0, '2026-12-01', '2026-12-31', true, 'Siêu giảm giá 25% dịp Giáng sinh', NOW(), NOW())",
      "('KM005', 'Sinh nhật SpaNew', 'PHAN_TRAM', 30.00, 'LOYAL', 5, '2026-09-01', '2026-09-30', true, 'Tri ân khách VVIP - giảm 30%', NOW(), NOW())"
    ];
    await client.query(`
      INSERT INTO "KHUYEN_MAI" ("MA_KHUYEN_MAI", "TEN_KHUYEN_MAI", "LOAI_GIAM_GIA", "GIA_TRI_GIAM", "LOAI_DOI_TUONG", "SO_LAN_TOI_THIEU", "NGAY_BAT_DAU", "NGAY_KET_THUC", "TRANG_THAI", "MO_TA", "CREATED_AT", "UPDATED_AT")
      VALUES ${khuyenMaiValues.join(', ')}
      ON CONFLICT DO NOTHING;
    `);
    console.log('  ➜ Seed KHUYEN_MAI thành công (5 records)');

    // 2. Seed SU_KIEN
    const suKienValues = [
      "('Ngày hội làm đẹp', 'Chăm sóc da toàn diện', 'Sự kiện trải nghiệm các liệu trình chăm sóc da chuẩn quốc tế hiện đại nhất từ Châu Âu', '', '2026-05-15 08:00:00', '2026-05-15 20:00:00', 'Chi nhánh 1 (Quận 1)', NOW(), NOW())",
      "('Workshop chống lão hóa', 'Bí kíp giữ mãi thanh xuân', 'Lắng nghe các chuyên gia da liễu chia sẻ về cách duy trì sự trẻ trung và ngăn ngừa lão hóa hiệu quả.', '', '2026-06-10 09:00:00', '2026-06-10 12:00:00', 'KS Caravelle', NOW(), NOW())",
      "('Ngày hội tri ân', 'Tiệc VIP cuối năm', 'Đêm tiệc tri ân dành riêng cho các khách hàng thân thiết cùng nhiều phần quà hấp dẫn.', '', '2026-12-25 18:00:00', '2026-12-25 22:00:00', 'Chi nhánh 2 (Quận 3)', NOW(), NOW())",
      "('Ra mắt công nghệ Tái sinh', 'Lifting ProMax', 'Giới thiệu công nghệ máy móc mới Lifting ProMax giúp nâng cơ căng bóng da.', '', '2026-07-20 08:00:00', '2026-07-20 18:00:00', 'Chi nhánh chính', NOW(), NOW())",
      "('Yoga & Wellness', 'Tìm lại cân bằng', 'Sự kiện ngoại khóa kết hợp Spa và Yoga tại không gian xanh.', '', '2026-08-05 06:00:00', '2026-08-05 10:00:00', 'Công viên Tao Đàn', NOW(), NOW())"
    ];
    await client.query(`
      INSERT INTO "SU_KIEN" ("TEN_SU_KIEN", "MO_TA_NGAN", "NOI_DUNG", "ANH_SU_KIEN", "THOI_GIAN_BAT_DAU", "THOI_GIAN_KET_THUC", "DIA_DIEM", "CREATED_AT", "UPDATED_AT")
      VALUES ${suKienValues.join(', ')}
    `);
    console.log('  ➜ Seed SU_KIEN thành công (5 records)');

    // 3. Seed BLOG
    const blogValues = [
      "('BL01', '7 Bước Skincare Buổi Sáng', 'Hướng dẫn skincare nhanh', '<p>Bước 1: Sữa rửa mặt...</p>', '', '7-buoc-skincare-sang', true, NOW(), NOW())",
      "('BL02', 'Làm Thế Nào Để Trị Mụn Ẩn?', 'Cách xử lý mụn ẩn hiệu quả', '<p>Mụn ẩn cần tẩy da chết BHA...</p>', '', 'cach-tri-mun-an', true, NOW(), NOW())",
      "('BL03', 'Tác Hại Của Tia UV', 'Bảo vệ da dưới ánh nắng mặt trời', '<p>Tia UV gây sạm nám...</p>', '', 'tac-hai-tia-uv', true, NOW(), NOW())",
      "('BL04', 'Những Loại Đắp Mặt Nạ Tự Nhiên', 'Mặt nạ tại nhà', '<p>Mật ong nghệ rất tốt...</p>', '', 'mat-na-tu-nhien', true, NOW(), NOW())",
      "('BL05', 'Bí Quyết Massage Thư Giãn', 'Giảm căng thẳng sau ngày làm việc dài', '<p>Sử dụng tinh dầu sả chanh...</p>', '', 'bi-quyet-massage', true, NOW(), NOW())",
      "('BL06', 'Dinh Dưỡng Cho Làn Da Khỏe', 'Thực đơn xanh', '<p>Ăn nhiều rau cải và uống đủ nước...</p>', '', 'dinh-duong-cho-da', true, NOW(), NOW())",
      "('BL07', 'Có Nên Nặn Mụn Không?', 'Giải đáp thắc mắc', '<p>Chỉ nên nặn tại Spa chuẩn Y khoa...</p>', '', 'co-nen-nan-mun', true, NOW(), NOW())",
      "('BL08', 'Cách Chọn Kem Chống Nắng', 'Loại da mụn, da dầu', '<p>Physical hay Chemical...</p>', '', 'cach-chon-kcn', true, NOW(), NOW())",
      "('BL09', 'Phân Biệt Da Khô Và Da Mất Nước', 'Bạn đang gặp tình trạng nào?', '<p>Da khô là thiếu dầu, da mất nước là thiếu nước...</p>', '', 'phan-biet-da-kho', true, NOW(), NOW())",
      "('BL10', 'Review Dịch Vụ Cấy HA', 'Đánh giá chân thực', '<p>Da căng bóng rõ rệt sau 1 tuần...</p>', '', 'review-cay-ha', true, NOW(), NOW())"
    ];
    await client.query(`
      INSERT INTO "BLOG" ("MA_BLOG", "TIEU_DE", "TOM_TAT", "NOI_DUNG", "HINH_ANH_URL", "SLUG", "DANG_HIEN_THI", "CREATED_AT", "UPDATED_AT")
      VALUES ${blogValues.join(', ')}
      ON CONFLICT DO NOTHING;
    `);
    console.log('  ➜ Seed BLOG thành công (10 records)');

    // 4. Seed KHO_HANG_HOA
    // LOAI_HANG: 1 (Bán lẻ), 2 (Tiêu hao), 3 (Cả Hai)
    const khoHangValues = [
      "('HH001', 'Kem Massage Tan Mỡ Đất Sét', 2, 'hộp', 150000, NULL, 50, 10, true, NULL, NOW(), NOW())",
      "('HH002', 'Tinh dầu dừa bưởi nguyên chất', 2, 'chai', 85000, NULL, 200, 30, true, NULL, NOW(), NOW())",
      "('HH003', 'Serum Phục Hồi B5 LaRochePosay', 3, 'tuýp', 320000, 450000, 45, 10, true, NULL, NOW(), NOW())",
      "('HH004', 'Sữa Rửa Mặt Cho Da Dầu Bioderma', 1, 'chai', 280000, 350000, 120, 20, true, NULL, NOW(), NOW())",
      "('HH005', 'Kim tiêm chuyên dụng HA', 2, 'cây', 5000, NULL, 500, 100, true, NULL, NOW(), NOW())",
      "('HH006', 'Mặt Nạ Giấy Dưỡng Ẩm Keihl', 1, 'miếng', 65000, 110000, 300, 50, true, NULL, NOW(), NOW())",
      "('HH007', 'Tinh chất peel da hóa học', 2, 'chai', 950000, NULL, 15, 5, true, NULL, NOW(), NOW())",
      "('HH008', 'Kem chống nắng Anessa', 1, 'tuýp', 360000, 480000, 80, 15, true, NULL, NOW(), NOW())",
      "('HH009', 'Nước hoa hồng (Toner) Cosrx', 3, 'chai', 210000, 300000, 60, 10, true, NULL, NOW(), NOW())",
      "('HH010', 'Bông tẩy trang Silcot', 2, 'hộp', 45000, NULL, 150, 30, true, NULL, NOW(), NOW())",
      "('HH011', 'Lưỡi dao lam tỉa lông mày', 2, 'hộp', 20000, NULL, 80, 20, true, NULL, NOW(), NOW())",
      "('HH012', 'Khăn mặt spa cao cấp thấm hút', 2, 'cái', 120000, NULL, 500, 50, true, NULL, NOW(), NOW())",
      "('HH013', 'Xịt khoáng Evoluderm 400ml', 3, 'chai', 120000, 160000, 90, 20, true, NULL, NOW(), NOW())",
      "('HH014', 'Kem dưỡng mắt Estee Lauder', 1, 'hũ', 1800000, 2300000, 5, 2, true, NULL, NOW(), NOW())",
      "('HH015', 'Nước tẩy trang L''Oreal 400ml', 3, 'chai', 130000, 185000, 70, 15, true, NULL, NOW(), NOW())"
    ];
    await client.query(`
      INSERT INTO "KHO_HANG_HOA" ("MA_HANG", "TEN_HANG", "LOAI_HANG", "DON_VI_TINH", "GIA_NHAP", "GIA_BAN", "SO_LUONG_TON", "MUC_TOI_THIEU", "DANG_HOAT_DONG", "HINH_ANH", "CREATED_AT", "UPDATED_AT")
      VALUES ${khoHangValues.join(', ')}
      ON CONFLICT DO NOTHING;
    `);
    console.log('  ➜ Seed KHO_HANG_HOA thành công (15 records)');

    console.log('\n🎉 Hoàn thành chèn dữ liệu mẫu!');
  } catch (err) {
    console.error('❌ Lỗi:', err.message);
  } finally {
    await client.end();
  }
}

main();
