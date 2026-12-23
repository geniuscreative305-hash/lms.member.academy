'use client';

import React, { useState } from 'react';
import { Star, X } from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';

interface TestimoniModalProps {
  open: boolean;
  userName: string;
  onClose: () => void;
  onSubmitted: () => void;
}

export function TestimoniModal({
  open,
  userName,
  onClose,
  onSubmitted,
}: TestimoniModalProps) {
  const { showToast } = useToast();
  const [profesi, setProfesi] = useState('');
  const [rating, setRating] = useState(5);
  const [isi, setIsi] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/testimonials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profesi, rating, isi }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast(json.message || 'Gagal mengirim testimoni.', 'danger');
        return;
      }
      showToast(json.message, 'success');
      setProfesi('');
      setRating(5);
      setIsi('');
      onSubmitted();
      onClose();
    } catch {
      showToast('Koneksi bermasalah saat mengirim testimoni.', 'danger');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[1050] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-[20px] bg-[#0F172A] border border-[#1E293B] shadow-2xl overflow-hidden animate-fade-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1E293B]">
          <h3 className="font-heading text-[17px] font-bold text-white">
            Bagikan Cerita & Testimoni
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="text-slate-400 hover:text-white transition-colors cursor-pointer"
            aria-label="Tutup modal testimoni"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">
              Nama Anda
            </label>
            <input type="text" value={userName} readOnly className="input-dark opacity-75" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">
              Profesi / Web App yang Anda Bangun
            </label>
            <input
              type="text"
              value={profesi}
              onChange={(e) => setProfesi(e.target.value)}
              placeholder="Contoh: Pembuat Web App Kasir AI"
              required
              className="input-dark"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">
              Rating Pengalaman Belajar
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`p-2 rounded-lg border transition-all cursor-pointer ${
                    star <= rating
                      ? 'bg-[#00E599]/15 border-[#00E599]/50 text-[#00E599]'
                      : 'bg-[#0B111D] border-[#1E293B] text-slate-500'
                  }`}
                  aria-label={`Beri rating ${star} bintang`}
                >
                  <Star className="w-4 h-4" fill={star <= rating ? 'currentColor' : 'none'} />
                </button>
              ))}
              <span className="text-xs text-slate-400 ml-1">{rating}/5</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5">
              Kisah & Ulasan Anda
            </label>
            <textarea
              rows={4}
              value={isi}
              onChange={(e) => setIsi(e.target.value)}
              placeholder="Ceritakan bagaimana Academy AI membantu proses belajar Anda..."
              required
              minLength={10}
              className="input-dark resize-none"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-emerald w-full">
            {submitting ? 'Mengirimkan...' : 'Kirimkan Testimoni'}
          </button>
        </form>
      </div>
    </div>
  );
}
