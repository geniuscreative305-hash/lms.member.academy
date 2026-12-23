'use client';

import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';

interface MonthlyCalendarProps {
  activeDates: Record<string, number>;
}

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const DAY_NAMES = ['SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB', 'MIN'];

export function MonthlyCalendar({ activeDates }: MonthlyCalendarProps) {
  const { showToast } = useToast();
  const now = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  const { leadingBlanks, days, activeDaysCount } = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const blanks = firstDay === 0 ? 6 : firstDay - 1;
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();

    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;

    let count = 0;
    const list = Array.from({ length: totalDays }, (_, idx) => {
      const day = idx + 1;
      const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(
        day
      ).padStart(2, '0')}`;
      const lessonsDone = activeDates[dateStr] || 0;
      const isLearned = lessonsDone > 0;
      if (isLearned) count += 1;
      return {
        day,
        dateStr,
        lessonsDone,
        isLearned,
        isToday: dateStr === todayStr,
      };
    });

    return { leadingBlanks: blanks, days: list, activeDaysCount: count };
  }, [activeDates, now, viewMonth, viewYear]);

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  return (
    <div className="surface-card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <CalendarIcon className="w-5 h-5 text-[#00E599]" />
          <h3 className="font-heading text-[16px] font-bold text-white">
            Kalender Belajar Bulanan
          </h3>
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#00E599]/10 border border-[#00E599]/30 text-[#00E599]">
            {activeDaysCount} Hari Belajar Bulan Ini
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={prevMonth}
              className="p-1.5 rounded-lg bg-[#0B111D] border border-[#1E293B] text-slate-300 hover:border-[#00E599] hover:text-[#00E599] transition-colors cursor-pointer"
              aria-label="Bulan sebelumnya"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="font-bold text-white min-w-[110px] text-center">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              className="p-1.5 rounded-lg bg-[#0B111D] border border-[#1E293B] text-slate-300 hover:border-[#00E599] hover:text-[#00E599] transition-colors cursor-pointer"
              aria-label="Bulan berikutnya"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-3">
            <span className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-[#00E599] shadow-[0_0_8px_rgba(0,229,153,0.3)]" />
              Aktif Belajar
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3.5 h-3.5 rounded bg-[#1E293B]" />
              Istirahat
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {DAY_NAMES.map((d) => (
          <div
            key={d}
            className="text-center text-[10.5px] sm:text-[11.5px] font-bold text-slate-500 pb-2 uppercase"
          >
            {d}
          </div>
        ))}

        {Array.from({ length: leadingBlanks }).map((_, i) => (
          <div
            key={`blank-${i}`}
            className="rounded-xl bg-[#0B111D]/40 border border-white/[0.02] min-h-[48px] sm:min-h-[58px]"
          />
        ))}

        {days.map((d) => (
          <button
            key={d.dateStr}
            type="button"
            onClick={() =>
              showToast(
                d.isLearned
                  ? `Tanggal ${d.dateStr}: Anda menuntaskan ${d.lessonsDone} materi belajar!`
                  : `Tanggal ${d.dateStr}: Belum ada materi yang ditandai selesai pada tanggal ini.`,
                d.isLearned ? 'success' : 'info'
              )
            }
            className={`rounded-xl min-h-[48px] sm:min-h-[58px] p-1.5 sm:p-2 flex flex-col justify-between text-left border transition-all cursor-pointer ${
              d.isLearned
                ? 'bg-[#064E3B]/40 border-[#00E599] shadow-[0_0_12px_rgba(0,229,153,0.12)]'
                : d.isToday
                  ? 'bg-[#0B111D] border-sky-400'
                  : 'bg-[#0B111D] border-white/[0.05] hover:border-slate-600'
            }`}
          >
            <span
              className={`text-[11.5px] sm:text-[13px] font-bold ${
                d.isLearned ? 'text-[#00E599]' : 'text-slate-100'
              }`}
            >
              {d.day}
            </span>
            {d.isLearned ? (
              <span className="text-[8px] sm:text-[9px] font-bold px-1 py-0.5 rounded bg-[#00E599] text-[#042516] self-start leading-none">
                SELESAI
              </span>
            ) : d.isToday ? (
              <span className="text-[8px] font-bold text-sky-400 leading-none">HARI INI</span>
            ) : null}
          </button>
        ))}
      </div>

      <p className="text-[11.5px] text-slate-500 mt-3.5">
        * Kotak bertanda hijau menandakan hari saat Anda menuntaskan materi belajar.
      </p>
    </div>
  );
}
