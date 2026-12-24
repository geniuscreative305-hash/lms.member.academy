# PRD: ACADEMY AI - LEARNING MANAGEMENT SYSTEM (LMS) MENTORING PRIVAT

================================================================================
ZONA ATAS: SPESIFIKASI KEBUTUHAN PRODUK (BLUEPRINT AWAL)
================================================================================

## 1. NAMA PROJEK & PROBLEM STATEMENT
- **Nama Aplikasi:** Academy AI (LMS Mentoring & Kelas Khusus Privat)
- **Problem Statement:**
  Proses bimbingan belajar dan mentoring privat daring kerap tercecer jika materi video, dokumen (PDF/Word/Excel), progres belajar siswa, kalender keaktifan, bookmark materi favorit, dan ulasan/testimoni tidak terpusat dalam satu ekosistem yang terintegrasi. Dibutuhkan sebuah web app LMS berkinerja tinggi, responsif di semua perangkat (HP, tablet, laptop/PC), bertema modern Dark Elegan Minimalis beraksen Emerald (#00E599), gratis tanpa biaya server bulanan, serta terhubung langsung ke basis data Google Sheets dan media storage Google Drive.

## 2. PERAN PENGGUNA (MULTI-ROLE)
1. **Siswa / Member (Peserta Mentoring):**
   - Registrasi mandiri (Sign Up) dengan status awal "Pending".
   - Login setelah akun disetujui/diaktifkan Admin.
   - Mengakses Halaman Home (Lanjutkan Belajar, Quick Resource Hub, Progress Overview).
   - Mengakses Dashboard Pribadi (Total jam/menit belajar, persentase kelulusan, Kalender Belajar Bulanan interaktif, rekap modul).
   - Membuka Modul Pembelajaran (Filter kategori, pencarian materi, pemutar video/dokumen reader, tandai materi selesai).
   - Menyimpan item ke "Favorite & Simpan" (bookmark materi, modul, snippet panduan).
   - Mengirim Testimoni & Ulasan hasil belajar.
   - Manajemen Profil Siswa (nama, kontak, ganti password).
2. **Admin / Mentor:**
   - Memiliki hak akses penuh ke Halaman Khusus Admin.
   - Mengelola Pengguna (Approval pendaftaran siswa baru dari Pending ke Active, ubah role, reset akun).
   - Mengelola Modul & Materi (Tambah modul baru, upload file dokumen PDF/Word/Excel/video langsung ke Google Drive atau input Link Eksternal YouTube/Vimeo, edit, dan hapus materi).
   - Memantau Rekap Progres Belajar seluruh siswa secara real-time.
   - Moderasi Testimoni (Approve/Reject atau Featured testimoni untuk ditampilkan di beranda/halaman ulasan).
   - Ekspor Laporan Data Siswa & Progres Belajar ke format Excel/CSV.

## 3. ARSITEKTUR & LINGKUNGAN KERJA
- **Platform:** Google Apps Script (GAS) Web App Standalone.
- **Frontend:** Single-Page Application (SPA) responsif modern berbasis Semantic HTML5, Vanilla Modern CSS3, dan Vanilla JavaScript (ES6+).
- **Backend:** Google Apps Script (`code.gs` sebagai API controller & router, `setup.gs` untuk migrasi idempoten database).
- **Database:** Google Sheets (akses via Apps Script SpreadsheetApp dengan Index-Based Column Mapping).
- **File Storage:** Google Drive (folder otomatis "Academy AI Storage" untuk menampung file upload PDF, DOCX, XLSX, Media via base64 upload controller).
- **Format Berkas:**
  - `code.gs`: Backend Controller, Authentication, CRUD Modul/Materi, Progress Tracking, Drive Upload Service.
  - `setup.gs`: Inisialisasi Database Google Sheets, migrasi aman (Safe Migration), dan penyiapan sampel data default.
  - `index.html`: Antarmuka SPA lengkap terstruktur, responsif untuk Desktop, Tablet, dan Mobile.

## 4. ALUR KERJA APLIKASI (USER FLOW)
1. **Alur Autentikasi:**
   - Pengguna membuka Web App -> Ditampilkan Halaman Login & Sign Up modern.
   - Siswa baru mengisi Form Registrasi (Nama Lengkap, Email/Username, Password, Nomor WhatsApp, Alasan Bergabung).
   - Data tersimpan di sheet `Users` dengan status `Pending`.
   - Admin login -> membuka tab Approval Siswa -> mengklik "Aktivasi Akun" -> status berubah menjadi `Active`.
   - Siswa login menggunakan kredensial -> Sistem memvalidasi sesi dan memuat tampilan sesuai role.
2. **Alur Belajar Siswa:**
   - Masuk ke **Home**: Melihat banner kartu "Lanjutkan Belajar" dari materi terakhir yang belum tuntas, kartu Quick Access, dan progres belajar umum.
   - Masuk ke **Modul Pembelajaran**: Memilih modul berdasarkan kategori (Antigravity IDE, Umum, Gemini Web, dll), melihat daftar materi beserta durasi, dan membuka materi.
   - Saat membuka materi: Menonton video embed atau membuka viewer dokumen (PDF, Word, Excel, Link Eksternal). Siswa dapat menekan tombol **"Tandai Selesai"**.
   - Sistem secara otomatis mencatat ke sheet `ProgresBelajar`, memperbarui total menit belajar, menaikkan persentase kelulusan, dan menyalakan tanggal hijau di **Kalender Belajar Bulanan** pada Dashboard.
   - Siswa dapat menekan ikon bookmark untuk menyimpan modul/materi ke tab **Favorite & Simpan**.
   - Siswa dapat membuka tab **Testimoni** untuk membagikan kisah sukses & pencapaian belajar mereka.
3. **Alur Kerja Admin:**
   - Admin membuka tombol "Panel Admin" pada header/sidebar.
   - Menambah Modul baru (Kode Modul otomatis, Judul, Kategori, Deskripsi, Thumbnail/Ikon).
   - Menambah Materi di dalam Modul: Memilih file dari komputer/HP (PDF/Word/Excel/Gambar) yang langsung diunggah ke Google Drive ATAU memasukkan Link Eksternal (YouTube, Google Drive URL, Dokumen luar).
   - Memantau rekap aktivitas siswa di Kalender dan tabel progres.
   - Menyetujui testimoni alumni agar tampil di publik.

## 5. DESAIN BASIS DATA (GOOGLE SHEETS)
*Catatan: Sesuai standar ZettBOT, nama sheet TIDAK MENGGUNAKAN underscore (`_`). Kolom diakses berbasis Indeks Array (0-based Index).*

1. **Sheet `Users`:**
   - `[0] ID_User` (String, format: `USR-2026-001`)
   - `[1] NamaLengkap` (String)
   - `[2] Username` (String, unik)
   - `[3] Password` (String, auth hash/plain)
   - `[4] Role` (String: `Admin` / `Siswa`)
   - `[5] WhatsApp` (String)
   - `[6] StatusAkun` (String: `Active` / `Pending` / `Suspended`)
   - `[7] TanggalDaftar` (String, ISO format)

2. **Sheet `Modul`:**
   - `[0] ID_Modul` (String, format: `MOD-2026-001`)
   - `[1] JudulModul` (String)
   - `[2] Kategori` (String: `Antigravity IDE`, `Umum`, `Gemini Web`, `AI Mentoring`, dll)
   - `[3] Deskripsi` (String)
   - `[4] Urutan` (Number)
   - `[5] TotalMateri` (Number)
   - `[6] TotalDurasiMenit` (Number)
   - `[7] StatusModul` (String: `Publish` / `Draft`)

3. **Sheet `Materi`:**
   - `[0] ID_Materi` (String, format: `MAT-2026-001`)
   - `[1] ID_Modul` (String, relasi ke `Modul`)
   - `[2] JudulMateri` (String)
   - `[3] TipeSumber` (String: `YouTube`, `DriveFile`, `LinkEksternal`, `PDF`, `Docx`, `Excel`)
   - `[4] UrlSumber` (String, URL video atau Link Google Drive / Eksternal)
   - `[5] FileDriveID` (String, ID file jika diunggah langsung ke Google Drive)
   - `[6] DurasiMenit` (Number)
   - `[7] CatatanMateri` (String)
   - `[8] Urutan` (Number)

4. **Sheet `ProgresBelajar`:**
   - `[0] ID_Progres` (String, format: `PRG-2026-001`)
   - `[1] ID_User` (String)
   - `[2] ID_Modul` (String)
   - `[3] ID_Materi` (String)
   - `[4] StatusSelesai` (Boolean: `TRUE` / `FALSE`)
   - `[5] TanggalSelesai` (String, format: `YYYY-MM-DD`)
   - `[6] Timestamp` (String)

5. **Sheet `Favorit`:**
   - `[0] ID_Favorit` (String, format: `FAV-2026-001`)
   - `[1] ID_User` (String)
   - `[2] TipeItem` (String: `Modul` / `Materi` / `Snippet`)
   - `[3] TargetID` (String, ID_Modul atau ID_Materi)
   - `[4] JudulItem` (String)
   - `[5] DeskripsiSingkat` (String)
   - `[6] TanggalSimpan` (String)

6. **Sheet `Testimoni`:**
   - `[0] ID_Testimoni` (String, format: `TST-2026-001`)
   - `[1] ID_User` (String)
   - `[2] NamaSiswa` (String)
   - `[3] ProfesiAtauBisnis` (String)
   - `[4] IsiTestimoni` (String)
   - `[5] Rating` (Number, 1-5)
   - `[6] StatusModerasi` (String: `Approved` / `Pending` / `Rejected`)
   - `[7] TanggalKirim` (String)

7. **Sheet `Settings`:**
   - `[0] SettingKey` (String)
   - `[1] SettingValue` (String)

## 6. ATURAN VALIDASI & LOGIKA KHUSUS
- **Penomoran Otomatis:** Menggunakan format Prefix-Tahun-Urutan sekuensial (misal: `MOD-2026-001`, `MAT-2026-001`) dengan backend locking (`LockService`) anti tabrakan.
- **Index-Based Column Access:** Menjamin kode tidak rusak jika header di spreadsheet diubah gayanya oleh pengguna.
- **Client-Side In-Memory Cache:** Perpindahan menu antarmuka berjalan instan (0 detik) tanpa fetch berulang, dilengkapi tombol Refresh sinkronisasi data.
- **Penanganan File Upload:** File base64 dikirim ke backend Google Apps Script, disimpan di folder Drive "Academy AI - Materi", diubah permission-nya menjadi `Anyone with the link can view`, dan URL langsungnya disimpan ke database.
- **Kalender Belajar Bulanan:** Mengambil data log dari sheet `ProgresBelajar` berdasarkan `ID_User` dan menandai kotak tanggal dengan warna hijau menyala jika siswa aktif belajar pada tanggal tersebut.
- **Multi-Role Security:** Endpoint mutasi data (tambah modul, upload materi, approval akun, moderasi testimoni) divalidasi ketat di sisi backend agar hanya role `Admin` yang dapat mengeksekusi.

## 7. RENCANA ANTARMUKA (UI/UX)
- **Tema Visual:** Dark Elegan Minimalis dengan aksen Cyber Emerald (`#00E599` & `#10B981`), background Slate/Zinc pekat (`#0B0F17` / `#0F172A`), kartu modern berbingkai halus (`#1E293B`), tipografi Google Fonts Inter/Outfit.
- **Layout & Navigasi:**
  - Sidebar Navigasi Kiri: Logo Academy AI, Profil pengguna aktif dengan status badge, Navigasi Utama (Home, Dashboard, Modul Pembelajaran, Favorite & Simpan, Testimoni, + Panel Admin untuk Admin), tombol Collapse/Expand.
  - Topbar: Breadcrumbs halaman aktif, Search Bar instan (`Ctrl + K`), Role Badge, dan Tombol Logout.
  - Mobile Friendly: Header atas ringkas dengan tombol hamburger menu & Drawer navigasi bawah jempol (*bottom drawer*).
- **Halaman-Halaman Utama:**
  1. **Halaman Auth (Login & Sign Up):** Tab switch antara Masuk dan Daftar Akun Baru, validasi responsif.
  2. **Halaman Home:** Kartu Hero "Lanjutkan Belajar Sekarang", Akses Cepat & Resource Hub, Katalog Modul Rekomendasi, Bar Progres Belajar.
  3. **Halaman Dashboard:** Kartu Metrik Grid 2-Kolom (Total Waktu Belajar Menit/Jam & Status Kelulusan Kelas %), Kalender Belajar Bulanan Interaktif dengan tanggal aktif hijau, Rekap Kemajuan Detail per Modul.
  4. **Halaman Modul Pembelajaran:** Filter kategori pil (Semua, Antigravity IDE, Umum, Gemini Web, dll), Search bar real-time, Grid Kartu Modul interaktif dengan indikator penyelesaian, serta Modal Viewer Materi (Player Video / Dokumen Reader & checklist selesai).
  5. **Halaman Favorite & Simpan:** Filter tab (Semua, Materi/Video, Modul, Snippet Kode), daftar kartu favorit dengan aksi Hapus & Buka Materi, empty state elegan.
  6. **Halaman Testimoni:** Grid Kartu Ulasan Kisah Nyata Member, tombol "+ Tambah Testimoni Anda", modal form kirim review & rating bintang.
  7. **Halaman Khusus Admin:**
     - Tab 1: Kelola Modul & Materi (Form upload file dokumen/video ke Drive atau link eksternal, list editor).
     - Tab 2: Approval Siswa (Tabel pendaftaran baru, tombol aktivasi akun & ubah role).
     - Tab 3: Rekap Progres Belajar Siswa (Tabel capaian seluruh murid, filter, dan tombol Export CSV/Excel).
     - Tab 4: Moderasi Testimoni (Approve / Reject ulasan).

## 8. KRITERIA PENGUJIAN (TESTING CHECKLIST)
- [x] Pengguna baru dapat mendaftar (Sign Up) dan status tercatat sebagai `Pending`.
- [x] Admin dapat login dan mengaktifkan akun siswa menjadi `Active`.
- [x] Siswa aktif dapat login dan diarahkan ke Home dengan salam pembuka nama siswa.
- [x] Siswa dapat membuka Modul, memfilter kategori, mencari materi, dan membuka video/dokumen.
- [x] Siswa dapat menandai materi sebagai "Selesai" dan persentase serta Kalender Belajar otomatis terupdate.
- [x] Siswa dapat menyimpan materi/modul ke halaman Favorite & Simpan.
- [x] Siswa dapat mengirimkan testimoni baru.
- [x] Admin dapat membuat modul baru dan mengunggah materi (file langsung ke Google Drive atau URL eksternal).
- [x] Admin dapat melihat rekap progres seluruh siswa dan mengekspornya ke format CSV.
- [x] Tampilan responsif sempurna di perangkat HP, tablet, dan desktop tanpa layout pecah.

================================================================================
ZONA BAWAH: MASTER CONTEXT & LOGIKA SISTEM TERKINI (LIVING CONTEXT)
================================================================================

- **Status Arsitektur:** Next.js 15 (App Router, TypeScript, Tailwind CSS v4) + Supabase (PostgreSQL, Auth `@supabase/ssr`, Row Level Security, Storage bucket `materi-files`) — deploy di Vercel (`https://lmsmemberacademy.vercel.app/`) dari GitHub (`https://github.com/geniuscreative305-hash/lms.member.academy`).
- **Skema Database Aktif (Supabase Postgres — `supabase/migrations/0001_initial_schema.sql`):**
  - `public.profiles`: `id` (UUID FK `auth.users`), `user_code` (`USR-YYYY-NNN`), `nama_lengkap`, `username` (unique lower), `email` (unique lower), `role` (`Admin`/`Member`), `whatsapp`, `status_akun` (`Active`/`Pending`/`Suspended`), `created_at`, `updated_at`.
  - `public.modules`: `id` (UUID), `module_code` (`MOD-YYYY-NNN`), `judul`, `kategori`, `deskripsi`, `urutan`, `status` (`Publish`/`Draft`), `created_at`, `updated_at`.
  - `public.lessons`: `id` (UUID), `lesson_code` (`MAT-YYYY-NNN`), `module_id` (FK `modules` CASCADE), `judul`, `tipe_sumber` (`YouTube`/`StorageFile`/`DriveFile`/`LinkEksternal`/`PDF`/`Docx`/`Excel`), `url_sumber`, `storage_path`, `durasi_menit`, `catatan`, `urutan`, `created_at`, `updated_at`.
  - `public.learning_progress`: `id` (UUID), `progress_code` (`PRG-YYYY-NNN`), `user_id` (FK `profiles`), `module_id` (FK `modules`), `lesson_id` (FK `lessons`), `status_selesai`, `tanggal_selesai` (date Asia/Jakarta), `updated_at`, `UNIQUE (user_id, lesson_id)`.
  - `public.favorites`: `id` (UUID), `favorite_code` (`FAV-YYYY-NNN`), `user_id` (FK `profiles`), `tipe_item` (`Modul`/`Materi`/`Snippet`), `target_id` (UUID), `judul_item`, `deskripsi_singkat`, `created_at`, `UNIQUE (user_id, tipe_item, target_id)`.
  - `public.testimonials`: `id` (UUID), `testimonial_code` (`TST-YYYY-NNN`), `user_id` (FK `profiles` SET NULL), `nama_siswa`, `profesi_atau_bisnis`, `isi_testimoni`, `rating` (1-5), `status_moderasi` (`Approved`/`Pending`/`Rejected`), `created_at`.
  - `public.app_settings`: `setting_key` (PK), `setting_value`, `updated_at`.
  - `storage.buckets`: `materi-files` (public read untuk member aktif, upload/update/delete khusus Admin via RLS).
- **Logika Bisnis & Keamanan Aktif:**
  - **Auth & Session:** Supabase Auth dengan HTTP-only cookies (`@supabase/ssr`), mendukung login via Email maupun Username (server-side lookup via `SUPABASE_SERVICE_ROLE_KEY`). Pendaftar baru otomatis masuk status `Pending` hingga diaktifkan Admin.
  - **RLS & Authorization:** Helper `private.is_active_admin()` dan `private.is_active_user()` di private schema mencegah rekursi RLS dan tidak terekspos ke Data API. Seluruh API Admin (`/api/admin/*`) dan halaman `/admin` memverifikasi role `Admin` & status `Active` di server.
  - **Backend Search, Filter & Pagination:** Katalog modul (`/api/catalog`), daftar member (`/api/admin/users`), dan rekap progres (`/api/admin/recap`) mengeksekusi search, filter, dan pagination (`page`/`limit`) langsung di Postgres.
  - **Client-Side Cache & Optimistic UI:** `src/lib/cache.ts` menyediakan in-memory cache untuk perpindahan menu instan (0ms) dan otomatis invalidasi saat terjadi mutasi progres, favorit, testimoni, atau data admin.
- **Log Pembaruan Resmi:**
  - `v2.0.0`: Migrasi fondasi awal ke Next.js 15 + Supabase + Vercel (`https://lmsmemberacademy.vercel.app/`).
  - `v2.1.0`: Penyelarasan penuh dengan Script ID Apps Script asli (`1SI6tFVSz3WUQr-iMLtIzfQMVPCJlrxxe6CUeaZNkk--anFZu4y8iL6Ov`):
    * **Visual & Tema:** Deep Charcoal `#060a08` + Emerald `#00DC82` (Plus Jakarta Sans + JetBrains Mono), Constellation Ambient Grid, Glassmorphism Card, Avatar User, Progress Mini Pill di Home, dan tombol **Toggle Dark / Light Mode**.
    * **Split-Screen Course Player (`/learn/[moduleId]`):** Halaman belajar penuh 2 kolom (Kiri: Rich Content + Video/PDF/Drive + Terminal Code Block macOS dengan Salin & Simpan Snippet + Navigasi Sebelumnya / Selesai & Lanjut / Berikutnya; Kanan: Sidebar Kurikulum Kelas khusus modul aktif).
    * **Rich Content Engine (`src/lib/richtext.ts`):** Mendukung `[video]` bebas posisi, Heading H1–H4, Bold/Italic, Quote, List, Hyperlink, Auto-link, Highlight 5 warna (`[bg=...]`), 4 Perataan Teks (`[align=...]`), dan blok kode.
    * **Quick Demo Sandbox (`/login` & `/api/auth/demo`):** Tombol 1-klik Login Member/Admin Demo dengan Banner Sandbox dan kunci modul non-Umum tanpa pernah menyentuh data produksi Supabase.
    * **3 Menu Admin Terpisah:** `/admin/modules` (Reorder `▲/▼` + Dynamic Lesson Builder + Upload Supabase Storage + **RichArticleEditor** Toolbar & Live Pratinjau), `/admin/testimonials` (Moderasi Setujui/Tolak/Hapus), dan `/admin/members` (Filter `Semua / Pending / Aktif`, Setujui/Tolak/Nonaktifkan, Export CSV).
    * **Migrasi SQL Non-Destruktif:** `supabase/migrations/0002_upgrade_memberhub_v2.sql` menambah kolom `avatar_url`, `cover_image`, `badge_text`, `total_duration_label`, `rich_content`, `content`, `duration_label`, dan `extra_meta` tanpa menghapus data lama.
  - `v2.2.0`: Perbaikan Layout Desktop & Mobile (Android/iOS) serta Upgrade Notion-Style Split Editor:
    * **Desktop & Mobile (Android/iOS) Polish:** Penambahan `viewportFit: 'cover'`, `100dvh`, `env(safe-area-inset-*)`, input mobile `16px` anti-auto-zoom Safari iOS, touch target `>= 44px`, Mobile Bottom Navigation Bar 5-item di `PortalShell`, perbaikan kolom `whitespace-nowrap` (mencegah badge `Published` dan kode `MOD-XXXX` terpotong), serta Mobile Card List (`md:hidden`) untuk seluruh tabel Admin (`/admin/modules`, `/admin/testimonials`, `/admin/members`).
    * **Full-Workspace Modal & Notion-Style Split Editor (`RichArticleEditor`):** Modal Edit Modul & Materi diperluas menjadi workspace full-screen dengan Episode Rail + panel metadata collapsible; editor artikel memiliki Live Preview permanen di samping kanan (tab `[ Editor | Pratinjau ]` di mobile), perbaikan total bug kursor/scroll loncat ke bawah saat sisip `H2`/`JSON`/format (pelacakan `selectionRef` + `scrollTop` + `preventDefault` pada `mousedown` + custom dropdown tanpa curi fokus), Slash Commands ala Notion (`/h1`, `/h2`, `/h3`, `/json`, `/code`, `/video`, `/quote`, `/bullet`, `/bg`), pemilih bahasa kode (`JSON`, `JavaScript`, `Python`, `Prompt`, `HTML`, `CSS`, `SQL`), dan toggle **Wrap Code** pada blok kode di `RichContentView`.
  - `v2.3.0`: Optimasi Performa Muat Data Supabase & Public Branding Landing Page:
    * **Arsitektur Routing Terbaru:** `/` menjadi **Public Branding Landing Page** (Server Component + `unstable_cache` 60 detik untuk statistik, katalog preview `Publish` tanpa membocorkan konten berbayar, dan testimoni `Approved`); halaman Utama Portal LMS dipindahkan ke `/home` (dengan tombol dinamis *"Buka Portal LMS"* di Landing Page bagi pengguna yang sudah login).
    * **Optimasi Kecepatan Supabase (~85% Lebih Ringan & Zero Waterfall):**
      - `src/lib/portal-data.ts`: `getPortalBootstrapData(profile)` menghidrasi `dashboard`, `catalog` (kolom ringan), dan `favorites` secara paralel di Server Component `PortalLayout` dalam 1 siklus tanpa auth round-trip berulang.
      - `src/app/api/catalog/route.ts`: mode `summary` default tidak menarik kolom berat (`content`, `catatan`, `rich_content`), sedangkan parameter `moduleId=...&full=true` memuat isi materi penuh secara *on-demand* hanya saat membuka `/learn/[moduleId]` atau modal Edit Admin.
      - `src/middleware.ts`: fast-path 0ms untuk `/api/*` dan pengunjung publik di `/` tanpa cookie sesi Supabase.
      - `src/lib/cache.ts` & `src/components/ui/Skeletons.tsx`: SWR cache in-memory + `sessionStorage` per user dan Skeleton Shimmer responsif anti-false-empty-state.
    * **Landing Page Modern & Interaktif (`src/components/landing/LandingClient.tsx`):** Desain Dark/Light responsif penuh (Desktop, Android, iOS) selaras topik riil kelas (Skripsi, Tesis/Disertasi Kuantitatif & Kualitatif, Jurnal Scopus, Buku Ajar, Sitasi Mendeley Asli, Parafrase Anti-Turnitin/AI Detector), dilengkapi Scroll Progress Bar, Hero Interactive AI Showcase Tabs, Bento Grid dengan *cursor radial spotlight*, Interactive Curriculum Explorer live Supabase, Alur Belajar 4 Langkah, Testimoni Alumni, FAQ Accordion smooth, serta dukungan `prefers-reduced-motion`.
  - `v2.3.1`: Polish Layout, Typography & Neon Active Navbar Landing Page:
    * Menghapus kotak floating badge yang sebelumnya menimpa pil metrik di kartu Hero Showcase, menyeimbangkan proporsi Hero 1 layar penuh di desktop (`lg:min-h-[calc(100dvh-70px)]`), dan menambahkan `scroll-mt-24` pada seluruh section anchor.
    * Menyempurnakan tipografi editorial profesional (`clamp` fluid scale, `font-bold`, `tracking-[-0.03em]`, `text-balance`, `max-w-[54ch]`, `text-pretty`) serta efek **Active Neon Emerald Pill** (background + glow border + neon text shadow selaras Dark & Light Mode) pada menu navbar saat diklik maupun saat scroll-spy aktif.
  - `v2.3.2`: Fix Fixed Navbar, Hapus Eyebrow Pill Hero & Typing Effect Judul Hero:
    * Memperbaiki navbar yang hilang saat scroll dengan `fixed top-0 left-0 right-0 z-50` (+ `pt-[70px]`) dan mengganti `overflow-x: hidden` → `overflow-x: clip` pada `html, body` di `globals.css`.
    * Menghapus teks kecil eyebrow pill di atas judul Hero dan menambahkan animasi **Typing Effect** halus ber-kursor neon emerald (zero CLS dengan `min-h-[1.2em]` + dukungan `prefers-reduced-motion`) pada baris aksen judul Hero.
  - `v2.4.0`: Maksimalisasi Kecepatan Pindah Menu (0ms Instan) & Perbaikan Desain Mode Light/Terang (`/ui-styling`):
    * **Kecepatan Pindah Menu & Muat Data Maksimal:** Middleware RSC fast-path (`rsc=1`/`prefetch`) menghindari auth round-trip di setiap klik menu; `unstable_cache` 60 detik (`tags: ['catalog']`) + `revalidateTag('catalog')` di API mutasi Admin; penghapusan double-auth wrapper pada 3 halaman Admin + SWR `appCache` di `AdminModulesClient`, `AdminTestimonialsClient`, & `AdminMembersClient`; filter & pencarian 0ms di memori klien untuk `/home` & `/modul` (bootstrap limit 50 modul); hover prefetch konten penuh di `ModulCard`; serta `prefetch={true}` + *optimistic active highlight* di `PortalShell`.
    * **Desain Mode Light/Terang Modern (WCAG AA):** Palet porcelain `#F3F6F5`, kartu `#FFFFFF` berelevasi soft multi-layer shadow & hover shadow terang, `.filter-pill` / `.filter-pill-active` solid emerald, **Semantic Adaptive Badges** (`.badge-info`, `.badge-brand`, `.badge-warning`, `.badge-danger`, `.badge-neutral`) kontras ≥ 4.5:1, contrast rescue utility warna terang di `body.light-theme`, serta inline script anti-FOUC di `src/app/layout.tsx`.

