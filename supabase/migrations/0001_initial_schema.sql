-- ============================================================================
-- ACADEMY AI LMS — INITIAL SUPABASE MIGRATION (0001_initial_schema.sql)
-- Aman dijalankan ulang (Idempoten), mematuhi Supabase & Postgres Best Practices:
--   1. Row Level Security (RLS) aktif pada seluruh tabel public
--   2. Helper admin/active berada di private schema (tidak terekspos ke Data API)
--   3. Penomoran kode sekuensial anti-tabrakan (USR/MOD/MAT/PRG/FAV/TST)
--   4. Foreign key berindeks & constraint ketat
--   5. Storage bucket 'materi-files' + kebijakan upload khusus Admin
--   6. Seed data kurikulum awal identik dengan setup.gs lama
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================================================
-- 1. PRIVATE SCHEMA & SEQUENCES (PENOMORAN SEKUENSIAL ANTI-TABRAKAN)
-- ============================================================================
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

CREATE SEQUENCE IF NOT EXISTS private.seq_user_code START 1;
CREATE SEQUENCE IF NOT EXISTS private.seq_module_code START 1;
CREATE SEQUENCE IF NOT EXISTS private.seq_lesson_code START 1;
CREATE SEQUENCE IF NOT EXISTS private.seq_progress_code START 1;
CREATE SEQUENCE IF NOT EXISTS private.seq_favorite_code START 1;
CREATE SEQUENCE IF NOT EXISTS private.seq_testimonial_code START 1;

