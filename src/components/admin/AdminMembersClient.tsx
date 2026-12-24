'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { appCache } from '@/lib/cache';
import { useToast } from '@/components/ui/ToastProvider';
import type { AccountStatus, StudentRecapItem, UserRole } from '@/types/lms';

export function AdminMembersClient({
  currentAdminId,
  isDemo,
}: {
  currentAdminId: string;
  isDemo: boolean;
}) {
  const { showToast } = useToast();

  const [members, setMembers] = useState<StudentRecapItem[]>(() => {
    const cached = appCache.get<{ data: StudentRecapItem[] }>('admin:members::1');
    return cached?.data || [];
  });
  const [counts, setCounts] = useState(() => {
    const cached = appCache.get<{ counts?: { all: number; pending: number; active: number } }>(
      'admin:members::1'
    );
    return cached?.counts || { all: 0, pending: 0, active: 0 };
  });
  const [filter, setFilter] = useState<'' | 'Pending' | 'Active'>('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(() => !appCache.get('admin:members::1'));

  const loadMembers = useCallback(async (force = false) => {
    const cacheKey = `admin:members:${filter}:${search}:${page}`;
    const cached = appCache.get<{
      data: StudentRecapItem[];
      counts?: { all: number; pending: number; active: number };
      totalPages?: number;
    }>(cacheKey);
    if (cached && !force) {
      setMembers(cached.data);
      if (cached.counts) setCounts(cached.counts);
      if (cached.totalPages) setTotalPages(cached.totalPages);
      setLoading(false);
    } else if (!cached) {
      setLoading(true);
    }
    try {
      const params = new URLSearchParams({
        status: filter,
        search,
        page: String(page),
        limit: '20',
      });
      const res = await fetch(`/api/admin/users?${params.toString()}`, { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json.success) {
        const list = (json.data || []) as StudentRecapItem[];
        const nextTotalPages = json.pagination?.totalPages || 1;
        setMembers(list);
        if (json.counts) setCounts(json.counts);
        setTotalPages(nextTotalPages);
        appCache.set(cacheKey, { data: list, counts: json.counts, totalPages: nextTotalPages });
      }
    } catch {
      if (!cached) showToast('Gagal memuat data member.', 'danger');
    } finally {
      setLoading(false);
    }
  }, [filter, page, search, showToast]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  async function handleUpdate(
    userId: string,
    payload: { status?: AccountStatus; role?: UserRole }
  ) {
    if (isDemo) {
      setMembers((prev) =>
        prev.map((m) =>
          m.id === userId
            ? {
                ...m,
                status: payload.status || m.status,
                role: payload.role || m.role,
              }
            : m
        )
      );
      showToast('Status member diperbarui (Simulasi Mode Demo Sandbox).', 'info');
      return;
    }

    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, ...payload }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast(json.message || 'Gagal memperbarui status member.', 'danger');
        return;
      }
      showToast(json.message, 'success');
      await loadMembers();
    } catch {
      showToast('Kesalahan jaringan saat memperbarui status member.', 'danger');
    }
  }

  function handleExportCsv() {
    if (isDemo) {
      showToast('Export CSV hanya tersedia pada akun Admin resmi.', 'info');
      return;
    }
    const params = new URLSearchParams({ format: 'csv', search });
    window.open(`/api/admin/recap?${params.toString()}`, '_blank');
    showToast('Mengunduh rekap progres member (CSV)...', 'success');
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center px-3 py-1 rounded-full bg-sky-500/15 text-sky-400 text-[10.5px] font-bold uppercase tracking-wider mb-2">
            Panel Admin
          </div>
          <h1 className="text-[24px] sm:text-[28px] font-extrabold" style={{ color: 'var(--text-main)' }}>
            Monitoring Siswa &amp; Persetujuan Member
          </h1>
          <p className="text-[13.5px] mt-1" style={{ color: 'var(--text-body)' }}>
            Kelola permohonan pendaftaran siswa baru dan pantau keaktifan belajar kelas.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="btn-outline-emerald !py-2 !px-4 !text-xs shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>Export Rekap CSV</span>
        </button>
      </div>

      {/* Filter Pills + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: '', label: `Semua Member (${counts.all})` },
              { key: 'Pending', label: `Menunggu Persetujuan (${counts.pending})` },
              { key: 'Active', label: `Aktif (${counts.active})` },
            ] as const
          ).map((pill) => (
            <button
              key={pill.key || 'all'}
              type="button"
              onClick={() => {
                setFilter(pill.key);
                setPage(1);
              }}
              className="px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer"
              style={
                filter === pill.key
                  ? {
                      background: 'var(--primary-subtle)',
                      borderColor: 'var(--primary)',
                      color: 'var(--primary)',
                    }
                  : {
                      background: 'var(--bg-card)',
                      borderColor: 'var(--border-color)',
                      color: 'var(--text-body)',
                    }
              }
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="relative min-w-[230px] flex-1 max-w-xs">
          <Search
            className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Cari nama, email, username..."
            className="input-dark !pl-10 !py-2 !text-xs"
          />
        </div>
      </div>

      {/* Desktop Table (md+) */}
      <div className="hidden md:block surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="app-table">
            <thead>
              <tr>
                <th className="w-[105px]">ID Siswa</th>
                <th>Nama Lengkap</th>
                <th>Email &amp; WA</th>
                <th className="w-[105px]">Role</th>
                <th className="w-[115px]">Materi</th>
                <th className="w-[155px]">Kelulusan</th>
                <th className="w-[95px]">Status</th>
                <th className="w-[155px]" style={{ textAlign: 'right' }}>
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-10" style={{ color: 'var(--text-muted)' }}>
                    Memuat data member...
                  </td>
                </tr>
              ) : members.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-10" style={{ color: 'var(--text-muted)' }}>
                    Tidak ada member dalam kategori ini.
                  </td>
                </tr>
              ) : (
                members.map((m) => {
                  const isSelf = m.id === currentAdminId;
                  const cleanWa = (m.whatsapp || '').replace(/[^0-9]/g, '');
                  const waHref = cleanWa.startsWith('0')
                    ? `https://wa.me/62${cleanWa.slice(1)}`
                    : `https://wa.me/${cleanWa}`;

                  return (
                    <tr key={m.id}>
                      <td className="col-nowrap">
                        <code className="text-xs font-bold" style={{ color: 'var(--primary)' }}>
                          {m.userCode}
                        </code>
                      </td>
                      <td className="font-bold" style={{ color: 'var(--text-main)' }}>
                        {m.nama}
                      </td>
                      <td>
                        <div className="text-xs">{m.email}</div>
                        {cleanWa && (
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] hover:underline"
                            style={{ color: 'var(--primary)' }}
                          >
                            {m.whatsapp}
                          </a>
                        )}
                      </td>
                      <td className="col-nowrap">
                        <select
                          value={m.role}
                          disabled={isSelf}
                          onChange={(e) =>
                            void handleUpdate(m.id, { role: e.target.value as UserRole })
                          }
                          className="rounded-lg px-2 py-1 text-xs outline-none disabled:opacity-50"
                          style={{
                            background: 'var(--bg-surface)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-main)',
                          }}
                        >
                          <option value="Member">Member</option>
                          <option value="Admin">Admin</option>
                        </select>
                      </td>
                      <td className="col-nowrap text-xs">
                        {m.materiSelesai}/{m.totalMateri} Materi
                      </td>
                      <td className="min-w-[140px]">
                        <div className="flex items-center gap-2">
                          <div
                            className="flex-1 h-2 rounded-full overflow-hidden"
                            style={{ background: 'var(--bg-surface)' }}
                          >
                            <div
                              className="h-full rounded-full"
                              style={{ width: `${m.persen}%`, background: 'var(--primary)' }}
                            />
                          </div>
                          <span className="text-xs font-bold" style={{ color: 'var(--primary)' }}>
                            {m.persen}%
                          </span>
                        </div>
                      </td>
                      <td className="col-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            m.status === 'Active'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : m.status === 'Pending'
                                ? 'bg-amber-500/15 text-amber-400'
                                : 'bg-red-500/15 text-red-400'
                          }`}
                        >
                          {m.status === 'Active' ? 'Aktif' : m.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }} className="col-nowrap">
                        {isSelf ? (
                          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                            Akun Anda
                          </span>
                        ) : m.status === 'Pending' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleUpdate(m.id, { status: 'Active' })}
                              className="btn-emerald !py-1 !px-2.5 !text-xs !rounded-lg"
                            >
                              Setujui
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleUpdate(m.id, { status: 'Rejected' })}
                              className="px-2.5 py-1 rounded-lg text-xs font-bold bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 cursor-pointer"
                            >
                              Tolak
                            </button>
                          </div>
                        ) : m.status === 'Active' ? (
                          <button
                            type="button"
                            onClick={() => void handleUpdate(m.id, { status: 'Inactive' })}
                            className="btn-outline !py-1 !px-2.5 !text-xs !rounded-lg"
                          >
                            Nonaktifkan
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleUpdate(m.id, { status: 'Active' })}
                            className="btn-emerald !py-1 !px-2.5 !text-xs !rounded-lg"
                          >
                            Aktifkan
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards (< md) */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="surface-card p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            Memuat data member...
          </div>
        ) : members.length === 0 ? (
          <div className="surface-card p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            Tidak ada member dalam kategori ini.
          </div>
        ) : (
          members.map((m) => {
            const isSelf = m.id === currentAdminId;
            return (
              <div key={m.id} className="surface-card p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-sm truncate" style={{ color: 'var(--text-main)' }}>
                      {m.nama}
                    </div>
                    <div className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                      {m.email}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                      m.status === 'Active'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : m.status === 'Pending'
                          ? 'bg-amber-500/15 text-amber-400'
                          : 'bg-red-500/15 text-red-400'
                    }`}
                  >
                    {m.status === 'Active' ? 'Aktif' : m.status}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <div
                    className="flex-1 h-2 rounded-full overflow-hidden"
                    style={{ background: 'var(--bg-surface)' }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${m.persen}%`, background: 'var(--primary)' }}
                    />
                  </div>
                  <span className="font-bold" style={{ color: 'var(--primary)' }}>
                    {m.materiSelesai}/{m.totalMateri} ({m.persen}%)
                  </span>
                </div>

                {!isSelf && (
                  <div className="flex items-center gap-2 pt-2" style={{ borderTop: '1px solid var(--border-color)' }}>
                    {m.status === 'Pending' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleUpdate(m.id, { status: 'Active' })}
                          className="flex-1 min-h-[44px] btn-emerald !py-2 !text-xs !rounded-xl"
                        >
                          Setujui
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleUpdate(m.id, { status: 'Rejected' })}
                          className="flex-1 min-h-[44px] rounded-xl text-xs font-bold bg-red-500/15 text-red-400 border border-red-500/30 cursor-pointer"
                        >
                          Tolak
                        </button>
                      </>
                    ) : m.status === 'Active' ? (
                      <button
                        type="button"
                        onClick={() => void handleUpdate(m.id, { status: 'Inactive' })}
                        className="flex-1 min-h-[44px] btn-outline !py-2 !text-xs !rounded-xl"
                      >
                        Nonaktifkan
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void handleUpdate(m.id, { status: 'Active' })}
                        className="flex-1 min-h-[44px] btn-emerald !py-2 !text-xs !rounded-xl"
                      >
                        Aktifkan
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="btn-outline !py-1.5 !px-3 !text-xs"
          >
            Sebelumnya
          </button>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Halaman {page} dari {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="btn-outline !py-1.5 !px-3 !text-xs"
          >
            Berikutnya
          </button>
        </div>
      )}
    </div>
  );
}
