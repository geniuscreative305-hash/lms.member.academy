'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  Code2,
  Columns2,
  Eye,
  Film,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Italic,
  Link as LinkIcon,
  List,
  Pencil,
  Quote,
  Sparkles,
} from 'lucide-react';
import { RichContentView } from '@/components/lms/RichContentView';

interface RichArticleEditorProps {
  value: string;
  onChange: (nextVal: string) => void;
  mediaUrl?: string;
  mediaType?: string;
  moduleTitle?: string;
}

type ViewMode = 'split' | 'editor' | 'preview';

const HL_COLORS = [
  { key: 'yellow', label: 'Kuning', bg: 'rgba(250,204,21,0.3)', text: '#FDE047' },
  { key: 'green', label: 'Hijau', bg: 'rgba(0,220,130,0.28)', text: '#6EE7B7' },
  { key: 'blue', label: 'Biru', bg: 'rgba(56,189,248,0.28)', text: '#7DD3FC' },
  { key: 'red', label: 'Merah', bg: 'rgba(239,68,68,0.28)', text: '#FCA5A5' },
  { key: 'purple', label: 'Ungu', bg: 'rgba(168,85,247,0.28)', text: '#D8B4FE' },
] as const;

const CODE_LANGUAGES = [
  { key: 'json', label: 'JSON' },
  { key: 'javascript', label: 'JavaScript' },
  { key: 'python', label: 'Python' },
  { key: 'prompt', label: 'Prompt / Text' },
  { key: 'html', label: 'HTML' },
  { key: 'css', label: 'CSS' },
  { key: 'sql', label: 'SQL' },
] as const;

interface SlashCommandItem {
  id: string;
  cmd: string;
  label: string;
  desc: string;
  keywords: string;
}

const SLASH_COMMANDS: SlashCommandItem[] = [
  { id: 'h1', cmd: '/h1', label: 'Heading 1', desc: 'Judul bagian besar', keywords: 'h1 heading judul besar' },
  { id: 'h2', cmd: '/h2', label: 'Heading 2', desc: 'Judul sub-bagian sedang', keywords: 'h2 heading judul sedang' },
  { id: 'h3', cmd: '/h3', label: 'Heading 3', desc: 'Subjudul kecil', keywords: 'h3 heading subjudul' },
  { id: 'json', cmd: '/json', label: 'Blok Kode JSON', desc: 'Sisipkan blok JSON terformat', keywords: 'json code kode prompt' },
  { id: 'code', cmd: '/code', label: 'Blok Kode JavaScript', desc: 'Sisipkan blok kode terminal', keywords: 'code kode javascript js' },
  { id: 'video', cmd: '/video', label: 'Pemutar Video [video]', desc: 'Letakkan embed video tepat di baris ini', keywords: 'video media youtube embed' },
  { id: 'quote', cmd: '/quote', label: 'Kutipan / Tips', desc: 'Sorot catatan penting ala callout', keywords: 'quote kutipan tips callout' },
  { id: 'bullet', cmd: '/bullet', label: 'Daftar Poin', desc: 'Buat daftar berpoin', keywords: 'bullet list poin daftar' },
  { id: 'bg', cmd: '/bg', label: 'Highlight Teks', desc: 'Sorot teks dengan latar kuning', keywords: 'bg highlight warna latar' },
];

