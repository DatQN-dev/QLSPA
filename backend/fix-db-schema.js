/**
 * Script chạy 1 lần để chuẩn bị DB cho model mới KHO_HANG_HOA.
 * Sẽ:
 *   1. Drop các bảng junction cũ (DICH_VU_VAT_TU, HOA_DON_SAN_PHAM, LICH_SU_NHAP_XUAT)
 *   2. Drop bảng KHO_HANG_HOA nếu tồn tại (để Sequelize tạo lại sạch)
 *   3. KHÔNG drop VAT_TU, SAN_PHAM (giữ lại backup)
 *
 * Sau khi chạy xong, khởi động lại server → Sequelize sync sẽ tạo lại + seed data.
 *
 * Usage: node fix-db-schema.js
 */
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
    console.log('✅ Kết nối DB thành công');

    // Drop các bảng có schema conflict (thứ tự quan trọng: bảng con trước)
    const tablesToDrop = [
      'DICH_VU_VAT_TU',
      'HOA_DON_SAN_PHAM',
      'LICH_SU_NHAP_XUAT',
      'KHO_HANG_HOA',
    ];

    for (const table of tablesToDrop) {
      try {
        await client.query(`DROP TABLE IF EXISTS "${table}" CASCADE`);
        console.log(`  🗑️  Dropped table: ${table}`);
      } catch (err) {
        console.log(`  ⚠️  Không thể drop ${table}: ${err.message}`);
      }
    }

    console.log('\n✅ Đã xóa các bảng cũ. Bây giờ chạy "npm run start:dev" để Sequelize tạo lại + seed data.');
  } catch (err) {
    console.error('❌ Lỗi:', err.message);
  } finally {
    await client.end();
  }
}

main();
