'use client';

import React, { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Code2,
  Eye,
  EyeOff,
  Film,
  Highlighter,
  Italic,
  Link as LinkIcon,
} from 'lucide-react';
import { RichContentView } from '@/components/lms/RichContentView';

interface RichArticleEditorProps {
  value: string;
  onChange: (nextVal: string) => void;
  mediaUrl?: string;
  mediaType?: string;
}

const HL_COLORS = [
  { key: 'yellow', label: 'Kuning', bg: 'rgba(250,204,21,0.3)', text: '#FDE047' },
  { key: 'green', label: 'Hijau', bg: 'rgba(0,220,130,0.28)', text: '#6EE7B7' },
  { key: 'blue', label: 'Biru', bg: 'rgba(56,189,248,0.28)', text: '#7DD3FC' },
  { key: 'red', label: 'Merah', bg: 'rgba(239,68,68,0.28)', text: '#FCA5A5' },
  { key: 'purple', label: 'Ungu', bg: 'rgba(168,85,247,0.28)', text: '#D8B4FE' },
] as const;

export function RichArticleEditor({
  value,
  onChange,
  mediaUrl = '',
  mediaType = 'video',
}: RichArticleEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [hlOpen, setHlOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkLabel, setLinkLabel] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);

  function insertReplacement(
    build: (selected: string) => string
  ) {
    const ta = textareaRef.current;
    if (!ta) {
      onChange(value + build(''));
      return;
    }
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = value.slice(start, end);
    const replacement = build(selected);
    const next = value.slice(0, start) + replacement + value.slice(end);
    onChange(next);

    requestAnimationFrame(() => {
      ta.focus();
      const pos = start + replacement.length;
      ta.setSelectionRange(pos, pos);
    });
  }

  function handleFontSize(size: string) {
    if (!size) return;
    insertReplacement((sel) => {
      const inner = sel || 'Judul Teks';
      if (size === 'h1') return `# ${inner}\n`;
      if (size === 'h2') return `## ${inner}\n`;
      if (size === 'h3') return `### ${inner}\n`;
      return inner;
    });
  }

  function handleInsertLink() {
    const cleanUrl = linkUrl.trim();
    if (!cleanUrl || cleanUrl === 'https://') {
      setLinkOpen(false);
      return;
    }
    insertReplacement((sel) => {
      const label = linkLabel.trim() || sel || 'Klik Di Sini';
      return `[${label}](${cleanUrl})`;
    });
    setLinkUrl('https://');
    setLinkLabel('');
    setLinkOpen(false);
  }

  return (
    <div className="space-y-2">
      <div className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        <strong style={{ color: 'var(--text-main)' }}>Penempatan Video:</strong> Ketik{' '}
        <code className="px-1 py-0.5 rounded bg-white/10 text-[10.5px]">[video]</code> di posisi
        manapun untuk meletakkan pemutar video. Gunakan{' '}
        <code className="px-1 py-0.5 rounded bg-white/10 text-[10.5px]">```javascript ... ```</code>{' '}
        untuk blok kode terminal.
      </div>

      {/* Toolbar */}
      <div
        className="flex flex-wrap items-center gap-1.5 p-2 rounded-xl relative"
        style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-color)' }}
      >
        <select
          defaultValue=""
          onChange={(e) => {
            handleFontSize(e.target.value);
            e.target.value = '';
          }}
          className="px-2 py-1 rounded-lg text-[11.5px] font-semibold outline-none cursor-pointer"
          style={{
            background: 'var(--bg-input)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-main)',
          }}
          title="Ukuran Font"
        >
          <option value="">Ukuran Font</option>
          <option value="normal">Normal (14px)</option>
          <option value="h3">Subjudul (H3)</option>
          <option value="h2">Judul Sedang (H2)</option>
          <option value="h1">Judul Besar (H1)</option>
        </select>

        <button
          type="button"
          onClick={() => insertReplacement((sel) => `**${sel || 'teks tebal'}**`)}
          className="p-1.5 rounded-lg border border-transparent hover:border-emerald-500/40 cursor-pointer"
          style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}
          title="Bold"
        >
          <Bold className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={() => insertReplacement((sel) => `*${sel || 'teks miring'}*`)}
          className="p-1.5 rounded-lg border border-transparent hover:border-emerald-500/40 cursor-pointer"
          style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}
          title="Italic"
        >
          <Italic className="w-3.5 h-3.5" />
        </button>

        {/* Highlight Palette */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setHlOpen((v) => !v);
              setLinkOpen(false);
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11.5px] font-semibold cursor-pointer"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-main)',
            }}
          >
            <Highlighter className="w-3.5 h-3.5 text-amber-400" />
            <span>Latar Teks</span>
          </button>

          {hlOpen && (
            <div
              className="absolute left-0 top-full mt-1.5 z-30 flex items-center gap-1 p-1.5 rounded-xl shadow-xl"
              style={{
                background: 'var(--bg-sidebar)',
                border: '1px solid var(--border-color)',
              }}
            >
              {HL_COLORS.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => {
                    insertReplacement((sel) => `[bg=${c.key}]${sel || 'teks highlight'}[/bg]`);
                    setHlOpen(false);
                  }}
                  className="px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer"
                  style={{ background: c.bg, color: c.text }}
                >
                  {c.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Link Popover */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setLinkOpen((v) => !v);
              setHlOpen(false);
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11.5px] font-semibold cursor-pointer"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-main)',
            }}
          >
            <LinkIcon className="w-3.5 h-3.5" />
            <span>Link</span>
          </button>

          {linkOpen && (
            <div
              className="absolute left-0 top-full mt-1.5 z-30 w-64 p-3 rounded-xl shadow-2xl space-y-2"
              style={{
                background: 'var(--bg-sidebar)',
                border: '1px solid var(--border-color)',
              }}
            >
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://contoh.com"
                className="input-dark !py-1.5 !text-xs"
              />
              <input
                type="text"
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                placeholder="Teks tautan (opsional)"
                className="input-dark !py-1.5 !text-xs"
              />
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setLinkOpen(false)}
                  className="btn-outline !py-1 !px-2.5 !text-[11px]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleInsertLink}
                  className="btn-emerald !py-1 !px-2.5 !text-[11px]"
                >
                  Sisipkan
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Align Buttons */}
        <div className="flex items-center gap-1 ml-1">
          {(
            [
              { dir: 'left', icon: AlignLeft, title: 'Rata Kiri' },
              { dir: 'center', icon: AlignCenter, title: 'Rata Tengah' },
              { dir: 'right', icon: AlignRight, title: 'Rata Kanan' },
              { dir: 'justify', icon: AlignJustify, title: 'Rata Kanan-Kiri' },
            ] as const
          ).map(({ dir, icon: Icon, title }) => (
            <button
              key={dir}
              type="button"
              onClick={() =>
                insertReplacement(
                  (sel) => `[align=${dir}]${sel || 'Tulis teks paragraf Anda di sini...'}[/align]\n`
                )
              }
              className="p-1.5 rounded-lg cursor-pointer"
              style={{ background: 'var(--bg-card)', color: 'var(--text-body)' }}
              title={title}
            >
              <Icon className="w-3.5 h-3.5" />
            </button>
          ))}
        </div>

        {/* Insert [video] & Code */}
        <button
          type="button"
          onClick={() => insertReplacement(() => '\n[video]\n')}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11.5px] font-semibold cursor-pointer"
          style={{
            background: 'var(--primary-subtle)',
            color: 'var(--primary)',
            border: '1px solid var(--primary-border)',
          }}
        >
          <Film className="w-3.5 h-3.5" />
          <span>[video]</span>
        </button>

        <button
          type="button"
          onClick={() =>
            insertReplacement(
              (sel) => `\n\`\`\`javascript\n${sel || 'console.log("Halo Academy AI");'}\n\`\`\`\n`
            )
          }
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11.5px] font-semibold cursor-pointer"
          style={{
            background: 'var(--primary-subtle)',
            color: 'var(--primary)',
            border: '1px solid var(--primary-border)',
          }}
        >
          <Code2 className="w-3.5 h-3.5" />
          <span>Kode</span>
        </button>

        {/* Live Preview Toggle */}
        <button
          type="button"
          onClick={() => setPreviewOpen((v) => !v)}
          className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11.5px] font-bold cursor-pointer"
          style={
            previewOpen
              ? { background: 'var(--primary)', color: '#060a08' }
              : {
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-main)',
                }
          }
        >
          {previewOpen ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          <span>{previewOpen ? 'Tutup Pratinjau' : 'Pratinjau'}</span>
        </button>
      </div>

      {/* Textarea */}
      <textarea
        ref={textareaRef}
        rows={6}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Ketik artikel/instruksi panduan di sini... Gunakan toolbar di atas untuk ukuran font, bold, miring, warna latar, hyperlink, rata teks, [video], atau blok kode."
        className="input-dark font-mono text-[12.5px] leading-relaxed resize-y"
      />

      {/* Live Preview Box */}
      {previewOpen && (
        <div
          className="rounded-xl p-4"
          style={{
            background: 'var(--bg-surface)',
            border: '1px dashed var(--primary-border)',
          }}
        >
          <div
            className="text-[10.5px] font-bold uppercase tracking-wider mb-2"
            style={{ color: 'var(--primary)' }}
          >
            Pratinjau Layout Artikel
          </div>
          <RichContentView content={value} mediaUrl={mediaUrl} mediaType={mediaType} />
        </div>
      )}
    </div>
  );
}
