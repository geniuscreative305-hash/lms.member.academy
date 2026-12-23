'use client';

import React from 'react';
import { CheckCircle2, ChevronRight, Clock } from 'lucide-react';
import { usePortal } from '@/components/lms/PortalContext';
import { MonthlyCalendar } from '@/components/lms/MonthlyCalendar';
import { formatDuration } from '@/lib/media';

export default function DashboardPage() {
  const { dashboard, openModule } = usePortal();

  const totalMenit = dashboard?.totalWaktuMenit ?? 0;
  const totalMateri = dashboard?.totalMateri ?? 0;
  const totalSelesai = dashboard?.totalSelesai ?? 0;
  const persen = dashboard?.persenKelulusan ?? 0;
  const summaries = dashboard?.moduleSummaries ?? [];

  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <div
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10.5px] font-bold uppercase tracking-wider mb-2"
          style={{
            background: 'var(--primary-subtle)',
            border: '1px solid var(--primary-border)',
            color: 'var(--primary)',
          }}
        >
          Analitik Personal Siswa
        </div>
        <h1 className="text-[24px] sm:text-[28px] font-extrabold" style={{ color: 'var(--text-main)' }}>
          Dashboard Belajar Saya
        </h1>
        <p className="text-[13.5px] mt-1" style={{ color: 'var(--text-body)' }}>
          Pantau konsistensi belajar, total jam tontonan, dan lencana pencapaian Anda.
        </p>
      </div>

      {/* 2-Column Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="surface-card p-6 flex items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Total Waktu Belajar
            </div>
            <div
              className="text-[30px] sm:text-[34px] font-extrabold leading-tight"
              style={{ color: 'var(--primary)' }}
            >
              {formatDuration(totalMenit)}
            </div>
            <p className="text-xs mt-1.5" style={{ color: 'var(--text-body)' }}>
              Total durasi materi video tuntas dipelajari dari awal kelas.
            </p>
          </div>
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center shrink-0"
            style={{
              background: 'var(--primary-subtle)',
              border: '1px solid var(--primary-border)',
              color: 'var(--primary)',
            }}
          >
            <Clock className="w-7 h-7" />
          </div>
        </div>

        <div className="surface-card p-6 flex items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Status Kelulusan Kelas
            </div>
            <div
              className="text-[30px] sm:text-[34px] font-extrabold leading-tight"
              style={{ color: 'var(--primary)' }}
            >
              {persen}%
            </div>
            <p className="text-xs mt-1.5" style={{ color: 'var(--text-body)' }}>
              {totalSelesai} dari {totalMateri} Materi Selesai
            </p>
          </div>
          <div
            className="w-[76px] h-[76px] rounded-full flex items-center justify-center font-extrabold text-[15px] shrink-0"
            style={{
              background: `conic-gradient(var(--primary) ${persen * 3.6}deg, rgba(148,163,184,0.2) 0deg)`,
              padding: '4px',
              color: 'var(--primary)',
            }}
          >
            <div
              className="w-full h-full rounded-full flex items-center justify-center"
              style={{ background: 'var(--bg-surface)' }}
            >
              {persen}%
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Monthly Learning Calendar */}
      <MonthlyCalendar activeDates={dashboard?.activeCalendarDates || {}} />

      {/* Kemajuan Detail per Modul */}
      <div className="space-y-3">
        <div
          className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider"
          style={{ color: 'var(--primary)' }}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Kemajuan Detail per Modul</span>
        </div>

        <div className="space-y-3">
          {summaries.length === 0 ? (
            <div className="surface-card p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Belum ada modul yang tersedia.
            </div>
          ) : (
            summaries.map((m) => (
              <div key={m.id} className="surface-card p-4 sm:p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-bold text-[13.5px]" style={{ color: 'var(--text-main)' }}>
                      {m.judul}
                    </span>
                    <span className="ml-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                      ({m.kategori})
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-extrabold" style={{ color: 'var(--primary)' }}>
                      {m.persenSelesai}% ({m.selesaiMateri}/{m.totalMateri} Selesai)
                    </span>
                    <button
                      type="button"
                      onClick={() => openModule(m.id)}
                      className="btn-outline-emerald !py-1 !px-2.5 !text-xs !rounded-lg"
                    >
                      <span>Buka</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-surface)' }}>
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${m.persenSelesai}%`,
                      background: 'linear-gradient(90deg, #10B981 0%, var(--primary) 100%)',
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
