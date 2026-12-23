'use client';

import React from 'react';
import { CheckCircle2, Clock, ChevronRight } from 'lucide-react';
import { usePortal } from '@/components/lms/PortalContext';
import { MonthlyCalendar } from '@/components/lms/MonthlyCalendar';
import { formatDuration } from '@/lib/media';

export default function DashboardPage() {
  const { dashboard, openPlayerById } = usePortal();

  const totalMenit = dashboard?.totalWaktuMenit ?? 0;
  const totalMateri = dashboard?.totalMateri ?? 0;
  const totalSelesai = dashboard?.totalSelesai ?? 0;
  const persen = dashboard?.persenKelulusan ?? 0;
  const summaries = dashboard?.moduleSummaries ?? [];

  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00E599]/15 border border-[#00E599]/60 text-[#00E599] text-[10.5px] font-bold uppercase tracking-wider mb-2">
          Analitik Personal Member
        </div>
        <h1 className="font-heading text-[24px] sm:text-[28px] font-bold text-white">
          Dashboard Belajar Saya
        </h1>
        <p className="text-[13.5px] text-slate-400 mt-1">
          Pantau konsistensi belajar, total durasi tontonan, dan progres penyelesaian setiap modul.
        </p>
      </div>

      {/* 2-Column Metrics Grid (Standar ZettBOT: Grid 2 Kolom anti-tumpuk) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="surface-card p-6 flex items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Total Waktu Belajar
            </div>
            <div className="font-heading text-[30px] sm:text-[34px] font-extrabold text-[#00E599] leading-tight">
              {formatDuration(totalMenit)}
            </div>
            <p className="text-xs text-slate-400 mt-1.5">
              Total durasi materi video & modul yang telah Anda tuntaskan
            </p>
          </div>
          <div className="w-14 h-14 rounded-full bg-[#00E599]/10 border border-[#00E599]/30 flex items-center justify-center text-[#00E599] shrink-0">
            <Clock className="w-7 h-7" />
          </div>
        </div>

        <div className="surface-card p-6 flex items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              Status Kelulusan Kelas
            </div>
            <div className="font-heading text-[30px] sm:text-[34px] font-extrabold text-[#00E599] leading-tight">
              {persen}%
            </div>
            <p className="text-xs text-slate-400 mt-1.5">
              {totalSelesai} dari {totalMateri} Materi Selesai
            </p>
          </div>
          <div
            className="w-[74px] h-[74px] rounded-full flex items-center justify-center font-heading font-extrabold text-[15px] text-[#00E599] shrink-0"
            style={{
              background: `conic-gradient(#00E599 ${persen * 3.6}deg, #1E293B 0deg)`,
              padding: '4px',
            }}
          >
            <div className="w-full h-full rounded-full bg-[#0B111D] flex items-center justify-center">
              {persen}%
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Monthly Learning Calendar */}
      <MonthlyCalendar activeDates={dashboard?.activeCalendarDates || {}} />

      {/* Rekap Progres per Modul */}
      <div className="surface-card overflow-hidden">
        <div className="px-6 py-4 border-b border-[#1E293B] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#00E599]" />
            <h3 className="font-heading text-[15.5px] font-bold text-white">
              Rekap Kemajuan per Modul
            </h3>
          </div>
          <span className="text-xs text-slate-400">{summaries.length} Modul Aktif</span>
        </div>

        <div className="overflow-x-auto">
          <table className="app-table">
            <thead>
              <tr>
                <th>Kode</th>
                <th>Judul Modul</th>
                <th>Kategori</th>
                <th>Capaian</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {summaries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center text-slate-400 py-8">
                    Belum ada modul yang tersedia.
                  </td>
                </tr>
              ) : (
                summaries.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <code className="text-xs text-sky-400">{m.moduleCode}</code>
                    </td>
                    <td className="font-semibold text-white">{m.judul}</td>
                    <td>
                      <span className="px-2 py-0.5 rounded bg-[#00E599]/10 text-[#00E599] text-[11px] font-semibold">
                        {m.kategori}
                      </span>
                    </td>
                    <td className="min-w-[180px]">
                      <div className="flex items-center gap-2.5">
                        <div className="flex-1 h-2 rounded-full bg-[#1E293B] overflow-hidden">
                          <div
                            className="h-full bg-[#00E599] transition-all duration-300"
                            style={{ width: `${m.persenSelesai}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-[#00E599] shrink-0">
                          {m.selesaiMateri}/{m.totalMateri} ({m.persenSelesai}%)
                        </span>
                      </div>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => void openPlayerById(m.id)}
                        className="btn-outline-emerald !py-1 !px-2.5 !text-xs !rounded-lg"
                      >
                        <span>Buka</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
