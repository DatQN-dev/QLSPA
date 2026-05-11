-- ══════════════════════════════════════════════════════════════════════
-- MIGRATION: Gộp VAT_TU + SAN_PHAM → KHO_HANG_HOA
-- ══════════════════════════════════════════════════════════════════════
--
-- HƯỚNG DẪN: Chạy script này TRƯỚC KHI deploy code mới.
-- Script này giữ nguyên bảng cũ (không DROP) để backup an toàn.
--
-- Nếu trong DB chưa có dữ liệu cũ (mới bắt đầu dự án), bạn có thể
-- bỏ qua script này — Sequelize auto-sync sẽ tạo bảng mới tự động.
-- ══════════════════════════════════════════════════════════════════════

BEGIN;

-- ── 1. Tạo bảng KHO_HANG_HOA ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS "KHO_HANG_HOA" (
    "ID"               SERIAL PRIMARY KEY,
    "MA_HANG"          VARCHAR(50) NOT NULL UNIQUE,
    "TEN_HANG"         VARCHAR(255) NOT NULL,
    "LOAI_HANG"        INTEGER NOT NULL DEFAULT 2,   -- 1=Bán lẻ, 2=Tiêu hao, 3=Cả hai
    "DON_VI_TINH"      VARCHAR(50) NOT NULL DEFAULT 'cái',
    "GIA_NHAP"         DECIMAL(15,2) DEFAULT 0,
    "GIA_BAN"          DECIMAL(18,2) DEFAULT NULL,
    "SO_LUONG_TON"     INTEGER NOT NULL DEFAULT 0,
    "MUC_TOI_THIEU"    INTEGER NOT NULL DEFAULT 10,
    "HINH_ANH"         VARCHAR(500),
    "HAN_SU_DUNG"      TIMESTAMP WITH TIME ZONE,
    "DANG_HOAT_DONG"   BOOLEAN NOT NULL DEFAULT TRUE,
    "NHA_PHAN_PHOI_ID" INTEGER REFERENCES "NHA_PHAN_PHOI"("ID") ON UPDATE CASCADE ON DELETE SET NULL,
    "CREATED_AT"       TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    "UPDATED_AT"       TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ── 2. Copy dữ liệu từ VAT_TU → KHO_HANG_HOA (LOAI_HANG = 2) ─────
-- Chỉ thực hiện nếu bảng VAT_TU tồn tại và có dữ liệu
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'VAT_TU') THEN
        INSERT INTO "KHO_HANG_HOA" (
            "MA_HANG", "TEN_HANG", "LOAI_HANG", "DON_VI_TINH",
            "GIA_NHAP", "GIA_BAN", "SO_LUONG_TON", "MUC_TOI_THIEU",
            "DANG_HOAT_DONG", "NHA_PHAN_PHOI_ID", "CREATED_AT", "UPDATED_AT"
        )
        SELECT
            "MA_VAT_TU",          -- → MA_HANG
            "TEN_VAT_TU",         -- → TEN_HANG
            2,                     -- LOAI_HANG = Tiêu hao nội bộ
            COALESCE("DON_VI_TINH", 'cái'),
            COALESCE("GIA_NHAP", 0),
            NULL,                  -- GIA_BAN = NULL (vật tư không có giá bán)
            COALESCE("SO_LUONG_TON", 0),
            COALESCE("MUC_TOI_THIEU", 10),
            COALESCE("DANG_HOAT_DONG", TRUE),
            "NHA_PHAN_PHOI_ID",
            "CREATED_AT",
            "UPDATED_AT"
        FROM "VAT_TU"
        ON CONFLICT ("MA_HANG") DO NOTHING;

        RAISE NOTICE 'Đã copy dữ liệu từ VAT_TU → KHO_HANG_HOA';
    ELSE
        RAISE NOTICE 'Bảng VAT_TU không tồn tại, bỏ qua';
    END IF;
END $$;

-- ── 3. Copy dữ liệu từ SAN_PHAM → KHO_HANG_HOA (LOAI_HANG = 1) ────
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'SAN_PHAM') THEN
        INSERT INTO "KHO_HANG_HOA" (
            "MA_HANG", "TEN_HANG", "LOAI_HANG", "DON_VI_TINH",
            "GIA_NHAP", "GIA_BAN", "SO_LUONG_TON", "MUC_TOI_THIEU",
            "HINH_ANH", "HAN_SU_DUNG",
            "DANG_HOAT_DONG", "CREATED_AT", "UPDATED_AT"
        )
        SELECT
            "MA_SAN_PHAM",         -- → MA_HANG
            "TEN_SAN_PHAM",        -- → TEN_HANG
            1,                      -- LOAI_HANG = Bán lẻ
            'cái',                  -- DON_VI_TINH mặc định
            0,                      -- GIA_NHAP mặc định
            COALESCE("GIA_BAN", 0),
            COALESCE("SO_LUONG_TON", 0),
            10,                     -- MUC_TOI_THIEU mặc định
            "HINH_ANH",
            "HAN_SU_DUNG",
            COALESCE("DANG_HOAT_DONG", TRUE),
            "CREATED_AT",
            "UPDATED_AT"
        FROM "SAN_PHAM"
        ON CONFLICT ("MA_HANG") DO NOTHING;

        RAISE NOTICE 'Đã copy dữ liệu từ SAN_PHAM → KHO_HANG_HOA';
    ELSE
        RAISE NOTICE 'Bảng SAN_PHAM không tồn tại, bỏ qua';
    END IF;
