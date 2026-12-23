# Academy AI — LMS Mentoring & Kelas Khusus Privat

Platform Learning Management System (LMS) modern berbasis **Next.js (App Router)** dan **Supabase (PostgreSQL, Auth, Row Level Security, Storage)** yang dimigrasi dari Google Apps Script.

- **Production Domain:** https://lmsmemberacademy.vercel.app/
- **Repository:** https://github.com/geniuscreative305-hash/lms.member.academy

## Fitur Utama
- **Autentikasi & Approval Member:** Login menggunakan Email atau Username, registrasi member baru dengan status awal `Pending` hingga disetujui Admin.
- **Home & Quick Access:** Kartu *Lanjutkan Belajar* dinamis berdasarkan materi belum selesai berikutnya, akses cepat resource hub, dan katalog modul dengan pencarian instan (`Ctrl+K`).
- **Dashboard Analitik & Kalender Belajar:** Ringkasan total menit belajar, persentase kelulusan kelas, dan Kalender Belajar Bulanan interaktif.
- **Modul Pembelajaran & Multi-Source Media Player:** Video YouTube embed, dokumen & video dari Supabase Storage, Google Drive preview, link eksternal, playlist episode di dalam player, serta pelacakan status selesai secara real-time.
- **Favorite & Simpan:** Bookmark modul dan materi dengan filter kategori.
- **Testimoni Member:** Ulasan alumni dengan rating bintang dan alur moderasi oleh Admin.
- **Panel Khusus Admin (4 Sub-Tab):** Kelola Modul & Materi (CRUD + upload ke Supabase Storage), Approval Member & Role, Rekap Progres Belajar + Export CSV, dan Moderasi Testimoni.

## Setup Cepat (Supabase + Vercel)
1. Buka **Supabase SQL Editor** di project Supabase Anda, lalu salin dan jalankan seluruh isi berkas [`supabase/migrations/0001_initial_schema.sql`](./supabase/migrations/0001_initial_schema.sql).
2. Salin `.env.example` menjadi `.env.local` (untuk lokal) dan masukkan variabel yang sama di **Vercel Project Settings -> Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. Daftar akun pertama Anda di halaman `/login` (tab **Daftar Akun**), lalu jalankan 1 baris SQL berikut di Supabase SQL Editor untuk mengaktifkannya sebagai Admin:
   ```sql
   UPDATE public.profiles
   SET role = 'Admin', status_akun = 'Active'
   WHERE email = 'email-admin-anda@gmail.com';
   ```
4. Jalankan lokal:
   ```bash
   npm install
   npm run dev
   ```
