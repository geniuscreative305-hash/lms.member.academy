'use client';

import React, { useMemo, useState } from 'react';
import { Bookmark, Check, Copy, ExternalLink, FileText, WrapText } from 'lucide-react';
import { parseRichContentSegments } from '@/lib/richtext';
import { getMediaFileKind, toDrivePreviewUrl, toYouTubeEmbedUrl } from '@/lib/media';
import { useToast } from '@/components/ui/ToastProvider';

interface RichContentViewProps {
  content: string;
  mediaUrl?: string;
  mediaType?: string;
  moduleTitle?: string;
  onSaveSnippet?: (opts: { moduleTitle: string; lang: string; code: string }) => Promise<void> | void;
}

function MediaEmbed({ url, type }: { url: string; type?: string }) {
  const cleanUrl = (url || '').trim();
  if (!cleanUrl || cleanUrl === 'about:blank') return null;

  const ytEmbed =
    type === 'YouTube' ||
    type === 'video' ||
    cleanUrl.includes('youtube.com') ||
    cleanUrl.includes('youtu.be')
      ? toYouTubeEmbedUrl(cleanUrl)
      : null;

  if (ytEmbed) {
    return (
      <div className="my-4 w-full aspect-video rounded-xl overflow-hidden bg-black border border-white/10">
        <iframe
          key={ytEmbed}
          src={ytEmbed}
          title="Video Pembelajaran"
          className="w-full h-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      </div>
    );
  }

  const isDrive = type === 'DriveFile' || cleanUrl.includes('drive.google.com');
  const fileKind = getMediaFileKind(cleanUrl);

  if (fileKind === 'video') {
    return (
      <div className="my-4 w-full aspect-video rounded-xl overflow-hidden bg-black border border-white/10">
        <video key={cleanUrl} src={cleanUrl} controls className="w-full h-full" />
      </div>
    );
  }

  if (fileKind === 'image') {
    return (
      <div
        className="my-4 w-full rounded-xl overflow-hidden p-3 flex justify-center"
        style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-color)' }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cleanUrl} alt="Media Pembelajaran" className="max-h-[460px] object-contain rounded-lg" />
      </div>
    );
  }

  if (isDrive || fileKind === 'pdf' || type === 'pdf' || type === 'PDF') {
    const previewUrl = isDrive ? toDrivePreviewUrl(cleanUrl) : cleanUrl;
    return (
      <div className="my-4 space-y-2">
        <div className="w-full aspect-video rounded-xl overflow-hidden bg-black border border-white/10">
          <iframe key={previewUrl} src={previewUrl} title="Dokumen Materi" className="w-full h-full border-0" />
        </div>
        <div className="flex justify-end">
          <a
            href={cleanUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline-emerald !py-1.5 !px-3 !text-xs"
          >
            <span>Buka di Tab Baru / Unduh</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div
      className="my-4 rounded-xl p-6 text-center"
      style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-color)' }}
    >
      <div
        className="w-11 h-11 rounded-xl flex items-center justify-center mx-auto mb-3"
        style={{ background: 'var(--primary-subtle)', color: 'var(--primary)' }}
      >
        <FileText className="w-5 h-5" />
      </div>
      <div className="text-sm font-bold mb-1" style={{ color: 'var(--text-main)' }}>
        Resource Dokumen / Tautan Materi
      </div>
      <p className="text-xs mb-4" style={{ color: 'var(--text-body)' }}>
        Klik tombol di bawah untuk membuka atau mengunduh referensi materi ini.
      </p>
      <a
        href={cleanUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-emerald !py-2 !px-4 !text-xs"
      >
        <span>Buka Tautan Materi</span>
        <ExternalLink className="w-3.5 h-3.5" />
      </a>
    </div>
  );
}

function CodeBlockCard({
  lang,
  code,
  moduleTitle,
  onSaveSnippet,
}: {
  lang: string;
  code: string;
  moduleTitle: string;
  onSaveSnippet?: (opts: { moduleTitle: string; lang: string; code: string }) => Promise<void> | void;
}) {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [wrapLines, setWrapLines] = useState(true);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      showToast('Kode berhasil disalin ke clipboard!', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Gagal menyalin kode.', 'danger');
    }
  }

  async function handleSave() {
    if (!onSaveSnippet) return;
    await onSaveSnippet({ moduleTitle, lang, code });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div className="my-4 rounded-xl overflow-hidden border border-white/10 bg-[#070c0a] shadow-lg">
      <div className="flex flex-wrap items-center justify-between px-4 py-2.5 bg-[#0d1612] border-b border-white/[0.07] gap-2">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#27C93F]" />
          </div>
          <span className="text-[11px] font-mono font-semibold text-slate-400 tracking-wider uppercase">
            {lang}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setWrapLines((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11.5px] font-semibold bg-white/[0.05] hover:bg-[#00DC82]/15 text-slate-300 hover:text-[#00DC82] border border-white/[0.08] transition-colors cursor-pointer"
            title="Toggle Wrap Baris (ala Notion)"
          >
            <WrapText className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{wrapLines ? 'Wrap: On' : 'Wrap: Off'}</span>
          </button>
          {onSaveSnippet && (
            <button
              type="button"
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11.5px] font-semibold bg-white/[0.05] hover:bg-[#00DC82]/15 text-slate-300 hover:text-[#00DC82] border border-white/[0.08] transition-colors cursor-pointer"
            >
              {saved ? <Check className="w-3.5 h-3.5 text-[#00DC82]" /> : <Bookmark className="w-3.5 h-3.5" />}
              <span>{saved ? 'Tersimpan' : 'Simpan'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11.5px] font-semibold bg-white/[0.05] hover:bg-[#00DC82]/15 text-slate-300 hover:text-[#00DC82] border border-white/[0.08] transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#00DC82]" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Tersalin!' : 'Salin'}</span>
          </button>
        </div>
      </div>

      <pre
        className={`p-4 overflow-x-auto text-[12.5px] leading-relaxed font-mono text-emerald-100/95 ${
          wrapLines ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
        }`}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function RichContentView({
  content,
  mediaUrl = '',
  mediaType = 'video',
  moduleTitle = 'Academy AI',
  onSaveSnippet,
}: RichContentViewProps) {
  const hasMedia = Boolean(mediaUrl && mediaUrl.trim() && mediaUrl.trim() !== 'about:blank');

  const segments = useMemo(
    () => parseRichContentSegments(content, hasMedia),
    [content, hasMedia]
  );

  if (segments.length === 0) {
    return (
      <div className="py-10 text-center text-sm italic" style={{ color: 'var(--text-muted)' }}>
        Materi ini belum memiliki artikel tertulis atau video.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {segments.map((seg, idx) => {
        if (seg.type === 'video') {
          return <MediaEmbed key={`media-${idx}`} url={mediaUrl} type={mediaType} />;
        }
        if (seg.type === 'code') {
          return (
            <CodeBlockCard
              key={`code-${idx}`}
              lang={seg.lang}
              code={seg.code}
              moduleTitle={moduleTitle}
              onSaveSnippet={onSaveSnippet}
            />
          );
        }
        return (
          <div
            key={`html-${idx}`}
            className="rich-content-prose"
            dangerouslySetInnerHTML={{ __html: seg.html }}
          />
        );
      })}
    </div>
  );
}