END $$;

-- ── 4. Cập nhật bảng DICH_VU_VAT_TU ─────────────────────────────────
-- Thêm cột mới HANG_HOA_ID, map từ VAT_TU_ID cũ
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'DICH_VU_VAT_TU') THEN
        -- Thêm cột HANG_HOA_ID nếu chưa có
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_name = 'DICH_VU_VAT_TU' AND column_name = 'HANG_HOA_ID'
        ) THEN
            ALTER TABLE "DICH_VU_VAT_TU" ADD COLUMN "HANG_HOA_ID" INTEGER;

            -- Map dữ liệu: VAT_TU.ID → KHO_HANG_HOA.ID dựa trên MA_VAT_TU = MA_HANG
            UPDATE "DICH_VU_VAT_TU" dvvt
            SET "HANG_HOA_ID" = khh."ID"
            FROM "VAT_TU" vt
            JOIN "KHO_HANG_HOA" khh ON vt."MA_VAT_TU" = khh."MA_HANG"
            WHERE dvvt."VAT_TU_ID" = vt."ID";

            RAISE NOTICE 'Đã thêm cột HANG_HOA_ID vào DICH_VU_VAT_TU và map dữ liệu';
        ELSE
            RAISE NOTICE 'Cột HANG_HOA_ID đã tồn tại trong DICH_VU_VAT_TU, bỏ qua';
        END IF;
    END IF;
END $$;

-- ── 5. Cập nhật bảng HOA_DON_SAN_PHAM ───────────────────────────────
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'HOA_DON_SAN_PHAM') THEN
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_name = 'HOA_DON_SAN_PHAM' AND column_name = 'HANG_HOA_ID'
        ) THEN
            ALTER TABLE "HOA_DON_SAN_PHAM" ADD COLUMN "HANG_HOA_ID" INTEGER;

            -- Map dữ liệu: SAN_PHAM.ID → KHO_HANG_HOA.ID dựa trên MA_SAN_PHAM = MA_HANG
            UPDATE "HOA_DON_SAN_PHAM" hdsp
            SET "HANG_HOA_ID" = khh."ID"
            FROM "SAN_PHAM" sp
            JOIN "KHO_HANG_HOA" khh ON sp."MA_SAN_PHAM" = khh."MA_HANG"
            WHERE hdsp."SAN_PHAM_ID" = sp."ID";

            RAISE NOTICE 'Đã thêm cột HANG_HOA_ID vào HOA_DON_SAN_PHAM và map dữ liệu';
        ELSE
            RAISE NOTICE 'Cột HANG_HOA_ID đã tồn tại trong HOA_DON_SAN_PHAM, bỏ qua';
        END IF;
    END IF;
END $$;

-- ── 6. Cập nhật bảng LICH_SU_NHAP_XUAT ──────────────────────────────
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'LICH_SU_NHAP_XUAT') THEN
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_name = 'LICH_SU_NHAP_XUAT' AND column_name = 'HANG_HOA_ID'
        ) THEN
            ALTER TABLE "LICH_SU_NHAP_XUAT" ADD COLUMN "HANG_HOA_ID" INTEGER;

            -- Map dữ liệu: VAT_TU.ID → KHO_HANG_HOA.ID
            UPDATE "LICH_SU_NHAP_XUAT" lsnx
            SET "HANG_HOA_ID" = khh."ID"
            FROM "VAT_TU" vt
            JOIN "KHO_HANG_HOA" khh ON vt."MA_VAT_TU" = khh."MA_HANG"
            WHERE lsnx."VAT_TU_ID" = vt."ID";

            RAISE NOTICE 'Đã thêm cột HANG_HOA_ID vào LICH_SU_NHAP_XUAT và map dữ liệu';
        ELSE
            RAISE NOTICE 'Cột HANG_HOA_ID đã tồn tại trong LICH_SU_NHAP_XUAT, bỏ qua';
        END IF;
    END IF;
END $$;

-- ── 7. Cập nhật sequence cho KHO_HANG_HOA ID ────────────────────────
-- Đảm bảo auto-increment bắt đầu sau ID lớn nhất
SELECT setval('"KHO_HANG_HOA_ID_seq"', COALESCE((SELECT MAX("ID") FROM "KHO_HANG_HOA"), 0) + 1, false);

COMMIT;
