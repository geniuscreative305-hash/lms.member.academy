export type UserRole = 'Admin' | 'Member';
export type AccountStatus = 'Active' | 'Pending' | 'Suspended' | 'Rejected' | 'Inactive';
export type ModuleStatus = 'Publish' | 'Draft';
export type LessonSourceType =
  | 'video'
  | 'pdf'
  | 'doc'
  | 'article'
  | 'YouTube'
  | 'StorageFile'
  | 'DriveFile'
  | 'LinkEksternal'
  | 'PDF'
  | 'Docx'
  | 'Excel';
export type FavoriteType = 'Modul' | 'Materi' | 'Snippet';
export type ModerationStatus = 'Approved' | 'Pending' | 'Rejected';

export interface UserProfile {
  id: string;
  userCode: string;
  nama: string;
  username: string;
  email: string;
  role: UserRole;
  whatsapp: string;
  avatarUrl: string;
  status: AccountStatus;
  tanggalDaftar: string;
  isDemo?: boolean;
}

export interface LessonItem {
  id: string;
  lessonCode: string;
  moduleId: string;
  judul: string;
  tipeSumber: LessonSourceType;
  urlSumber: string;
  storagePath: string;
  durasi: number;
  durationLabel: string;
  catatan: string;
  content: string;
  urutan: number;
  selesai: boolean;
}

export interface ModuleWithLessons {
  id: string;
  moduleCode: string;
  judul: string;
  kategori: string;
  deskripsi: string;
  coverImage: string;
  badgeText: string;
  totalDurationLabel: string;
  richContent: string;
  urutan: number;
  status: ModuleStatus;
  totalMateri: number;
  selesaiMateri: number;
  persenSelesai: number;
  totalDurasi: number;
  materiList: LessonItem[];
}

export interface CatalogResponse {
  success: boolean;
  data: ModuleWithLessons[];
  categories: Record<string, number>;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  message?: string;
}

export interface NextLessonSummary {
  id: string;
  moduleId: string;
  moduleCode: string;
  moduleJudul: string;
  moduleDeskripsi: string;
  moduleKategori: string;
  moduleDurationLabel: string;
  judul: string;
  catatan: string;
  durasi: number;
}

export interface ModuleProgressSummary {
  id: string;
  moduleCode: string;
  judul: string;
  kategori: string;
  totalMateri: number;
  selesaiMateri: number;
  persenSelesai: number;
  totalDurasi: number;
}

export interface DashboardData {
  totalWaktuMenit: number;
  totalMateri: number;
  totalSelesai: number;
  persenKelulusan: number;
  activeCalendarDates: Record<string, number>;
  nextMateri: NextLessonSummary | null;
  moduleSummaries: ModuleProgressSummary[];
  adminWhatsapp: string;
}

export interface FavoriteItem {
  id: string;
  favoriteCode: string;
  tipe: FavoriteType;
  targetId: string;
  moduleId?: string;
  judul: string;
  deskripsi: string;
  extraMeta?: {
    lang?: string;
    code?: string;
    moduleTitle?: string;
  };
  tanggal: string;
}

export interface TestimonialItem {
  id: string;
  testimonialCode: string;
  userId: string | null;
  nama: string;
  profesi: string;
  isi: string;
  rating: number;
  status: ModerationStatus;
  tanggal: string;
}

export interface StudentRecapItem {
  id: string;
  userCode: string;
  nama: string;
  username: string;
  email: string;
  role: UserRole;
  whatsapp: string;
  avatarUrl: string;
  status: AccountStatus;
  tanggalDaftar: string;
  materiSelesai: number;
  totalMateri: number;
  persen: number;
}
