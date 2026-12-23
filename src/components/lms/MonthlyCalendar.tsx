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
          <CalendarIcon className="w-5 h-5" style={{ color: 'var(--primary)' }} />
          <h3 className="text-[16px] font-extrabold" style={{ color: 'var(--text-main)' }}>
            Kalender Belajar Bulanan
          </h3>
          <span
            className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
            style={{
              background: 'var(--primary-subtle)',
              border: '1px solid var(--primary-border)',
              color: 'var(--primary)',
            }}
          >
            {activeDaysCount} Hari Belajar Bulan Ini
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs" style={{ color: 'var(--text-body)' }}>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={prevMonth}
              className="p-1.5 rounded-lg transition-colors cursor-pointer"
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-main)',
              }}
              aria-label="Bulan sebelumnya"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="font-bold min-w-[110px] text-center" style={{ color: 'var(--text-main)' }}>
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              className="p-1.5 rounded-lg transition-colors cursor-pointer"
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-main)',
              }}
              aria-label="Bulan berikutnya"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-3">
            <span className="flex items-center gap-1.5">
              <span
                className="w-3.5 h-3.5 rounded"
                style={{ background: 'var(--primary)', boxShadow: '0 0 8px var(--primary-glow)' }}
              />
              Aktif Belajar
            </span>
            <span className="flex items-center gap-1.5">
              <span
                className="w-3.5 h-3.5 rounded"
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-color)' }}
              />
              Istirahat
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {DAY_NAMES.map((d) => (
          <div
            key={d}
            className="text-center text-[10.5px] sm:text-[11.5px] font-bold pb-2 uppercase"
            style={{ color: 'var(--text-muted)' }}
          >
            {d}
          </div>
        ))}

        {Array.from({ length: leadingBlanks }).map((_, i) => (
          <div
            key={`blank-${i}`}
            className="rounded-xl min-h-[48px] sm:min-h-[58px] opacity-30"
            style={{ background: 'var(--bg-surface)' }}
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
            className="rounded-xl min-h-[48px] sm:min-h-[58px] p-1.5 sm:p-2 flex flex-col justify-between text-left border transition-all cursor-pointer"
            style={
              d.isLearned
                ? {
                    background: 'var(--primary-subtle)',
                    borderColor: 'var(--primary)',
                    boxShadow: '0 0 12px var(--primary-glow)',
                  }
                : d.isToday
                  ? {
                      background: 'var(--bg-surface)',
                      borderColor: '#38BDF8',
                    }
                  : {
                      background: 'var(--bg-surface)',
                      borderColor: 'var(--border-color)',
                    }
            }
          >
            <div className="flex items-center justify-between gap-1 w-full">
              <span
                className="text-[11.5px] sm:text-[13px] font-bold"
                style={{ color: d.isLearned ? 'var(--primary)' : 'var(--text-main)' }}
              >
                {d.day}
              </span>
              {d.isToday && (
                <span className="text-[8px] font-extrabold text-sky-400">HARI INI</span>
              )}
            </div>
            {d.isLearned && (
              <span className="text-[9px] font-bold truncate" style={{ color: 'var(--primary)' }}>
                ● {d.lessonsDone} materi
              </span>
            )}
          </button>
        ))}
      </div>

      <p className="text-[11.5px] mt-3.5" style={{ color: 'var(--text-muted)' }}>
        ⓘ Setiap kali Anda menuntaskan materi, tanggal hari ini akan otomatis berubah menjadi hijau!
      </p>
    </div>
  );
}
