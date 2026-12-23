'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Bookmark,
  Home,
  LogOut,
  Menu,
  Play,
  RefreshCw,
  Search,
  Settings,
  Star,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/lms/BrandLogo';
import { usePortal } from '@/components/lms/PortalContext';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useToast } from '@/components/ui/ToastProvider';

const NAV_ITEMS = [
  { href: '/', label: 'Home', title: 'Kurikulum', icon: Home, adminOnly: false },
  { href: '/dashboard', label: 'Dashboard', title: 'Data Belajar', icon: BarChart3, adminOnly: false },
  { href: '/modul', label: 'Modul Pembelajaran', title: 'Modul Pembelajaran', icon: Play, adminOnly: false },
  { href: '/favorit', label: 'Favorite & Simpan', title: 'Koleksi Favorit', icon: Bookmark, adminOnly: false },
  { href: '/testimoni', label: 'Testimoni', title: 'Cerita & Testimoni', icon: Star, adminOnly: false },
  { href: '/admin', label: 'Panel Admin', title: 'Panel Khusus Admin', icon: Settings, adminOnly: true },
];

export function PortalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loadingSync, refreshAll } = usePortal();
  const { showToast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const shortName = (user.nama || user.username || 'Member').trim().split(/\s+/)[0];
  const avatarLetter = shortName.charAt(0).toUpperCase() || 'M';

  const currentNav =
    NAV_ITEMS.find((item) =>
      item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
    ) || NAV_ITEMS[0];

  // Keyboard shortcut Ctrl+K / Cmd+K menuju pencarian modul
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        router.push('/modul?focus=search');
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [router]);

  async function handleConfirmLogout() {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      showToast('Anda telah berhasil keluar.', 'info');
      router.push('/login');
      router.refresh();
    } catch {
      showToast('Gagal keluar dari sesi.', 'danger');
      setLoggingOut(false);
    }
  }

  return (
    <div className="min-h-screen flex bg-[#070B11] text-[#F8FAFC] relative">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-[260px] bg-[#0A0F18] border-r border-[#1E293B] flex flex-col transition-transform duration-200 md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0 shadow-[10px_0_30px_rgba(0,0,0,0.8)]' : '-translate-x-full'
        }`}
      >
        <div className="h-[68px] flex items-center justify-between px-5 border-b border-[#1E293B]">
          <BrandLogo subtitle="MEMBER HUB" />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-white"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 pt-6 pb-2 text-[10.5px] font-bold tracking-[0.08em] uppercase text-slate-500">
          Navigasi Utama
        </div>

        <nav className="flex-1 overflow-y-auto px-3 space-y-1">
          {NAV_ITEMS.filter((item) => !item.adminOnly || user.role === 'Admin').map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] transition-all border ${
                  isActive
                    ? 'bg-[#00E599]/[0.08] border-[#00E599]/30 text-[#00E599] font-semibold shadow-[0_0_15px_rgba(0,229,153,0.06)]'
                    : 'border-transparent text-slate-400 hover:bg-white/[0.03] hover:text-slate-100 font-medium'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer User Pill */}
        <div className="p-3.5 border-t border-[#1E293B] bg-black/25 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#1E293B] border-[1.5px] border-[#00E599] flex items-center justify-center text-[#00E599] font-bold text-[13px] shrink-0">
              {avatarLetter}
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-white truncate">{shortName}</div>
              <div className="text-[10.5px] text-[#00E599] flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00E599] shadow-[0_0_6px_#00E599]" />
                <span>{user.role}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLogoutModalOpen(true)}
            className="p-2 rounded-lg bg-[#0F172A] border border-[#1E293B] text-slate-300 hover:border-red-400/50 hover:text-red-400 transition-colors cursor-pointer shrink-0"
            title="Keluar"
            aria-label="Keluar dari akun"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0 md:ml-[260px] min-h-screen">
        {/* Sticky Topbar */}
        <header className="sticky top-0 z-30 h-[68px] bg-[#070B11]/85 backdrop-blur-md border-b border-[#1E293B] px-4 sm:px-7 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 rounded-lg text-slate-200 hover:bg-white/[0.05] cursor-pointer"
              aria-label="Buka navigasi"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="font-heading text-[16px] font-semibold text-white truncate">
              {currentNav.title}
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
            <button
              type="button"
              onClick={() => router.push('/modul?focus=search')}
              className="hidden sm:flex items-center gap-2 bg-[#0B111D] border border-[#1E293B] hover:border-[#00E599]/40 rounded-full px-3.5 py-1.5 text-[12.5px] text-slate-400 hover:text-white transition-all cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Cari materi...</span>
              <span className="ml-1 px-1.5 py-0.5 rounded bg-[#1E293B] border border-slate-700 text-[10px] font-mono text-slate-400">
                Ctrl K
              </span>
            </button>

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#0F172A]/90 border border-[#1E293B] text-[12.5px]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00E599] shadow-[0_0_6px_#00E599]" />
              <span className="font-medium text-slate-100 max-w-[110px] truncate">
                {shortName}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                void refreshAll().then(() => showToast('Data berhasil disinkronkan.', 'success'));
              }}
              disabled={loadingSync}
              className="p-2 rounded-lg bg-[#0F172A] border border-[#1E293B] text-slate-300 hover:border-[#00E599] hover:text-[#00E599] transition-colors cursor-pointer disabled:opacity-60"
              title="Sinkronisasi Data"
              aria-label="Sinkronisasi Data"
            >
              <RefreshCw className={`w-4 h-4 ${loadingSync ? 'animate-spin text-[#00E599]' : ''}`} />
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 w-full max-w-[1400px] mx-auto p-4 sm:p-7">{children}</main>
      </div>

      <ConfirmModal
        open={logoutModalOpen}
        title="Keluar dari Sesi Belajar?"
        description="Anda akan keluar dari akun Academy AI di perangkat ini dan diarahkan kembali ke halaman login."
        confirmLabel="Ya, Keluar"
        cancelLabel="Tetap di Sini"
        variant="danger"
        loading={loggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutModalOpen(false)}
      />
    </div>
  );
}
