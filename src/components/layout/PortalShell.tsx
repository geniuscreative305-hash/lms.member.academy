'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Bookmark,
  Edit3,
  Home,
  Info,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  PlayCircle,
  RefreshCw,
  Search,
  Star,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/lms/BrandLogo';
import { usePortal } from '@/components/lms/PortalContext';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { useToast } from '@/components/ui/ToastProvider';

const MEMBER_NAV = [
  { href: '/home', label: 'Home', title: 'Kurikulum', icon: Home },
  { href: '/dashboard', label: 'Dashboard', title: 'Data Belajar', icon: BarChart3 },
  { href: '/modul', label: 'Modul Pembelajaran', title: 'Modul Pembelajaran', icon: PlayCircle },
  { href: '/favorit', label: 'Favorite & Simpan', title: 'Koleksi Favorit', icon: Bookmark },
  { href: '/testimoni', label: 'Testimoni', title: 'Cerita & Testimoni', icon: Star },
];

const ADMIN_NAV = [
  { href: '/admin/modules', label: 'Kelola Modul', title: 'Admin • Kelola Modul', icon: Edit3 },
  {
    href: '/admin/testimonials',
    label: 'Moderasi Testimoni',
    title: 'Admin • Moderasi Testimoni',
    icon: MessageSquare,
  },
  { href: '/admin/members', label: 'Monitor Siswa', title: 'Admin • Monitor Siswa', icon: Users },
];

