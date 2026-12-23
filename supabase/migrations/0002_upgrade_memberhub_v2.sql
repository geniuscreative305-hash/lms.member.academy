-- ============================================================================
-- ACADEMY AI LMS MEMBER HUB — UPGRADE MIGRATION (0002_upgrade_memberhub_v2.sql)
-- Aman dijalankan di atas 0001_initial_schema.sql (100% Non-Destruktif & Idempoten)
-- ============================================================================

-- 1. Upgrade tabel profiles (avatar_url + dukungan status Rejected & Inactive)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS avatar_url text NOT NULL DEFAULT '';

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'profiles_status_akun_check'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles DROP CONSTRAINT profiles_status_akun_check;
  END IF;
END $$;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_status_akun_check
  CHECK (status_akun IN ('Active', 'Pending', 'Suspended', 'Rejected', 'Inactive'));

-- 2. Upgrade tabel modules (cover_image, badge_text, total_duration_label, rich_content)
ALTER TABLE public.modules
  ADD COLUMN IF NOT EXISTS cover_image text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS badge_text text NOT NULL DEFAULT 'MODUL',
  ADD COLUMN IF NOT EXISTS total_duration_label text NOT NULL DEFAULT '15 Menit',
  ADD COLUMN IF NOT EXISTS rich_content text NOT NULL DEFAULT '';

-- 3. Upgrade tabel lessons (content rich artikel/kode, duration_label, tipe sumber lengkap)
ALTER TABLE public.lessons
  ADD COLUMN IF NOT EXISTS content text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS duration_label text NOT NULL DEFAULT '5 min';

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'lessons_tipe_sumber_check'
      AND conrelid = 'public.lessons'::regclass
  ) THEN
    ALTER TABLE public.lessons DROP CONSTRAINT lessons_tipe_sumber_check;
  END IF;
END $$;

ALTER TABLE public.lessons
  ADD CONSTRAINT lessons_tipe_sumber_check
  CHECK (
    tipe_sumber IN (
      'video', 'pdf', 'doc', 'article',
      'YouTube', 'StorageFile', 'DriveFile', 'LinkEksternal', 'PDF', 'Docx', 'Excel'
    )
  );

-- 4. Upgrade tabel favorites (metadata snippet kode: bahasa & isi kode)
ALTER TABLE public.favorites
  ADD COLUMN IF NOT EXISTS extra_meta jsonb NOT NULL DEFAULT '{}'::jsonb;

-- 5. Sinkronisasi label & konten kaya untuk seed modul awal (hanya mengisi yang masih kosong)
UPDATE public.modules
SET
  badge_text = CASE module_code
    WHEN 'MOD-2026-001' THEN 'MODUL 01'
    WHEN 'MOD-2026-002' THEN 'MODUL 02'
    WHEN 'MOD-2026-003' THEN 'MODUL 03'
    WHEN 'MOD-2026-004' THEN 'MODUL 04'
    WHEN 'MOD-2026-005' THEN 'MODUL 05'
    WHEN 'MOD-2026-006' THEN 'MODUL 06'
    ELSE badge_text
  END,
  cover_image = CASE
    WHEN cover_image <> '' THEN cover_image
    WHEN module_code = 'MOD-2026-001' THEN 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600&auto=format&fit=crop&q=80'
    WHEN module_code = 'MOD-2026-002' THEN 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600&auto=format&fit=crop&q=80'
    WHEN module_code = 'MOD-2026-003' THEN 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=600&auto=format&fit=crop&q=80'
    WHEN module_code = 'MOD-2026-004' THEN 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?w=600&auto=format&fit=crop&q=80'
    WHEN module_code = 'MOD-2026-005' THEN 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600&auto=format&fit=crop&q=80'
    WHEN module_code = 'MOD-2026-006' THEN 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=600&auto=format&fit=crop&q=80'
    ELSE cover_image
  END,
  total_duration_label = CASE module_code
    WHEN 'MOD-2026-001' THEN '37 Menit'
    WHEN 'MOD-2026-002' THEN '15 Menit'
    WHEN 'MOD-2026-003' THEN '5 Menit'
    WHEN 'MOD-2026-004' THEN '3 Menit'
    WHEN 'MOD-2026-005' THEN '7 Menit'
    WHEN 'MOD-2026-006' THEN '5 Menit'
    ELSE total_duration_label
  END
WHERE module_code IN (
  'MOD-2026-001', 'MOD-2026-002', 'MOD-2026-003',
  'MOD-2026-004', 'MOD-2026-005', 'MOD-2026-006'
);

-- Isi contoh artikel rich content + [video] + blok kode pada materi pertama jika masih kosong
UPDATE public.lessons
SET
  duration_label = COALESCE(NULLIF(duration_label, ''), durasi_menit::text || ' min'),
  content = CASE
    WHEN lesson_code = 'MAT-2026-001' AND content = '' THEN
      E'### Hal Wajib Tahu Sebelum Memulai Antigravity IDE\n\nSelamat datang di sesi pembelajaran Antigravity IDE! Sebelum melangkah ke praktek pembuatan Web App, tonton video pengantar berikut untuk memahami konsep dasar arsitektur aplikasi modern.\n\n[video]\n\n#### Konfigurasi Awal Controller\nSalin dan terapkan contoh konfigurasi berikut pada projek Anda:\n\n```javascript\nfunction doGet(e) {\n  var template = HtmlService.createTemplateFromFile(\'index\');\n  return template.evaluate()\n    .setTitle(\'Academy AI - Member Hub\')\n    .addMetaTag(\'viewport\', \'width=device-width, initial-scale=1.0\')\n    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);\n}\n\nfunction include(filename) {\n  return HtmlService.createHtmlOutputFromFile(filename).getContent();\n}\n```\n\n> **Tips:** Gunakan tombol Salin di pojok kanan atas blok kode untuk meng-copy langsung ke clipboard, atau klik Simpan untuk menyimpan snippet ke Koleksi Favorit Anda.'
    ELSE content
  END
WHERE lesson_code = 'MAT-2026-001' OR duration_label = '';