CREATE OR REPLACE FUNCTION private.generate_code(prefix text, seq_name text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  next_val bigint;
  yr text;
BEGIN
  EXECUTE format('SELECT nextval(%L)', 'private.' || seq_name) INTO next_val;
  yr := to_char(now() AT TIME ZONE 'Asia/Jakarta', 'YYYY');
  RETURN prefix || '-' || yr || '-' || lpad(next_val::text, 3, '0');
END;
$$;

REVOKE ALL ON FUNCTION private.generate_code(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.generate_code(text, text) TO authenticated, service_role;

-- ============================================================================
-- 2. TABEL UTAMA (RELASIONAL & TERINDEKS)
-- ============================================================================

-- 2.1 Profiles (Relasi 1:1 ke auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  user_code text UNIQUE NOT NULL DEFAULT private.generate_code('USR', 'seq_user_code'),
  nama_lengkap text NOT NULL,
  username text NOT NULL,
  email text NOT NULL,
  role text NOT NULL DEFAULT 'Member' CHECK (role IN ('Admin', 'Member')),
  whatsapp text NOT NULL DEFAULT '',
  status_akun text NOT NULL DEFAULT 'Pending' CHECK (status_akun IN ('Active', 'Pending', 'Suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_username_lower ON public.profiles (lower(username));
CREATE UNIQUE INDEX IF NOT EXISTS idx_profiles_email_lower ON public.profiles (lower(email));
CREATE INDEX IF NOT EXISTS idx_profiles_status_role ON public.profiles (status_akun, role);

-- 2.2 Modules
CREATE TABLE IF NOT EXISTS public.modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_code text UNIQUE NOT NULL DEFAULT private.generate_code('MOD', 'seq_module_code'),
  judul text NOT NULL,
  kategori text NOT NULL,
  deskripsi text NOT NULL DEFAULT '',
  urutan integer NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'Publish' CHECK (status IN ('Publish', 'Draft')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_modules_status_urutan ON public.modules (status, urutan);
CREATE INDEX IF NOT EXISTS idx_modules_kategori ON public.modules (kategori);

-- 2.3 Lessons (Materi di dalam Modul)
CREATE TABLE IF NOT EXISTS public.lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_code text UNIQUE NOT NULL DEFAULT private.generate_code('MAT', 'seq_lesson_code'),
  module_id uuid NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  judul text NOT NULL,
  tipe_sumber text NOT NULL DEFAULT 'YouTube' CHECK (
    tipe_sumber IN ('YouTube', 'StorageFile', 'DriveFile', 'LinkEksternal', 'PDF', 'Docx', 'Excel')
  ),
  url_sumber text NOT NULL DEFAULT '',
  storage_path text NOT NULL DEFAULT '',
  durasi_menit integer NOT NULL DEFAULT 0 CHECK (durasi_menit >= 0),
  catatan text NOT NULL DEFAULT '',
  urutan integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_lessons_module_urutan ON public.lessons (module_id, urutan);

-- 2.4 Learning Progress (Progres Belajar & Data Kalender)
CREATE TABLE IF NOT EXISTS public.learning_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  progress_code text UNIQUE NOT NULL DEFAULT private.generate_code('PRG', 'seq_progress_code'),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  module_id uuid NOT NULL REFERENCES public.modules(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  status_selesai boolean NOT NULL DEFAULT true,
  tanggal_selesai date NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Jakarta')::date,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_learning_progress_user_lesson UNIQUE (user_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_progress_user_status ON public.learning_progress (user_id, status_selesai);
CREATE INDEX IF NOT EXISTS idx_progress_user_tanggal ON public.learning_progress (user_id, tanggal_selesai);
CREATE INDEX IF NOT EXISTS idx_progress_module_id ON public.learning_progress (module_id);
CREATE INDEX IF NOT EXISTS idx_progress_lesson_id ON public.learning_progress (lesson_id);

-- 2.5 Favorites (Bookmark Modul & Materi)
CREATE TABLE IF NOT EXISTS public.favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  favorite_code text UNIQUE NOT NULL DEFAULT private.generate_code('FAV', 'seq_favorite_code'),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tipe_item text NOT NULL CHECK (tipe_item IN ('Modul', 'Materi', 'Snippet')),
  target_id uuid NOT NULL,
  judul_item text NOT NULL,
  deskripsi_singkat text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_favorites_user_item UNIQUE (user_id, tipe_item, target_id)
);

CREATE INDEX IF NOT EXISTS idx_favorites_user_tipe ON public.favorites (user_id, tipe_item);

-- 2.6 Testimonials (Ulasan Member & Moderasi)
CREATE TABLE IF NOT EXISTS public.testimonials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  testimonial_code text UNIQUE NOT NULL DEFAULT private.generate_code('TST', 'seq_testimonial_code'),
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  nama_siswa text NOT NULL,
  profesi_atau_bisnis text NOT NULL DEFAULT 'Member Academy AI',
  isi_testimoni text NOT NULL,
  rating integer NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  status_moderasi text NOT NULL DEFAULT 'Pending' CHECK (status_moderasi IN ('Approved', 'Pending', 'Rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_testimonials_status_created ON public.testimonials (status_moderasi, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_testimonials_user_id ON public.testimonials (user_id);

-- 2.7 App Settings
CREATE TABLE IF NOT EXISTS public.app_settings (
  setting_key text PRIMARY KEY,
  setting_value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 3. HELPER FUNCTIONS (PRIVATE SCHEMA, ANTI-REKURSI RLS)
-- ============================================================================

CREATE OR REPLACE FUNCTION private.is_active_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = (SELECT auth.uid())
      AND role = 'Admin'
      AND status_akun = 'Active'
  );
$$;

CREATE OR REPLACE FUNCTION private.is_active_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = (SELECT auth.uid())
      AND status_akun = 'Active'
  );
$$;

REVOKE ALL ON FUNCTION private.is_active_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION private.is_active_user() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_active_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_active_user() TO authenticated;

-- Trigger otomatis update kolom updated_at
CREATE OR REPLACE FUNCTION private.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_modules_updated_at ON public.modules;
CREATE TRIGGER trg_modules_updated_at
  BEFORE UPDATE ON public.modules
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_lessons_updated_at ON public.lessons;
CREATE TRIGGER trg_lessons_updated_at
  BEFORE UPDATE ON public.lessons
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_progress_updated_at ON public.learning_progress;
CREATE TRIGGER trg_progress_updated_at
  BEFORE UPDATE ON public.learning_progress
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

-- Trigger sinkronisasi otomatis saat user mendaftar di auth.users
CREATE OR REPLACE FUNCTION private.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_nama text;
  v_username text;
  v_whatsapp text;
BEGIN
  v_nama := COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'nama_lengkap'), ''), split_part(NEW.email, '@', 1));
  v_username := lower(COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data ->> 'username'), ''),
    regexp_replace(split_part(NEW.email, '@', 1), '[^a-zA-Z0-9._-]', '', 'g') || '_' || substr(NEW.id::text, 1, 4)
  ));
  v_whatsapp := COALESCE(trim(NEW.raw_user_meta_data ->> 'whatsapp'), '');

  INSERT INTO public.profiles (id, nama_lengkap, username, email, role, whatsapp, status_akun)
  VALUES (NEW.id, v_nama, v_username, lower(NEW.email), 'Member', v_whatsapp, 'Pending')
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.handle_new_auth_user();

-- ============================================================================
-- 4. GRANTS & ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- Policies: profiles
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = id OR private.is_active_admin());

