'use client';

import React, { useState } from 'react';
import { Star, X } from 'lucide-react';
import { useToast } from '@/components/ui/ToastProvider';

interface TestimoniModalProps {
  open: boolean;
  userName: string;
  isDemo?: boolean;
  onClose: () => void;
  onSubmitted: () => void;
}

export function TestimoniModal({
  open,
  userName,
  isDemo = false,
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

    if (isDemo) {
      showToast('Testimoni berhasil dikirim (Simulasi Mode Demo Sandbox — tidak disimpan ke server).', 'info');
      setProfesi('');
      setRating(5);
      setIsi('');
      onClose();
      return;
    }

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
      <div className="w-full max-w-lg surface-card shadow-2xl overflow-hidden animate-fade-in">
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: '1px solid var(--border-color)' }}
        >
          <h3 className="text-[17px] font-extrabold" style={{ color: 'var(--text-main)' }}>
            Bagikan Pengalaman Belajar
          </h3>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="cursor-pointer"
            style={{ color: 'var(--text-muted)' }}
            aria-label="Tutup modal testimoni"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-body)' }}>
              Nama Anda
            </label>
            <input type="text" value={userName} readOnly className="input-dark opacity-75" />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-body)' }}>
              Profesi / Batch Belajar
            </label>
            <input
              type="text"
              value={profesi}
              onChange={(e) => setProfesi(e.target.value)}
              placeholder="Contoh: Freelance Developer / Member Batch 1"
              required
              className="input-dark"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-body)' }}>
              Rating Kepuasan
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-2 rounded-lg border transition-all cursor-pointer"
                  style={
                    star <= rating
                      ? {
                          background: 'rgba(245, 158, 11, 0.15)',
                          borderColor: 'rgba(245, 158, 11, 0.45)',
                          color: '#F59E0B',
                        }
                      : {
                          background: 'var(--bg-surface)',
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-muted)',
                        }
                  }
                >
                  <Star className="w-4 h-4" fill={star <= rating ? 'currentColor' : 'none'} />
                </button>
              ))}
              <span className="text-xs ml-1" style={{ color: 'var(--text-muted)' }}>
                {rating}/5
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-body)' }}>
              Cerita / Kisah Keberhasilan Anda
            </label>
            <textarea
              rows={4}
              value={isi}
              onChange={(e) => setIsi(e.target.value)}
              placeholder="Ceritakan bagaimana modul di Academy AI membantu Anda menyelesaikan projek atau meningkatkan skill..."
              required
              minLength={10}
              className="input-dark resize-none"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-emerald w-full">
            {submitting ? 'Mengirimkan...' : 'Kirim Testimoni'}
          </button>
        </form>
      </div>
    </div>
  );
}
