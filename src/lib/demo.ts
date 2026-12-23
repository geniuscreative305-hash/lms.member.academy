import type { UserProfile } from '@/types/lms';

export const DEMO_COOKIE_NAME = 'academy_ai_demo_role';

export function buildDemoUser(role: 'Admin' | 'Member'): UserProfile {
  if (role === 'Admin') {
    return {
      id: 'DEMO-ADMIN',
      userCode: 'DEMO-ADM',
      nama: 'Demo Administrator',
      username: 'demo.admin',
      email: 'demo.admin@academy.ai',
      role: 'Admin',
      whatsapp: '',
      avatarUrl: 'https://api.dicebear.com/7.x/bottts/svg?seed=AdminDemo',
      status: 'Active',
      tanggalDaftar: new Date().toISOString().slice(0, 10),
      isDemo: true,
    };
  }
  return {
    id: 'DEMO-MEMBER',
    userCode: 'DEMO-MBR',
    nama: 'Demo Member',
    username: 'demo.member',
    email: 'demo.member@academy.ai',
    role: 'Member',
    whatsapp: '',
    avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=MemberDemo',
    status: 'Active',
    tanggalDaftar: new Date().toISOString().slice(0, 10),
    isDemo: true,
  };
}

export function getUnlockedDemoModuleId(
  modules: Array<{ id: string; kategori: string }>
): string | null {
  for (const m of modules) {
    const cat = (m.kategori || '').trim().toLowerCase();
    if (cat === 'umum' || cat.includes('umum')) {
      return m.id;
    }
  }
  return modules.length > 0 ? modules[0].id : null;
}

export function isModuleLockedForDemo(
  user: UserProfile | null,
  moduleId: string,
  modules: Array<{ id: string; kategori: string }>
): boolean {
  if (!user || !user.isDemo) return false;
  const allowedId = getUnlockedDemoModuleId(modules);
  return moduleId !== allowedId;
}

export function getAvatarUrl(name: string, avatarUrl?: string, role?: string): string {
  if (avatarUrl && avatarUrl.trim()) return avatarUrl.trim();
  const seed = encodeURIComponent(name || 'AcademyAI');
  if (role === 'Admin') {
    return `https://api.dicebear.com/7.x/bottts/svg?seed=${seed}`;
  }
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`;
}
