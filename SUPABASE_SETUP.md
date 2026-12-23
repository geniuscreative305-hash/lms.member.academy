# Panduan Setup Manual Supabase & Vercel — Academy AI LMS

## Langkah 1: Jalankan Skema Database di Supabase
1. Buka Dashboard Supabase project Anda -> menu **SQL Editor** -> klik **New query**.
2. Salin & jalankan berkas `supabase/migrations/0001_initial_schema.sql` (jika belum dijalankan).
3. Lanjutkan dengan menyalin & menjalankan berkas **`supabase/migrations/0002_upgrade_memberhub_v2.sql`** (100% aman & non-destruktif; menambahkan kolom `cover_image`, `badge_text`, `rich_content`, `content` artikel/kode, `avatar_url`, dan metadata snippet favorit).
4. Pastikan muncul status **Success**. Skema ini otomatis menyediakan:
   - 7 tabel (`profiles`, `modules`, `lessons`, `learning_progress`, `favorites`, `testimonials`, `app_settings`),
   - Kebijakan keamanan **Row Level Security (RLS)** ketat untuk Admin & Member,
   - Penomoran kode sekuensial otomatis (`USR-2026-001`, `MOD-2026-001`, `MAT-2026-001`, dst.),
   - Storage bucket **`materi-files`** (maksimal 50 MB per file),
   - Data kurikulum awal (6 modul, 9 materi, 2 testimoni).

## Langkah 2: Konfigurasi Supabase Auth
1. Di Dashboard Supabase -> **Authentication -> Providers -> Email**:
   - Pastikan **Enable Email provider** = **ON**.
   - Disarankan mematikan **Confirm email** jika ingin alur pendaftaran langsung dikontrol oleh **Approval Admin** di Panel Admin (sama seperti di Google Apps Script sebelumnya).
2. Di **Authentication -> URL Configuration**:
   - **Site URL**: `https://lmsmemberacademy.vercel.app`
   - **Redirect URLs**: tambahkan `https://lmsmemberacademy.vercel.app/**` dan `http://localhost:3000/**`.

## Langkah 3: Masukkan Environment Variables di Vercel
Buka project `lmsmemberacademy` di Dashboard Vercel -> **Settings -> Environment Variables**, lalu tambahkan:

| Name | Sumber Nilai (Supabase -> Project Settings -> API) |
| :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL (`https://xxxx.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `anon` / `publishable` key |
| `SUPABASE_SERVICE_ROLE_KEY` | `service_role` / `secret` key (**Wajib tanpa `NEXT_PUBLIC_`**) |
| `NEXT_PUBLIC_ADMIN_WHATSAPP` | Nomor WA Admin (opsional, contoh: `6281234567890`) |

Pastikan **Settings -> Build and Deployment -> Framework Preset** disetel ke **Next.js**, lalu klik **Redeploy**.

## Langkah 4: Aktivasi Akun Admin Pertama
1. Buka `https://lmsmemberacademy.vercel.app/login` -> klik tab **Daftar Akun** -> daftarkan akun Admin Anda.
2. Kembali ke **Supabase -> SQL Editor**, jalankan query ini (ganti dengan email Anda):
   ```sql
   UPDATE public.profiles
   SET role = 'Admin', status_akun = 'Active'
   WHERE lower(email) = lower('email-admin-anda@gmail.com');
   ```
3. Login kembali di `https://lmsmemberacademy.vercel.app/login` — menu **Panel Admin** otomatis aktif!