DROP POLICY IF EXISTS "profiles_update_admin_only" ON public.profiles;
CREATE POLICY "profiles_update_admin_only" ON public.profiles
  FOR UPDATE TO authenticated
  USING (private.is_active_admin())
  WITH CHECK (private.is_active_admin());

-- Policies: modules
DROP POLICY IF EXISTS "modules_select_active_or_admin" ON public.modules;
CREATE POLICY "modules_select_active_or_admin" ON public.modules
  FOR SELECT TO authenticated
  USING ((status = 'Publish' AND private.is_active_user()) OR private.is_active_admin());

DROP POLICY IF EXISTS "modules_insert_admin" ON public.modules;
CREATE POLICY "modules_insert_admin" ON public.modules
  FOR INSERT TO authenticated
  WITH CHECK (private.is_active_admin());

DROP POLICY IF EXISTS "modules_update_admin" ON public.modules;
CREATE POLICY "modules_update_admin" ON public.modules
  FOR UPDATE TO authenticated
  USING (private.is_active_admin())
  WITH CHECK (private.is_active_admin());

DROP POLICY IF EXISTS "modules_delete_admin" ON public.modules;
CREATE POLICY "modules_delete_admin" ON public.modules
  FOR DELETE TO authenticated
  USING (private.is_active_admin());

-- Policies: lessons
DROP POLICY IF EXISTS "lessons_select_active_or_admin" ON public.lessons;
CREATE POLICY "lessons_select_active_or_admin" ON public.lessons
  FOR SELECT TO authenticated
  USING (
    private.is_active_admin()
    OR (
      private.is_active_user()
      AND EXISTS (
        SELECT 1 FROM public.modules m
        WHERE m.id = module_id AND m.status = 'Publish'
      )
    )
  );

DROP POLICY IF EXISTS "lessons_insert_admin" ON public.lessons;
CREATE POLICY "lessons_insert_admin" ON public.lessons
  FOR INSERT TO authenticated
  WITH CHECK (private.is_active_admin());

DROP POLICY IF EXISTS "lessons_update_admin" ON public.lessons;
CREATE POLICY "lessons_update_admin" ON public.lessons
  FOR UPDATE TO authenticated
  USING (private.is_active_admin())
  WITH CHECK (private.is_active_admin());

DROP POLICY IF EXISTS "lessons_delete_admin" ON public.lessons;
CREATE POLICY "lessons_delete_admin" ON public.lessons
  FOR DELETE TO authenticated
  USING (private.is_active_admin());

-- Policies: learning_progress
DROP POLICY IF EXISTS "progress_select_own_or_admin" ON public.learning_progress;
CREATE POLICY "progress_select_own_or_admin" ON public.learning_progress
  FOR SELECT TO authenticated
  USING (((SELECT auth.uid()) = user_id AND private.is_active_user()) OR private.is_active_admin());

DROP POLICY IF EXISTS "progress_insert_own" ON public.learning_progress;
CREATE POLICY "progress_insert_own" ON public.learning_progress
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id AND private.is_active_user());

DROP POLICY IF EXISTS "progress_update_own" ON public.learning_progress;
CREATE POLICY "progress_update_own" ON public.learning_progress
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id AND private.is_active_user())
  WITH CHECK ((SELECT auth.uid()) = user_id AND private.is_active_user());

DROP POLICY IF EXISTS "progress_delete_own_or_admin" ON public.learning_progress;
CREATE POLICY "progress_delete_own_or_admin" ON public.learning_progress
  FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id OR private.is_active_admin());

-- Policies: favorites
DROP POLICY IF EXISTS "favorites_select_own_or_admin" ON public.favorites;
CREATE POLICY "favorites_select_own_or_admin" ON public.favorites
  FOR SELECT TO authenticated
  USING (((SELECT auth.uid()) = user_id AND private.is_active_user()) OR private.is_active_admin());

DROP POLICY IF EXISTS "favorites_insert_own" ON public.favorites;
CREATE POLICY "favorites_insert_own" ON public.favorites
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id AND private.is_active_user());

DROP POLICY IF EXISTS "favorites_update_own" ON public.favorites;
CREATE POLICY "favorites_update_own" ON public.favorites
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id AND private.is_active_user())
  WITH CHECK ((SELECT auth.uid()) = user_id AND private.is_active_user());

DROP POLICY IF EXISTS "favorites_delete_own" ON public.favorites;
CREATE POLICY "favorites_delete_own" ON public.favorites
  FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = user_id AND private.is_active_user());