export function RichArticleEditor({
  value,
  onChange,
  mediaUrl = '',
  mediaType = 'video',
  moduleTitle = 'Pratinjau Materi',
}: RichArticleEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  // Simpan posisi kursor & seleksi terakhir agar tombol toolbar tidak pernah meleset ke akhir teks
  const selectionRef = useRef<{ start: number; end: number }>({ start: 0, end: 0 });

  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [mobileTab, setMobileTab] = useState<'editor' | 'preview'>('editor');

  // Popover menus (custom non-focus-stealing)
  const [headingOpen, setHeadingOpen] = useState(false);
  const [codeMenuOpen, setCodeMenuOpen] = useState(false);
  const [hlOpen, setHlOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [linkLabel, setLinkLabel] = useState('');

  // Notion-style Slash Command state
  const [slashState, setSlashState] = useState<{
    open: boolean;
    slashStart: number;
    query: string;
    activeIdx: number;
  }>({ open: false, slashStart: -1, query: '', activeIdx: 0 });

  const filteredSlashCommands = useMemo(() => {
    const q = slashState.query.toLowerCase().trim();
    if (!q) return SLASH_COMMANDS;
    return SLASH_COMMANDS.filter(
      (item) =>
        item.cmd.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q) ||
        item.keywords.includes(q)
    );
  }, [slashState.query]);

  function closeAllMenus() {
    setHeadingOpen(false);
    setCodeMenuOpen(false);
    setHlOpen(false);
    setLinkOpen(false);
  }

  function syncSelectionFromTextarea() {
    const ta = textareaRef.current;
    if (!ta) return;
    selectionRef.current = {
      start: ta.selectionStart ?? 0,
      end: ta.selectionEnd ?? 0,
    };
  }

  // Helper inti: sisipkan/ubah teks persis di posisi kursor tanpa menggeser scroll!
  function applyEditInPlace(
    mutate: (
      currentText: string,
      start: number,
      end: number
    ) => { nextText: string; nextStart: number; nextEnd: number }
  ) {
    const ta = textareaRef.current;
    const prevScrollTop = ta ? ta.scrollTop : 0;

    // Gunakan seleksi aktif jika textarea terfokus, atau seleksi terakhir yang disimpan
    const isFocused = ta && document.activeElement === ta;
    const start = isFocused ? ta.selectionStart : selectionRef.current.start;
    const end = isFocused ? ta.selectionEnd : selectionRef.current.end;

    const safeStart = Math.max(0, Math.min(start, value.length));
    const safeEnd = Math.max(safeStart, Math.min(end, value.length));

    const { nextText, nextStart, nextEnd } = mutate(value, safeStart, safeEnd);
    selectionRef.current = { start: nextStart, end: nextEnd };
    onChange(nextText);

    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus({ preventScroll: true });
      el.setSelectionRange(nextStart, nextEnd);
      // Pulihkan posisi scroll persis seperti semula agar tidak pernah loncat ke bawah
      el.scrollTop = prevScrollTop;
    });
  }

  // Notion-style Heading: terapkan langsung ke awal baris aktif (mengganti prefix # lama jika ada)
  function applyLineHeading(level: 0 | 1 | 2 | 3) {
    closeAllMenus();
    applyEditInPlace((text, start, end) => {
      const lineStart = text.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
      const lineEndIdx = text.indexOf('\n', end);
      const lineEnd = lineEndIdx === -1 ? text.length : lineEndIdx;
      const currentLine = text.slice(lineStart, lineEnd);

      const stripped = currentLine.replace(/^#{1,4}\s+/, '');
      const prefix = level === 0 ? '' : `${'#'.repeat(level)} `;
      const nextLine = stripped.length > 0 ? `${prefix}${stripped}` : `${prefix}Judul Bagian`;
      const nextText = text.slice(0, lineStart) + nextLine + text.slice(lineEnd);
      const cursorPos = lineStart + nextLine.length;

      return { nextText, nextStart: cursorPos, nextEnd: cursorPos };
    });
  }

  // Bungkus teks terpilih atau sisipkan di posisi kursor
  function applyInlineWrap(prefix: string, suffix: string, placeholder: string) {
    closeAllMenus();
    applyEditInPlace((text, start, end) => {
      const selected = text.slice(start, end);
      const inner = selected || placeholder;
      const inserted = `${prefix}${inner}${suffix}`;
      const nextText = text.slice(0, start) + inserted + text.slice(end);
      const selStart = start + prefix.length;
      const selEnd = selStart + inner.length;
      return { nextText, nextStart: selStart, nextEnd: selEnd };
    });
  }

  // Sisipkan blok kode dengan pilihan bahasa (JSON, JavaScript, Python, Prompt, dll.) tepat di kursor
  function applyCodeBlock(lang: string) {
    closeAllMenus();
    const defaultBody =
      lang === 'json'
        ? '{\n  "role": "",\n  "goal": ""\n}'
        : lang === 'prompt'
          ? 'Tulis instruksi prompt Anda di sini...'
          : 'console.log("Halo Academy AI");';

    applyEditInPlace((text, start, end) => {
      const selected = text.slice(start, end);
      const body = selected || defaultBody;
      const needLeadingNl = start > 0 && text[start - 1] !== '\n' ? '\n' : '';
      const needTrailingNl = end < text.length && text[end] !== '\n' ? '\n' : '';
      const block = `${needLeadingNl}\`\`\`${lang}\n${body}\n\`\`\`${needTrailingNl}`;
      const nextText = text.slice(0, start) + block + text.slice(end);
      const bodyStart = start + needLeadingNl.length + `\`\`\`${lang}\n`.length;
      const bodyEnd = bodyStart + body.length;
      return { nextText, nextStart: bodyStart, nextEnd: bodyEnd };
    });
  }

  function applyLinePrefix(prefix: string, placeholder: string) {
    closeAllMenus();
    applyEditInPlace((text, start, end) => {
      const lineStart = text.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
      const lineEndIdx = text.indexOf('\n', end);
      const lineEnd = lineEndIdx === -1 ? text.length : lineEndIdx;
      const currentLine = text.slice(lineStart, lineEnd);
      const nextLine = currentLine.trim() ? `${prefix}${currentLine}` : `${prefix}${placeholder}`;
      const nextText = text.slice(0, lineStart) + nextLine + text.slice(lineEnd);
      const pos = lineStart + nextLine.length;
      return { nextText, nextStart: pos, nextEnd: pos };
    });
  }

  function applyVideoTag() {
    closeAllMenus();
    applyEditInPlace((text, start, end) => {
      const needLeadingNl = start > 0 && text[start - 1] !== '\n' ? '\n' : '';
      const needTrailingNl = end < text.length && text[end] !== '\n' ? '\n' : '';
      const snippet = `${needLeadingNl}[video]${needTrailingNl}`;
      const nextText = text.slice(0, start) + snippet + text.slice(end);
      const pos = start + snippet.length;
      return { nextText, nextStart: pos, nextEnd: pos };
    });
  }

  function handleInsertLink() {
    const cleanUrl = linkUrl.trim();
    if (!cleanUrl || cleanUrl === 'https://') {
      setLinkOpen(false);
      return;
    }
    const customLabel = linkLabel.trim();
    setLinkUrl('https://');
    setLinkLabel('');
    setLinkOpen(false);

    applyEditInPlace((text, start, end) => {
      const selected = text.slice(start, end);
      const label = customLabel || selected || 'Klik Di Sini';
      const inserted = `[${label}](${cleanUrl})`;
      const nextText = text.slice(0, start) + inserted + text.slice(end);
      const pos = start + inserted.length;
      return { nextText, nextStart: pos, nextEnd: pos };
    });
  }

  // Eksekusi perintah dari Slash Menu (`/`) menggantikan teks `/query` di posisi kursor
  function executeSlashCommand(cmdId: string) {
    const { slashStart } = slashState;
    const cursorEnd = selectionRef.current.end;
    setSlashState({ open: false, slashStart: -1, query: '', activeIdx: 0 });

    if (slashStart < 0) return;

    applyEditInPlace((text) => {
      const before = text.slice(0, slashStart);
      const after = text.slice(cursorEnd);
      let insert = '';
      let selectFrom = slashStart;
      let selectTo = slashStart;

      if (cmdId === 'h1') {
        insert = '# Judul Besar';
        selectFrom = slashStart + 2;
        selectTo = slashStart + insert.length;
      } else if (cmdId === 'h2') {
        insert = '## Judul Bagian';
        selectFrom = slashStart + 3;
        selectTo = slashStart + insert.length;
      } else if (cmdId === 'h3') {
        insert = '### Subjudul';
        selectFrom = slashStart + 4;
        selectTo = slashStart + insert.length;
      } else if (cmdId === 'json') {
        const body = '{\n  "role": "",\n  "goal": ""\n}';
        insert = `\`\`\`json\n${body}\n\`\`\``;
        selectFrom = slashStart + '```json\n'.length;
        selectTo = selectFrom + body.length;
      } else if (cmdId === 'code') {
        const body = 'console.log("Halo Academy AI");';
        insert = `\`\`\`javascript\n${body}\n\`\`\``;
        selectFrom = slashStart + '```javascript\n'.length;
        selectTo = selectFrom + body.length;
      } else if (cmdId === 'video') {
        insert = '[video]\n';
        selectFrom = slashStart + insert.length;
        selectTo = selectFrom;
      } else if (cmdId === 'quote') {
        insert = '> Catatan penting...';
        selectFrom = slashStart + 2;
        selectTo = slashStart + insert.length;
      } else if (cmdId === 'bullet') {
        insert = '- Poin pertama';
        selectFrom = slashStart + 2;
        selectTo = slashStart + insert.length;
      } else if (cmdId === 'bg') {
        insert = '[bg=yellow]Teks penting[/bg]';
        selectFrom = slashStart + '[bg=yellow]'.length;
        selectTo = selectFrom + 'Teks penting'.length;
      }

      return {
        nextText: before + insert + after,
        nextStart: selectFrom,
        nextEnd: selectTo,
      };
    });
  }

  function handleTextareaChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    const nextVal = e.target.value;
    const caret = e.target.selectionStart ?? nextVal.length;
    selectionRef.current = { start: caret, end: caret };
    onChange(nextVal);

    // Deteksi Notion Slash Command (`/`) pada awal baris atau setelah spasi
    const lineStart = nextVal.lastIndexOf('\n', Math.max(0, caret - 1)) + 1;
    const textBeforeCaretOnLine = nextVal.slice(lineStart, caret);
    const slashMatch = textBeforeCaretOnLine.match(/(?:^|\s)(\/[a-zA-Z0-9]*)$/);

    if (slashMatch) {
      const token = slashMatch[1];
      const slashStart = caret - token.length;
      setSlashState({
        open: true,
        slashStart,
        query: token.slice(1),
        activeIdx: 0,
      });
    } else if (slashState.open) {
      setSlashState({ open: false, slashStart: -1, query: '', activeIdx: 0 });
    }
  }

  function handleTextareaKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (!slashState.open) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSlashState((s) => ({
        ...s,
        activeIdx:
          filteredSlashCommands.length > 0
            ? (s.activeIdx + 1) % filteredSlashCommands.length
            : 0,
      }));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSlashState((s) => ({
        ...s,
        activeIdx:
          filteredSlashCommands.length > 0
            ? (s.activeIdx - 1 + filteredSlashCommands.length) % filteredSlashCommands.length
            : 0,
      }));
    } else if (e.key === 'Enter') {
      if (filteredSlashCommands.length > 0) {
        e.preventDefault();
        const chosen = filteredSlashCommands[slashState.activeIdx] || filteredSlashCommands[0];
        executeSlashCommand(chosen.id);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setSlashState({ open: false, slashStart: -1, query: '', activeIdx: 0 });
    }
  }

  // Mencegah tombol toolbar mencuri fokus dari textarea
  function keepFocus(e: React.MouseEvent) {
    e.preventDefault();
  }

  const showEditorPane = viewMode === 'split' || viewMode === 'editor';
  const showPreviewPane = viewMode === 'split' || viewMode === 'preview';

  return (
    <div className="flex flex-col gap-2.5 h-full">
      {/* Top Bar: Hint + Desktop Split Mode Switcher + Mobile Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
          <Sparkles className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--primary)' }} />
          <span>
            Ketik <code className="px-1.5 py-0.5 rounded bg-white/10 font-mono text-[11px]">/</code>{' '}
            untuk menu cepat ala Notion (<code className="font-mono">/h2</code>,{' '}
            <code className="font-mono">/json</code>, <code className="font-mono">/video</code>)
          </span>
        </div>

        {/* Desktop View Mode Switcher (Split / Editor / Preview) */}
        <div
          className="hidden lg:inline-flex items-center p-0.5 rounded-xl"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-color)' }}
        >
          {(
            [
              { key: 'split', label: 'Split', icon: Columns2 },
              { key: 'editor', label: 'Editor', icon: Pencil },
              { key: 'preview', label: 'Pratinjau', icon: Eye },
            ] as const
          ).map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setViewMode(key)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11.5px] font-bold transition-all cursor-pointer"
              style={
                viewMode === key
                  ? { background: 'var(--primary)', color: '#060a08' }
                  : { color: 'var(--text-body)' }
              }
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Mobile Tab Switcher (Android & iOS) */}
        <div
          className="flex lg:hidden w-full p-1 rounded-xl"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-color)' }}
        >
          <button
            type="button"
            onClick={() => setMobileTab('editor')}
            className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
            style={
              mobileTab === 'editor'
                ? { background: 'var(--primary)', color: '#060a08' }
                : { color: 'var(--text-body)' }
            }
          >
            <Pencil className="w-3.5 h-3.5" />
            <span>Editor</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('preview')}
            className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
            style={
              mobileTab === 'preview'
                ? { background: 'var(--primary)', color: '#060a08' }
                : { color: 'var(--text-body)' }
            }
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Pratinjau</span>
          </button>
        </div>
      </div>

      {/* Side-by-Side Split Container */}
      <div
        className={`grid grid-cols-1 gap-3.5 ${
          viewMode === 'split' ? 'lg:grid-cols-2' : 'lg:grid-cols-1'
        }`}
      >
        {/* LEFT PANE: Sticky Toolbar + Textarea + Slash Command Popover */}
        <div
          className={`${showEditorPane ? 'lg:flex' : 'lg:hidden'} ${
            mobileTab === 'editor' ? 'flex' : 'hidden'
          } flex-col rounded-2xl overflow-hidden relative`}
          style={{
            background: 'var(--bg-surface)',
            border: '1px solid var(--border-color)',
          }}
        >
          {/* Non-Focus-Stealing Sticky Toolbar */}
          <div
            className="flex flex-wrap items-center gap-1.5 p-2.5 sticky top-0 z-20"
            style={{
              background: 'var(--bg-sidebar)',
              borderBottom: '1px solid var(--border-color)',
            }}
          >
            {/* Custom Heading Dropdown (TIDAK mencuri fokus seperti <select>!) */}
            <div className="relative">
              <button
                type="button"
                onMouseDown={keepFocus}
                onClick={() => {
                  const next = !headingOpen;
                  closeAllMenus();
                  setHeadingOpen(next);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer min-h-[34px]"
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-main)',
                }}
                title="Ubah Ukuran Heading Baris Aktif"
              >
                <span>Heading</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>

              {headingOpen && (
                <div
                  className="absolute left-0 top-full mt-1.5 z-40 w-48 p-1.5 rounded-xl shadow-2xl space-y-1"
                  style={{
                    background: 'var(--bg-sidebar)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  {[
                    { level: 0 as const, label: 'Teks Normal', icon: Pencil },
                    { level: 1 as const, label: 'Heading 1 (Besar)', icon: Heading1 },
                    { level: 2 as const, label: 'Heading 2 (Sedang)', icon: Heading2 },
                    { level: 3 as const, label: 'Heading 3 (Subjudul)', icon: Heading3 },
                  ].map(({ level, label, icon: Icon }) => (
                    <button
                      key={level}
                      type="button"
                      onMouseDown={keepFocus}
                      onClick={() => applyLineHeading(level)}
                      className="w-full text-left px-2.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 hover:bg-emerald-500/15 cursor-pointer"
                      style={{ color: 'var(--text-main)' }}
                    >
                      <Icon className="w-3.5 h-3.5" style={{ color: 'var(--primary)' }} />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onMouseDown={keepFocus}
              onClick={() => applyInlineWrap('**', '**', 'teks tebal')}
              className="p-2 rounded-lg hover:border-emerald-500/40 border border-transparent cursor-pointer min-w-[34px] min-h-[34px] flex items-center justify-center"
              style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}
              title="Bold"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onMouseDown={keepFocus}
              onClick={() => applyInlineWrap('*', '*', 'teks miring')}
              className="p-2 rounded-lg hover:border-emerald-500/40 border border-transparent cursor-pointer min-w-[34px] min-h-[34px] flex items-center justify-center"
              style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}
              title="Italic"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onMouseDown={keepFocus}
              onClick={() => applyLinePrefix('- ', 'Poin daftar')}
              className="p-2 rounded-lg hover:border-emerald-500/40 border border-transparent cursor-pointer min-w-[34px] min-h-[34px] flex items-center justify-center"
              style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}
              title="Daftar Poin"
            >
              <List className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onMouseDown={keepFocus}
              onClick={() => applyLinePrefix('> ', 'Catatan penting')}
              className="p-2 rounded-lg hover:border-emerald-500/40 border border-transparent cursor-pointer min-w-[34px] min-h-[34px] flex items-center justify-center"
              style={{ background: 'var(--bg-card)', color: 'var(--text-main)' }}
              title="Kutipan / Tips"
            >
              <Quote className="w-3.5 h-3.5" />
            </button>

            {/* Highlight Palette */}
            <div className="relative">
              <button
                type="button"
                onMouseDown={keepFocus}
                onClick={() => {
                  const next = !hlOpen;
                  closeAllMenus();
                  setHlOpen(next);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer min-h-[34px]"
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-main)',
                }}
                title="Warna Latar Teks"
              >
                <Highlighter className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">Latar</span>
              </button>

              {hlOpen && (
                <div
                  className="absolute left-0 top-full mt-1.5 z-40 flex flex-wrap items-center gap-1 p-1.5 rounded-xl shadow-2xl"
                  style={{
                    background: 'var(--bg-sidebar)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  {HL_COLORS.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onMouseDown={keepFocus}
                      onClick={() => applyInlineWrap(`[bg=${c.key}]`, '[/bg]', 'teks highlight')}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer"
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
                onMouseDown={keepFocus}
                onClick={() => {
                  const next = !linkOpen;
                  closeAllMenus();
                  setLinkOpen(next);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer min-h-[34px]"
                style={{
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-main)',
                }}
                title="Sisipkan Hyperlink"
              >
                <LinkIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Link</span>
              </button>

              {linkOpen && (
                <div
                  className="absolute left-0 top-full mt-1.5 z-40 w-64 p-3 rounded-xl shadow-2xl space-y-2"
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

            {/* Align Controls */}
            <div className="hidden sm:flex items-center gap-1">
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
                  onMouseDown={keepFocus}
                  onClick={() =>
                    applyInlineWrap(`[align=${dir}]`, '[/align]', 'Tulis paragraf Anda...')
                  }
                  className="p-2 rounded-lg cursor-pointer min-w-[32px] min-h-[34px] flex items-center justify-center"
                  style={{ background: 'var(--bg-card)', color: 'var(--text-body)' }}
                  title={title}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>

            {/* Insert [video] */}
            <button
              type="button"
              onMouseDown={keepFocus}
              onClick={applyVideoTag}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer min-h-[34px]"
              style={{
                background: 'var(--primary-subtle)',
                color: 'var(--primary)',
                border: '1px solid var(--primary-border)',
              }}
              title="Sisipkan Pemutar Video di Posisi Kursor"
            >
              <Film className="w-3.5 h-3.5" />
              <span>[video]</span>
            </button>

            {/* Code Language Dropdown (JSON, JS, Python, Prompt, dll.) */}
            <div className="relative">
              <button
                type="button"
                onMouseDown={keepFocus}
                onClick={() => {
                  const next = !codeMenuOpen;
                  closeAllMenus();
                  setCodeMenuOpen(next);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer min-h-[34px]"
                style={{
                  background: 'var(--primary-subtle)',
                  color: 'var(--primary)',
                  border: '1px solid var(--primary-border)',
                }}
                title="Sisipkan Blok Kode / JSON di Posisi Kursor"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Kode / JSON</span>
                <ChevronDown className="w-3 h-3 opacity-80" />
              </button>

              {codeMenuOpen && (
                <div
                  className="absolute right-0 sm:left-0 top-full mt-1.5 z-40 w-44 p-1.5 rounded-xl shadow-2xl space-y-1"
                  style={{
                    background: 'var(--bg-sidebar)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  {CODE_LANGUAGES.map((lang) => (
                    <button
                      key={lang.key}
                      type="button"
                      onMouseDown={keepFocus}
                      onClick={() => applyCodeBlock(lang.key)}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold hover:bg-emerald-500/15 flex items-center justify-between cursor-pointer"
                      style={{ color: 'var(--text-main)' }}
                    >
                      <span>{lang.label}</span>
                      <code className="text-[10px] opacity-60">{lang.key}</code>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Editor Textarea + Notion Slash Menu */}
          <div className="relative flex-1 flex flex-col">
            <textarea
              ref={textareaRef}
              value={value}
              onChange={handleTextareaChange}
              onKeyDown={handleTextareaKeyDown}
              onSelect={syncSelectionFromTextarea}
              onKeyUp={syncSelectionFromTextarea}
              onMouseUp={syncSelectionFromTextarea}
              onBlur={syncSelectionFromTextarea}
              placeholder="Mulai mengetik artikel materi... Ketik '/' untuk perintah cepat ala Notion (/h2, /json, /video, /quote)."
              className="w-full flex-1 min-h-[360px] lg:min-h-[460px] max-h-[60dvh] p-4 bg-transparent outline-none resize-none font-mono text-[13px] md:text-[13px] leading-relaxed"
              style={{ color: 'var(--text-main)' }}
            />

            {/* Notion-Style Slash Command Floating Menu */}
            {slashState.open && filteredSlashCommands.length > 0 && (
              <div
                className="absolute left-4 bottom-4 z-30 w-72 max-w-[calc(100%-2rem)] rounded-2xl shadow-2xl overflow-hidden animate-fade-in"
                style={{
                  background: 'var(--bg-sidebar)',
                  border: '1px solid var(--primary-border)',
                }}
              >
                <div
                  className="px-3 py-2 text-[10.5px] font-bold uppercase tracking-wider flex items-center justify-between"
                  style={{
                    background: 'var(--bg-surface)',
                    borderBottom: '1px solid var(--border-color)',
                    color: 'var(--primary)',
                  }}
                >
                  <span>Perintah Cepat (/)</span>
                  <span className="font-mono opacity-75">↑↓ • Enter</span>
                </div>
                <div className="max-h-56 overflow-y-auto p-1.5 space-y-0.5">
                  {filteredSlashCommands.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onMouseDown={keepFocus}
                      onClick={() => executeSlashCommand(item.id)}
                      className="w-full text-left px-3 py-2 rounded-xl transition-colors flex items-center justify-between gap-2 cursor-pointer"
                      style={
                        idx === slashState.activeIdx
                          ? { background: 'var(--primary-subtle)', color: 'var(--text-main)' }
                          : { color: 'var(--text-body)' }
                      }
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate" style={{ color: 'var(--text-main)' }}>
                          {item.label}
                        </div>
                        <div className="text-[11px] truncate opacity-75">{item.desc}</div>
                      </div>
                      <code
                        className="text-[10.5px] px-1.5 py-0.5 rounded shrink-0"
                        style={{ background: 'var(--bg-card)', color: 'var(--primary)' }}
                      >
                        {item.cmd}
                      </code>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANE: Side-by-Side Live Preview (Permanen di Samping pada Desktop) */}
        <div
          className={`${showPreviewPane ? 'lg:flex' : 'lg:hidden'} ${
            mobileTab === 'preview' ? 'flex' : 'hidden'
          } flex-col rounded-2xl overflow-hidden`}
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--primary-border)',
          }}
        >
          <div
            className="px-4 py-2.5 flex items-center justify-between gap-2"
            style={{
              background: 'var(--bg-sidebar)',
              borderBottom: '1px solid var(--border-color)',
            }}
          >
            <div className="flex items-center gap-2 text-xs font-bold" style={{ color: 'var(--primary)' }}>
              <Eye className="w-3.5 h-3.5" />
              <span>Live Pratinjau Member</span>
            </div>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              Real-time
            </span>
          </div>

          <div className="flex-1 min-h-[360px] lg:min-h-[460px] max-h-[60dvh] overflow-y-auto p-4 sm:p-5">
            <RichContentView
              content={value}
              mediaUrl={mediaUrl}
              mediaType={mediaType}
              moduleTitle={moduleTitle}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
