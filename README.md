# Academy AI — LMS Member Hub

Platform Learning Management System (LMS) modern berbasis **Next.js 15 (App Router)** dan **Supabase (PostgreSQL, Auth, Row Level Security, Storage)** yang dimigrasi penuh dari Google Apps Script (`1SI6tFVSz3WUQr-iMLtIzfQMVPCJlrxxe6CUeaZNkk--anFZu4y8iL6Ov`).

- **Production Domain:** https://lmsmemberacademy.vercel.app/
- **Repository:** https://github.com/geniuscreative305-hash/lms.member.academy

## Fitur Utama
- **Desain Deep Charcoal & Emerald + Dark/Light Mode:** Font *Plus Jakarta Sans* & *JetBrains Mono*, Constellation Ambient Grid, Glassmorphism Card, dan tombol ganti tema gelap/terang.
- **Autentikasi, Approval Member & Quick Demo Sandbox:** Login via Email/Username, pendaftaran Member baru (`Pending` menunggu persetujuan Admin), serta tombol **Quick Demo Login (1-Klik Member/Admin)** yang aman (sandbox memori browser tanpa mengubah data produksi, dengan penguncian modul khusus Member).
- **Split-Screen Course Player (`/learn/[moduleId]`):** Layout belajar 2 kolom dengan **Rich Content Engine** (tag `[video]` bebas posisi, Heading H1–H4, Bold/Italic, Highlight 5 warna `[bg=...]`, 4 Perataan Teks `[align=...]`, Hyperlink, dan **Terminal Code Block macOS** dengan tombol *Salin* & *Simpan Snippet*) + Sidebar Kurikulum Kelas di kanan.
- **Dashboard Analitik & Kalender Belajar:** Total durasi belajar, persentase kelulusan kelas, Kalender Belajar Bulanan interaktif, dan rekap progres per modul.
- **Favorite & Simpan:** Bookmark modul, materi, dan **Snippet Kode** tersimpan.
- **3 Menu Admin Terpisah:**
  - `/admin/modules`: Reorder modul (`▲/▼`), CRUD Modul + **Dynamic Lesson Builder** (upload file ke Supabase Storage, reorder materi, **Rich Article Editor Toolbar** + **Live Pratinjau**).
  - `/admin/testimonials`: Moderasi testimoni (`Setujui`, `Tolak`, `Hapus`).
  - `/admin/members`: Monitoring siswa & persetujuan member (filter `Semua / Pending / Aktif`, Setujui/Tolak/Nonaktifkan, ubah Role, Export CSV).

## Setup Database Supabase
1. Buka **Supabase SQL Editor** -> jalankan [`supabase/migrations/0001_initial_schema.sql`](./supabase/migrations/0001_initial_schema.sql).
2. Jalankan migrasi tambahan non-destruktif [`supabase/migrations/0002_upgrade_memberhub_v2.sql`](./supabase/migrations/0002_upgrade_memberhub_v2.sql).
3. Isi Environment Variables di `.env.local` & Vercel (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, opsional `NEXT_PUBLIC_ADMIN_WHATSAPP`).
4. Daftar akun Admin di `/login` lalu aktifkan lewat SQL Editor:
   ```sql
   UPDATE public.profiles
   SET role = 'Admin', status_akun = 'Active'
   WHERE lower(email) = lower('email-admin-anda@gmail.com')
   RETURNING user_code, nama_lengkap, email, role, status_akun;
   ```