-- Policies: testimonials
DROP POLICY IF EXISTS "testimonials_select_approved_or_own_or_admin" ON public.testimonials;
CREATE POLICY "testimonials_select_approved_or_own_or_admin" ON public.testimonials
  FOR SELECT TO authenticated
  USING (
    (status_moderasi = 'Approved' AND private.is_active_user())
    OR (SELECT auth.uid()) = user_id
    OR private.is_active_admin()
  );

DROP POLICY IF EXISTS "testimonials_insert_active" ON public.testimonials;
CREATE POLICY "testimonials_insert_active" ON public.testimonials
  FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = user_id
    AND private.is_active_user()
    AND (status_moderasi = 'Pending' OR private.is_active_admin())
  );

DROP POLICY IF EXISTS "testimonials_update_admin" ON public.testimonials;
CREATE POLICY "testimonials_update_admin" ON public.testimonials
  FOR UPDATE TO authenticated
  USING (private.is_active_admin())
  WITH CHECK (private.is_active_admin());

DROP POLICY IF EXISTS "testimonials_delete_admin" ON public.testimonials;
CREATE POLICY "testimonials_delete_admin" ON public.testimonials
  FOR DELETE TO authenticated
  USING (private.is_active_admin());

-- Policies: app_settings
DROP POLICY IF EXISTS "settings_select_active" ON public.app_settings;
CREATE POLICY "settings_select_active" ON public.app_settings
  FOR SELECT TO authenticated
  USING (private.is_active_user());

DROP POLICY IF EXISTS "settings_write_admin" ON public.app_settings;
CREATE POLICY "settings_write_admin" ON public.app_settings
  FOR ALL TO authenticated
  USING (private.is_active_admin())
  WITH CHECK (private.is_active_admin());

-- ============================================================================
-- 5. SUPABASE STORAGE BUCKET & POLICIES ('materi-files')
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('materi-files', 'materi-files', true, 52428800)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "materi_files_select_all" ON storage.objects;
CREATE POLICY "materi_files_select_all" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'materi-files');

DROP POLICY IF EXISTS "materi_files_insert_admin" ON storage.objects;
CREATE POLICY "materi_files_insert_admin" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'materi-files' AND private.is_active_admin());

DROP POLICY IF EXISTS "materi_files_update_admin" ON storage.objects;
CREATE POLICY "materi_files_update_admin" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'materi-files' AND private.is_active_admin())
  WITH CHECK (bucket_id = 'materi-files' AND private.is_active_admin());

DROP POLICY IF EXISTS "materi_files_delete_admin" ON storage.objects;
CREATE POLICY "materi_files_delete_admin" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'materi-files' AND private.is_active_admin());

-- ============================================================================
-- 6. SEED DATA AWAL (IDEMPOTEN — IDENTIK DENGAN setup.gs LAMA)
-- ============================================================================

INSERT INTO public.app_settings (setting_key, setting_value) VALUES
  ('AppName', 'Academy AI'),
  ('AppTagline', 'LMS Mentoring & Kelas Khusus Privat'),
  ('AdminWhatsApp', '6281234567890'),
  ('MaxFileSizeMB', '50'),
  ('ThemeAccent', '#00E599')
ON CONFLICT (setting_key) DO NOTHING;

INSERT INTO public.modules (module_code, judul, kategori, deskripsi, urutan, status) VALUES
  ('MOD-2026-001', 'ANTIGRAVITY IDE: MEMBUAT WEB APP DENGAN GOOGLE APPS SCRIPT', 'Antigravity IDE', 'Ini adalah modul utama yang wajib diselesaikan. Kalian bisa menonton modul berikut sambil praktek agar tidak terjadi kesalahan selama proses pengerjaan Web App.', 1, 'Publish'),
  ('MOD-2026-002', 'TUTORIAL MELANJUTKAN PROJEK DI ANTIGRAVITY IDE', 'Antigravity IDE', 'Jika kalian pernah membuat projek sebelumnya atau mau melanjutkan projek sebelumnya, silakan ikuti modul berikut.', 2, 'Publish'),
  ('MOD-2026-003', 'MASUKIN GAMBAR DARI GOOGLE DRIVE', 'Umum', 'Panduan praktis memasukkan dan menampilkan aset gambar langsung dari Google Drive ke Web App.', 3, 'Publish'),
  ('MOD-2026-004', 'CARA MENGGUNAKAN ZETTBOS LIBRARY', 'Umum', 'Pemanfaatan library resmi Zettbos untuk akselerasi pembuatan fitur web app secara instan dan efisien.', 4, 'Publish'),
  ('MOD-2026-005', 'TUTORIAL MEMPERPENDEK LINK (SHORTLINK)', 'Umum', 'Teknik membuat URL custom dan shortlink profesional untuk materi belajar dan landing page kelas.', 5, 'Publish'),
  ('MOD-2026-006', 'CARA UBAH WEB APP JADI APK', 'Umum', 'Langkah kompilasi Web App responsif menjadi aplikasi Android APK siap pasang di smartphone member.', 6, 'Publish')