export function PortalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loadingSync, isLightTheme, toggleTheme, refreshAll } = usePortal();
  const { showToast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [pendingPath, setPendingPath] = useState<string | null>(null);

  useEffect(() => {
    setPendingPath(null);
  }, [pathname]);

  const effectivePath = pendingPath || pathname;

  const allNav = [...MEMBER_NAV, ...ADMIN_NAV];
  const currentTitle = effectivePath.startsWith('/learn')
    ? 'Modul Pembelajaran'
    : allNav.find((item) =>
        item.href === '/home' ? effectivePath === '/home' : effectivePath.startsWith(item.href)
      )?.title || 'Kurikulum';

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
      showToast('Anda telah keluar dari aplikasi.', 'info');
      router.push('/login');
      router.refresh();
    } catch {
      showToast('Gagal keluar dari sesi.', 'danger');
      setLoggingOut(false);
    }
  }

  return (
    <div className="min-h-[100dvh] flex relative z-[1]" style={{ color: 'var(--text-main)' }}>
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-[264px] max-w-[84vw] flex flex-col transition-transform duration-200 md:translate-x-0 safe-top safe-bottom ${
          sidebarOpen ? 'translate-x-0 shadow-[10px_0_30px_rgba(0,0,0,0.8)]' : '-translate-x-full'
        }`}
        style={{
          backgroundColor: 'var(--bg-sidebar)',
          borderRight: '1px solid var(--border-color)',
        }}
      >
        <div
          className="h-[70px] flex items-center justify-between px-5"
          style={{ borderBottom: '1px solid var(--border-color)' }}
        >
          <Link href="/home" onClick={() => setSidebarOpen(false)}>
            <BrandLogo subtitle="MEMBER HUB" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden p-1.5 rounded-lg"
            style={{ color: 'var(--text-body)' }}
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <div
            className="px-2.5 pb-1.5 text-[10.5px] font-bold uppercase tracking-[1px]"
            style={{ color: 'var(--text-muted)' }}
          >
            Navigasi Utama
          </div>

          {MEMBER_NAV.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === '/home'
                ? effectivePath === '/home'
                : item.href === '/modul'
                  ? effectivePath.startsWith('/modul') || effectivePath.startsWith('/learn')
                  : effectivePath.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                onClick={() => {
                  setPendingPath(item.href);
                  setSidebarOpen(false);
                }}
                className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] transition-all border"
                style={
                  isActive
                    ? {
                        background: 'var(--primary-subtle)',
                        borderColor: 'var(--primary-border)',
                        color: 'var(--primary)',
                        fontWeight: 700,
                      }
                    : {
                        borderColor: 'transparent',
                        color: 'var(--text-body)',
                        fontWeight: 500,
                      }
                }
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}

          {user.role === 'Admin' && (
            <div className="pt-5 space-y-1">
              <div
                className="px-2.5 pb-1.5 text-[10.5px] font-bold uppercase tracking-[1px]"
                style={{ color: 'var(--accent-gold)' }}
              >
                Administrator
              </div>
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                const isActive = effectivePath.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={true}
                    onClick={() => {
                      setPendingPath(item.href);
                      setSidebarOpen(false);
                    }}
                    className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] transition-all border"
                    style={
                      isActive
                        ? {
                            background: 'var(--primary-subtle)',
                            borderColor: 'var(--primary-border)',
                            color: 'var(--primary)',
                            fontWeight: 700,
                          }
                        : {
                            borderColor: 'transparent',
                            color: 'var(--text-body)',
                            fontWeight: 500,
                          }
                    }
                  >
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </nav>

        {/* Sidebar Footer Profile Card */}
        <div
          className="p-3.5 flex items-center justify-between gap-2.5"
          style={{ borderTop: '1px solid var(--border-color)' }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={user.avatarUrl}
                alt={user.nama}
                className="w-9 h-9 rounded-full object-cover"
                style={{ border: '1.5px solid var(--primary)', background: 'var(--bg-surface)' }}
              />
              <span
                className="w-2.5 h-2.5 rounded-full absolute bottom-0 right-0"
                style={{
                  background: 'var(--primary)',
                  border: '2px solid var(--bg-sidebar)',
                }}
              />
            </div>
            <div className="min-w-0">
              <div
                className="text-[13px] font-bold truncate"
                style={{ color: 'var(--text-main)' }}
              >
                {user.nama}
              </div>
              <div className="text-[11px]" style={{ color: 'var(--primary)' }}>
                {user.role}
                {user.isDemo ? ' (Demo)' : ''}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLogoutModalOpen(true)}
            className="p-2 rounded-lg transition-colors cursor-pointer shrink-0 hover:text-red-400"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-body)',
            }}
            title="Keluar"
            aria-label="Keluar"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Wrapper */}
      <div className="flex-1 flex flex-col min-w-0 md:ml-[264px] min-h-[100dvh]">
        {/* Top Header */}
        <header
          className="sticky top-0 z-30 min-h-[64px] sm:min-h-[70px] px-4 sm:px-7 flex items-center justify-between gap-3 backdrop-blur-md safe-top"
          style={{
            background: isLightTheme ? 'rgba(255,255,255,0.9)' : 'rgba(6, 10, 8, 0.88)',
            borderBottom: '1px solid var(--border-color)',
          }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl cursor-pointer -ml-2"
              style={{ color: 'var(--text-main)' }}
              aria-label="Buka menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div
              className="text-[15.5px] font-bold truncate"
              style={{ color: 'var(--text-main)' }}
            >
              {currentTitle}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Search Pill */}
            <button
              type="button"
              onClick={() => router.push('/modul?focus=search')}
              className="hidden sm:flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[12.5px] transition-all cursor-pointer"
              style={{
                background: 'var(--bg-input)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-body)',
              }}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Cari menu...</span>
              <span
                className="ml-1 px-1.5 py-0.5 rounded text-[10px] font-mono"
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-muted)',
                }}
              >
                Ctrl K
              </span>
            </button>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="min-w-[40px] min-h-[40px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-xl transition-colors cursor-pointer"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-body)',
              }}
              title={isLightTheme ? 'Ganti ke Tema Gelap' : 'Ganti ke Tema Terang'}
              aria-label="Ganti Tema"
            >
              {isLightTheme ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            {/* Refresh Sync */}
            <button
              type="button"
              onClick={() => {
                void refreshAll().then(() => showToast('Data berhasil disinkronkan!', 'success'));
              }}
              disabled={loadingSync}
              className="min-w-[40px] min-h-[40px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-xl transition-colors cursor-pointer disabled:opacity-60"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-body)',
              }}
              title="Refresh Data Server"
              aria-label="Refresh Data Server"
            >
              <RefreshCw
                className={`w-4 h-4 ${loadingSync ? 'animate-spin' : ''}`}
                style={loadingSync ? { color: 'var(--primary)' } : undefined}
              />
            </button>

            {/* User Pill */}
            <div
              onClick={() =>
                showToast(
                  `Akun Aktif: ${user.nama} (${user.role}${user.isDemo ? ' - Demo Sandbox' : ''})`,
                  'info'
                )
              }
              className="hidden md:flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full text-[12.5px] cursor-pointer"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={user.avatarUrl}
                alt={user.nama}
                className="w-6 h-6 rounded-full"
                style={{ border: '1px solid var(--primary)' }}
              />
              <span className="font-semibold max-w-[110px] truncate">{user.nama}</span>
            </div>

            {/* Header Logout */}
            <button
              type="button"
              onClick={() => setLogoutModalOpen(true)}
              className="min-w-[40px] min-h-[40px] sm:min-w-[36px] sm:min-h-[36px] flex items-center justify-center rounded-xl transition-colors cursor-pointer hover:text-red-400"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-body)',
              }}
              title="Logout"
              aria-label="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Demo Mode Sandbox Banner */}
        {user.isDemo && (
          <div className="px-4 sm:px-7 py-2.5 bg-amber-500/12 border-b border-amber-500/30 text-amber-300 text-xs flex items-center gap-2.5">
            <Info className="w-4 h-4 shrink-0 text-amber-400" />
            <span>
              <strong>Mode Demo Sandbox:</strong> Anda sedang menjelajahi simulasi fitur. Seluruh
              aktivitas belajar hanya tersimpan di memori browser Anda dan{' '}
              <em>tidak mengubah data admin/member resmi</em> di server.
            </span>
          </div>
        )}

        {/* Page Content (dengan bottom clearance untuk Mobile Bottom Nav) */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto p-4 sm:p-7 pb-24 md:pb-8">
          {children}
        </main>

        {/* Mobile Bottom Navigation Bar (Android & iOS One-Handed UX) */}
        <nav
          aria-label="Navigasi Mobile"
          className="md:hidden fixed bottom-0 left-0 right-0 z-30 backdrop-blur-lg safe-bottom"
          style={{
            background: isLightTheme ? 'rgba(255,255,255,0.95)' : 'rgba(9, 16, 13, 0.94)',
            borderTop: '1px solid var(--border-color)',
          }}
        >
          <div className="grid grid-cols-5 h-[60px] px-1">
            {[
              { href: '/home', label: 'Home', icon: Home },
              { href: '/dashboard', label: 'Dashboard', icon: BarChart3 },
              { href: '/modul', label: 'Modul', icon: PlayCircle },
              { href: '/favorit', label: 'Favorit', icon: Bookmark },
            ].map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/home'
                  ? effectivePath === '/home'
                  : item.href === '/modul'
                    ? effectivePath.startsWith('/modul') || effectivePath.startsWith('/learn')
                    : effectivePath.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  onClick={() => setPendingPath(item.href)}
                  className="flex flex-col items-center justify-center gap-1 min-h-[48px] text-[10.5px] font-semibold transition-colors"
                  style={{ color: isActive ? 'var(--primary)' : 'var(--text-muted)' }}
                >
                  <Icon className="w-5 h-5" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="flex flex-col items-center justify-center gap-1 min-h-[48px] text-[10.5px] font-semibold transition-colors cursor-pointer"
              style={{
                color: pathname.startsWith('/admin') ? 'var(--primary)' : 'var(--text-muted)',
              }}
            >
              <Menu className="w-5 h-5" />
              <span>Menu</span>
            </button>
          </div>
        </nav>
      </div>

      <ConfirmModal
        open={logoutModalOpen}
        title="Keluar dari Aplikasi?"
        description="Anda akan keluar dari sesi Academy AI dan diarahkan kembali ke halaman login."
        confirmLabel="Ya, Keluar"
        cancelLabel="Batal"
        variant="danger"
        loading={loggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutModalOpen(false)}
      />
    </div>
  );
}