ON CONFLICT (module_code) DO NOTHING;

-- Seed Lessons berelasi ke module_code di atas
INSERT INTO public.lessons (lesson_code, module_id, judul, tipe_sumber, url_sumber, durasi_menit, catatan, urutan)
SELECT l.lesson_code, m.id, l.judul, l.tipe_sumber, l.url_sumber, l.durasi_menit, l.catatan, l.urutan
FROM (
  VALUES
    ('MAT-2026-001', 'MOD-2026-001', '1. EP0: Hal Wajib Tahu Sebelum Pakai Antigravity', 'YouTube', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 3, 'Dasar fondasi Antigravity IDE dan integrasi AI', 1),
    ('MAT-2026-002', 'MOD-2026-001', '2. EP1: Cara Download & Install Antigravity IDE', 'YouTube', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 2, 'Langkah instalasi dan konfigurasi path', 2),
    ('MAT-2026-003', 'MOD-2026-001', '3. EP2: Cara Install ZettBOT di Antigravity IDE', 'YouTube', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 4, 'Aktivasi ZettBOT Skill & Gateway', 3),
    ('MAT-2026-004', 'MOD-2026-001', '4. EP3: Cara Menggunakan ZettBOT di Antigravity IDE', 'YouTube', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 5, 'Workflow kolaborasi dan eksekusi coding AI', 4),
    ('MAT-2026-005', 'MOD-2026-002', '1. Tutorial Melanjutkan Projek di Antigravity IDE', 'YouTube', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 15, 'Langkah sinkronisasi projek berjalan', 1),
    ('MAT-2026-006', 'MOD-2026-003', '1. Masukin Gambar dari Google Drive', 'LinkEksternal', 'https://drive.google.com', 3, 'Tips URL bypass Google Drive image embed', 1),
    ('MAT-2026-007', 'MOD-2026-004', '1. Cara Menggunakan Zettbos Library', 'YouTube', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 2, 'Integrasi UI kit dan komponen library', 1),
    ('MAT-2026-008', 'MOD-2026-005', '1. Tutorial Memperpendek Link (Shortlink)', 'YouTube', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 3, 'Setup dynamic shortener script', 1),
    ('MAT-2026-009', 'MOD-2026-006', '1. Cara ubah WebApp jadi APK', 'YouTube', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 5, 'Konfigurasi PWA to TWA Builder APK', 1)
) AS l(lesson_code, module_code, judul, tipe_sumber, url_sumber, durasi_menit, catatan, urutan)
JOIN public.modules m ON m.module_code = l.module_code
ON CONFLICT (lesson_code) DO NOTHING;

-- Seed Testimonials Awal
INSERT INTO public.testimonials (testimonial_code, user_id, nama_siswa, profesi_atau_bisnis, isi_testimoni, rating, status_moderasi) VALUES
  ('TST-2026-001', NULL, 'Archana', 'Web Developer & Alumni AI', 'Belajar coding AI di Academy AI benar-benar membuka wawasan saya. Dari nol bisa bikin web app fungsional dalam hitungan hari!', 5, 'Approved'),
  ('TST-2026-002', NULL, 'Rian Pratama', 'Freelancer Tech', 'Materi tersusun sangat sistematis. Video dan dokumen materinya sangat mudah diakses di HP maupun Laptop. Mantap!', 5, 'Approved')
ON CONFLICT (testimonial_code) DO NOTHING;

-- Sinkronisasi sequence agar ID baru lanjut setelah seed data
SELECT setval('private.seq_module_code', GREATEST(6, (SELECT count(*) FROM public.modules)), true);
SELECT setval('private.seq_lesson_code', GREATEST(9, (SELECT count(*) FROM public.lessons)), true);
SELECT setval('private.seq_testimonial_code', GREATEST(2, (SELECT count(*) FROM public.testimonials)), true);

-- ============================================================================
-- CATATAN AKTIVASI ADMIN PERTAMA:
-- 1. Buka aplikasi -> halaman /login -> tab "Daftar Akun", lalu daftar akun Admin Anda.
-- 2. Setelah mendaftar, jalankan query berikut di SQL Editor (ganti email Anda):
--
-- UPDATE public.profiles
-- SET role = 'Admin', status_akun = 'Active'
-- WHERE lower(email) = lower('email-admin-anda@gmail.com');
-- ============================================================================
