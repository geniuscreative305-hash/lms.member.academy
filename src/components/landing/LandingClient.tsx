'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  Clock,
  Code2,
  Compass,
  FileCheck2,
  GraduationCap,
  Layers,
  Lock,
  Menu,
  MessageCircle,
  Moon,
  PlayCircle,
  ShieldCheck,
  Star,
  Sun,
  Terminal,
  TrendingUp,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/lms/BrandLogo';
import { useToast } from '@/components/ui/ToastProvider';
import { getAvatarUrl } from '@/lib/demo';
import type { PublicLandingData } from '@/lib/portal-data';

interface LandingUserSummary {
  nama: string;
  role: 'Admin' | 'Member';
  isDemo: boolean;
}

const HERO_TYPING_PHRASES = [
  'Lebih Cepat & Tervalidasi',
  'Bebas Sitasi Bodong',
  'Ramah Turnitin & AI Detector',
  'Siap Bimbingan & Publikasi',
] as const;

const NAV_ITEMS = [
  { id: 'keunggulan', href: '#keunggulan', label: 'Keunggulan', mobileLabel: 'Keunggulan Kelas' },
  { id: 'kurikulum', href: '#kurikulum', label: 'Kurikulum', mobileLabel: 'Eksplorasi Kurikulum' },
  { id: 'alur', href: '#alur', label: 'Alur Belajar', mobileLabel: 'Alur Belajar 4 Langkah' },
  { id: 'testimoni', href: '#testimoni', label: 'Testimoni', mobileLabel: 'Testimoni Alumni' },
  { id: 'faq', href: '#faq', label: 'FAQ', mobileLabel: 'Pertanyaan Umum (FAQ)' },
] as const;

const SHOWCASE_TABS = [
  {
    id: 'research-gap',
    label: 'Research Gap',
    badge: 'Modul Riset & Jurnal',
    title: 'Identifikasi Research Gap Berbasis Jurnal Bereputasi',
    description:
      'Gunakan kerangka prompt sistematis untuk memetakan celah penelitian dari artikel Sinta & Scopus terbaru tanpa mengarang referensi.',
    command: 'prompt: research-gap-matrix.json',
    snippet: `{
  "role": "Senior Academic Researcher & Methodologist",
  "task": "Analisis 5 jurnal terindeks Scopus (2022–2026)",
  "output": [
    "Matriks perbandingan variabel & metodologi",
    "Celah empiris (empirical gap) terverifikasi",
    "3 rekomendasi rumusan masalah siap diuji"
  ]
}`,
    metrics: ['Berbasis Jurnal Nyata', 'Siap Proposal & Bab 1'],
  },
  {
    id: 'tesis-bab',
    label: 'Tesis BAB 1–5',
    badge: 'UTAMA | KUANTI & KUALI',
    title: 'Blueprint Penyusunan Skripsi, Tesis & Disertasi BAB 1–5',
    description:
      'Panduan langkah demi langkah dari Judul, Kerangka Berpikir, Kajian Pustaka, Metodologi, hingga Pembahasan dengan GPT & Gemini.',
    command: 'prompt: tesis-kuantitatif-bab2.json',
    snippet: `{
  "workflow": "Tesis Kuantitatif BAB 1–5",
  "sections": [
    "BAB 1: Latar Belakang & Gap Fenomena",
    "BAB 2: Grand Theory & Kerangka Berpikir",
    "BAB 3–5: Instrumen, Analisis & Diskusi"
  ],
  "tone": "Akademik, argumentatif, natural manusia"
}`,
    metrics: ['7+ Modul Kuanti & Kuali', 'GPT & Gemini Ready'],
  },
  {
    id: 'mendeley',
    label: 'Sitasi Mendeley',
    badge: 'Validasi Referensi',
    title: 'Ubah Sitasi Halusinasi Menjadi Sitasi Mendeley Asli',
    description:
      'Pelajari teknik audit referensi otomatis, kutipan langsung & tidak langsung, serta sinkronisasi daftar pustaka akurat di Mendeley Desktop.',
    command: 'workflow: mendeley-citation-audit.md',
    snippet: `Checklist Validasi Sitasi Asli:
1. Verifikasi DOI & metadata jurnal di Crossref / Scopus
2. Impor RIS/BibTeX langsung ke Mendeley Desktop
3. Sisipkan kutipan in-text (APA 7th / IEEE)
4. Sinkronisasi Daftar Pustaka otomatis bebas fiktif`,
    metrics: ['Zero Sitasi Bodong', 'APA 7th / IEEE'],
  },
  {
    id: 'turnitin',
    label: 'Anti-Turnitin',
    badge: 'Parafrase & Humanize',
    title: 'Teknik Parafrase Akademik Menurunkan AI Detector & Plagiasi',
    description:
      'Kumpulan prompt & skill parafrase tingkat lanjut untuk menjaga makna ilmiah tetap tajam sekaligus natural terbaca manusia.',
    command: 'skill: academic-humanizer.json',
    snippet: `{
  "goal": "Parafrase ilmiah mempertahankan substansi",
  "constraints": [
    "Variasikan struktur kalimat & transisi logis",
    "Pertahankan terminologi baku disiplin ilmu",
    "Hindari pola frasa klise generik AI"
  ],
  "target": "Skor similarity rendah & alur natural"
}`,
    metrics: ['Ramah Turnitin', 'Gaya Bahasa Akademis'],
  },
] as const;

const WORKFLOW_STEPS = [
  {
    step: '01',
    icon: Compass,
    title: 'Temukan Research Gap & Jurnal Bereputasi',
    short: 'Fondasi & Referensi',
    desc: 'Mulai dari modul pemetaan topik, formulasi judul skripsi/tesis/disertasi yang tajam, hingga pencarian literatur bereputasi.',
    deliverable: 'Judul Valid + Matriks Research Gap',
  },
  {
    step: '02',
    icon: Layers,
    title: 'Susun Kerangka & Draft BAB 1–5 / Scopus',
    short: 'Struktur & Penulisan',
    desc: 'Gunakan pustaka prompt terstruktur untuk riset Kuantitatif, Kualitatif, RnD, Jurnal Scopus, hingga Buku Ajar menggunakan GPT & Gemini.',
    deliverable: 'Draft Akademik Sistematis per Bab',
  },
  {
    step: '03',
    icon: BookMarked,
    title: 'Validasi Kutipan & Sitasi Asli Mendeley',
    short: 'Integritas Referensi',
    desc: 'Audit seluruh kutipan agar 100% merujuk jurnal asli, kelola kutipan langsung/tidak langsung, dan rapikan bibliografi dengan Mendeley.',
    deliverable: 'Referensi Terverifikasi Bebas Halusinasi',
  },
  {
    step: '04',
    icon: ShieldCheck,
    title: 'Parafrase Humanized & Kesiapan Turnitin',
    short: 'Finalisasi & Kualitas',
    desc: 'Poles gaya bahasa menjadi alami layaknya peneliti berpengalaman menggunakan skill parafrase khusus agar siap uji Turnitin & AI detector.',
    deliverable: 'Naskah Siap Bimbingan & Publikasi',
  },
] as const;

const FAQ_ITEMS = [
  {
    q: 'Apa yang dipelajari di Academy AI Member Hub?',
    a: 'Anda mendapatkan akses penuh ke kurikulum terstruktur yang mencakup penyusunan Skripsi, Tesis, Disertasi (Kuantitatif, Kualitatif, & RnD), Artikel Jurnal Scopus, Buku Ajar, teknik mencari Research Gap, validasi sitasi Mendeley asli, hingga strategi parafrase untuk menurunkan persentase AI detector & Turnitin.',
  },
  {
    q: 'Apakah cocok untuk pemula yang belum terbiasa memakai AI?',
    a: 'Sangat cocok. Tersedia modul "Mulai Dari Sini" serta koleksi prompt terstruktur siap salin 1-klik (JSON & panduan langkah demi langkah) yang bisa langsung dipakai di ChatGPT maupun Gemini.',
  },
  {
    q: 'Bagaimana cara mendapatkan akses penuh sebagai Member?',
    a: 'Klik tombol "Daftar Member Sekarang", isi data diri Anda, lalu konfirmasi ke Admin via WhatsApp bila diperlukan. Setelah akun disetujui Admin, seluruh modul, video, resource Drive, dan fitur tracking progres langsung terbuka.',
  },
  {
    q: 'Bisakah saya mencoba tampilan LMS-nya terlebih dahulu sebelum mendaftar?',
    a: 'Bisa! Klik tombol "Coba Demo Gratis" di halaman ini untuk langsung masuk ke Mode Demo Sandbox 1-klik dan melihat ruang belajar split-screen, kalender progres, serta contoh modul terbuka secara gratis.',
  },
  {
    q: 'Apakah portal LMS nyaman diakses lewat HP Android dan iPhone (iOS)?',
    a: 'Ya. Portal LMS dirancang responsif penuh untuk Desktop, Tablet, Android, dan iOS dengan navigasi jempol di bagian bawah, tombol salin prompt 1-klik, serta dukungan Tema Gelap dan Tema Terang.',
  },
] as const;

/** Hook ringan berbasis IntersectionObserver untuk smooth scroll-reveal (tanpa library berat) */
function useScrollReveal() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const nodes = Array.from(root.querySelectorAll<HTMLElement>('.landing-reveal'));
    if (nodes.length === 0) return;

    if (typeof IntersectionObserver === 'undefined') {
      nodes.forEach((n) => n.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    nodes.forEach((n) => observer.observe(n));
    return () => observer.disconnect();
  }, []);

  return containerRef;
}

/** Handler cursor-tracking radial spotlight untuk kartu Bento */
function handleSpotlightMove(e: React.MouseEvent<HTMLElement>) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

export function LandingClient({
  data,
  activeUser,
}: {
  data: PublicLandingData;
  activeUser: LandingUserSummary | null;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const containerRef = useScrollReveal();

  const [isLightTheme, setIsLightTheme] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeSection, setActiveSection] = useState<string>('');
  const [activeShowcaseIdx, setActiveShowcaseIdx] = useState(0);
  const [activeCategory, setActiveCategory] = useState('Semua Modul');
  const [showAllModules, setShowAllModules] = useState(false);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [demoLoading, setDemoLoading] = useState(false);
  const [typedText, setTypedText] = useState<string>(HERO_TYPING_PHRASES[0]);
  const navLockRef = useRef<number>(0);

  // Smooth typing effect pada baris aksen Hero (hormat prefers-reduced-motion, zero CLS)
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setTypedText(HERO_TYPING_PHRASES[0]);
      return;
    }

    let phraseIdx = 0;
    let charIdx = HERO_TYPING_PHRASES[0].length;
    let isDeleting = false;
    let timerId: ReturnType<typeof setTimeout>;

    const tick = () => {
      const currentPhrase = HERO_TYPING_PHRASES[phraseIdx];
      if (!isDeleting) {
        if (charIdx < currentPhrase.length) {
          charIdx += 1;
          setTypedText(currentPhrase.slice(0, charIdx));
          timerId = setTimeout(tick, 58);
        } else {
          isDeleting = true;
          timerId = setTimeout(tick, 2200);
        }
      } else if (charIdx > 0) {
        charIdx -= 1;
        setTypedText(currentPhrase.slice(0, charIdx));
        timerId = setTimeout(tick, 32);
      } else {
        isDeleting = false;
        phraseIdx = (phraseIdx + 1) % HERO_TYPING_PHRASES.length;
        timerId = setTimeout(tick, 320);
      }
    };

    // Mulai siklus hapus-ketik setelah pembaca melihat judul utuh selama 2.2 detik
    timerId = setTimeout(() => {
      isDeleting = true;
      tick();
    }, 2200);

    return () => clearTimeout(timerId);
  }, []);

  // Sinkronisasi tema gelap/terang dengan Portal LMS
  useEffect(() => {
    try {
      const saved = localStorage.getItem('academy_ai_theme');
      if (saved === 'light') {
        document.body.classList.add('light-theme');
        setIsLightTheme(true);
      }
    } catch {
      // ignore
    }
  }, []);

  // Scroll reading progress bar + Scroll-Spy active section sync
  useEffect(() => {
    let rafId = 0;
    const sectionIds = NAV_ITEMS.map((i) => i.id);

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        const scrollTop = window.scrollY;
        const docHeight =
          document.documentElement.scrollHeight - document.documentElement.clientHeight;
        setScrollProgress(docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0);

        // Jangan timpa pilihan klik manual selama animasi smooth scroll (~700ms)
        if (Date.now() > navLockRef.current) {
          if (scrollTop < 260) {
            setActiveSection('');
          } else {
            let current = '';
            for (const id of sectionIds) {
              const el = document.getElementById(id);
              if (!el) continue;
              const rect = el.getBoundingClientRect();
              if (rect.top <= 180) {
                current = id;
              }
            }
            if (current) setActiveSection(current);
          }
        }
        rafId = 0;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  function handleNavClick(id: string) {
    setActiveSection(id);
    navLockRef.current = Date.now() + 750;
    setMobileMenuOpen(false);
  }

  function toggleTheme() {
    document.body.classList.toggle('light-theme');
    const lightNow = document.body.classList.contains('light-theme');
    setIsLightTheme(lightNow);
    try {
      localStorage.setItem('academy_ai_theme', lightNow ? 'light' : 'dark');
    } catch {
      // ignore
    }
  }

  async function handleStartDemo() {
    if (demoLoading) return;
    setDemoLoading(true);
    try {
      const res = await fetch('/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'Member' }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast(json.message || 'Gagal membuka Mode Demo.', 'danger');
        return;
      }
      showToast('Membuka Portal Demo Sandbox...', 'info');
      router.push('/home');
      router.refresh();
    } catch {
      showToast('Koneksi bermasalah. Silakan coba lagi.', 'danger');
    } finally {
      setDemoLoading(false);
    }
  }

  function handleConsultWhatsApp() {
    const phone = (data.adminWhatsapp || '628138262231').replace(/[^0-9]/g, '');
    const text = encodeURIComponent(
      'Halo Admin Academy AI, saya tertarik bergabung di kelas mentoring & akses LMS Member Hub.'
    );
    window.open(`https://wa.me/${phone}?text=${text}`, '_blank', 'noopener,noreferrer');
  }

  const filteredModules = useMemo(() => {
    if (activeCategory === 'Semua Modul') return data.modules;
    return data.modules.filter(
      (m) => m.kategori.toLowerCase() === activeCategory.toLowerCase()
    );
  }, [activeCategory, data.modules]);

  const visibleModules = showAllModules ? filteredModules : filteredModules.slice(0, 9);
  const activeShowcase = SHOWCASE_TABS[activeShowcaseIdx] || SHOWCASE_TABS[0];
  const activeWorkflow = WORKFLOW_STEPS[activeStepIdx] || WORKFLOW_STEPS[0];

  const categoryEntries = useMemo(() => Object.entries(data.categories), [data.categories]);

  return (
    <div ref={containerRef} className="min-h-[100dvh] pt-[70px] relative z-[1] overflow-x-clip">
      {/* Ambient Emerald Aurora Orbs */}
      <div
        aria-hidden="true"
        className="landing-aurora pointer-events-none fixed -top-36 right-[-12%] w-[520px] h-[520px] rounded-full blur-[120px] -z-10"
        style={{ background: 'rgba(0, 220, 130, 0.14)' }}
      />
      <div
        aria-hidden="true"
        className="landing-aurora pointer-events-none fixed bottom-[-18%] left-[-10%] w-[460px] h-[460px] rounded-full blur-[120px] -z-10"
        style={{ background: 'rgba(16, 185, 129, 0.1)', animationDelay: '3s' }}
      />

      {/* Fixed Glass Navbar + Reading Progress Bar (Selalu menempel saat scroll di semua browser) */}
      <header
        className="fixed top-0 left-0 right-0 z-50 backdrop-blur-xl transition-colors safe-top"
        style={{
          background: isLightTheme ? 'rgba(248, 250, 252, 0.86)' : 'rgba(6, 10, 8, 0.82)',
          borderBottom: '1px solid var(--border-color)',
        }}
      >
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-[68px] flex items-center justify-between gap-4">
          <Link href="/" className="shrink-0">
            <BrandLogo subtitle="ACADEMIC AI HUB" />
          </Link>

          {/* Desktop Anchor Nav dengan Neon Active Pill */}
          <nav className="hidden md:flex items-center gap-1.5" aria-label="Navigasi Landing Page">
            {NAV_ITEMS.filter(
              (item) => item.id !== 'testimoni' || data.testimonials.length > 0
            ).map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={() => handleNavClick(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`nav-pill-link ${isActive ? 'nav-pill-active' : ''}`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl cursor-pointer transition-colors"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-body)',
              }}
              aria-label="Ganti Tema"
              title={isLightTheme ? 'Tema Gelap' : 'Tema Terang'}
            >
              {isLightTheme ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            {activeUser ? (
              <Link href="/home" className="btn-emerald !py-2.5 !px-4 !text-xs sm:!text-[13px]">
                <span>Buka Portal LMS</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden sm:inline-flex btn-outline !py-2 !px-4 !text-[13px]"
                >
                  Masuk
                </Link>
                <Link
                  href="/login?mode=register"
                  className="btn-emerald !py-2.5 !px-4 !text-xs sm:!text-[13px]"
                >
                  <span>Daftar Member</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl cursor-pointer"
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                color: 'var(--text-main)',
              }}
              aria-label="Toggle menu navigasi"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Slide-Down Nav */}
        {mobileMenuOpen && (
          <div
            className="md:hidden px-4 pb-5 pt-2 space-y-2 animate-fade-in"
            style={{
              background: isLightTheme ? 'rgba(255,255,255,0.98)' : 'rgba(9, 16, 13, 0.98)',
              borderTop: '1px solid var(--border-color)',
            }}
          >
            {NAV_ITEMS.filter(
              (item) => item.id !== 'testimoni' || data.testimonials.length > 0
            ).map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={() => handleNavClick(item.id)}
                  className={`flex items-center justify-between px-4 min-h-[44px] rounded-xl text-sm font-semibold transition-all ${
                    isActive ? 'nav-pill-active !rounded-xl' : ''
                  }`}
                  style={
                    isActive
                      ? undefined
                      : {
                          background: 'var(--bg-card)',
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-main)',
                        }
                  }
                >
                  <span>{item.mobileLabel}</span>
                  <ArrowRight className="w-4 h-4 opacity-70" />
                </a>
              );
            })}
            {!activeUser && (
              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="btn-outline min-h-[44px]"
                >
                  Masuk Portal
                </Link>
                <button
                  type="button"
                  disabled={demoLoading}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void handleStartDemo();
                  }}
                  className="btn-outline-emerald min-h-[44px]"
                >
                  {demoLoading ? 'Membuka...' : 'Coba Demo'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Top Scroll Progress Indicator */}
        <div className="h-[2px] w-full bg-transparent overflow-hidden">
          <div
            className="h-full transition-[width] duration-75 ease-out"
            style={{ width: `${scrollProgress}%`, background: 'var(--primary)' }}
          />
        </div>
      </header>

      {/* ==================== HERO SECTION ==================== */}
      <section className="relative pt-12 pb-16 sm:pt-16 sm:pb-20 lg:min-h-[calc(100dvh-70px)] lg:py-16 flex items-center px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-[1280px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 xl:gap-16 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-6 space-y-6">
            <h1
              className="text-[clamp(2rem,4vw,3.25rem)] font-bold leading-[1.1] tracking-[-0.03em] text-balance"
              style={{ color: 'var(--text-main)' }}
            >
              Selesaikan Skripsi, Tesis, &amp; Jurnal Scopus
              <span className="block mt-1.5 min-h-[1.2em]" aria-live="polite">
                <span
                  className="bg-clip-text text-transparent"
                  style={{
                    backgroundImage: 'linear-gradient(135deg, #00DC82 0%, #34D399 58%, #38BDF8 100%)',
                  }}
                >
                  {typedText || '\u00A0'}
                </span>
                <span className="typing-caret" aria-hidden="true" />
              </span>
            </h1>

            <p
              className="text-[15.5px] sm:text-[16.5px] font-normal leading-[1.68] max-w-[54ch] text-pretty"
              style={{ color: 'var(--text-body)' }}
            >
              Akses pustaka prompt terstruktur (GPT &amp; Gemini), alur penulisan BAB 1–5
              Kuantitatif &amp; Kualitatif, validasi sitasi asli Mendeley, hingga strategi parafrase
              akademik yang ramah Turnitin dan AI detector dalam satu Member Hub terpadu.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {activeUser ? (
                <Link href="/home" className="btn-emerald !py-3.5 !px-6 !text-[14px] !font-semibold min-h-[48px]">
                  <span>Masuk ke Ruang Belajar ({activeUser.nama})</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <>
                  <Link
                    href="/login?mode=register"
                    className="btn-emerald !py-3.5 !px-6 !text-[14px] !font-semibold min-h-[48px]"
                  >
                    <span>Daftar Member Sekarang</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <button
                    type="button"
                    disabled={demoLoading}
                    onClick={() => void handleStartDemo()}
                    className="btn-outline !py-3.5 !px-5 !text-[14px] min-h-[48px]"
                  >
                    <PlayCircle className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                    <span>{demoLoading ? 'Membuka Demo...' : 'Coba Demo Gratis'}</span>
                  </button>
                </>
              )}
            </div>

            {/* Live Stats Row (Data Riil dari Supabase) */}
            <div
              className="grid grid-cols-3 gap-4 sm:gap-6 pt-5 max-w-md border-t"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <div>
                <div
                  className="text-[24px] sm:text-[28px] font-bold tracking-[-0.02em] leading-none"
                  style={{ color: 'var(--primary)' }}
                >
                  {data.totalModules}+
                </div>
                <div className="text-[12px] mt-1.5 font-medium" style={{ color: 'var(--text-muted)' }}>
                  Modul Kurikulum
                </div>
              </div>
              <div>
                <div
                  className="text-[24px] sm:text-[28px] font-bold tracking-[-0.02em] leading-none"
                  style={{ color: 'var(--text-main)' }}
                >
                  {data.totalLessons}+
                </div>
                <div className="text-[12px] mt-1.5 font-medium" style={{ color: 'var(--text-muted)' }}>
                  Materi &amp; Prompt
                </div>
              </div>
              <div>
                <div
                  className="text-[24px] sm:text-[28px] font-bold tracking-[-0.02em] leading-none"
                  style={{ color: 'var(--text-main)' }}
                >
                  {data.totalCategories}
                </div>
                <div className="text-[12px] mt-1.5 font-medium" style={{ color: 'var(--text-muted)' }}>
                  Kategori Fokus
                </div>
              </div>
            </div>
          </div>

          {/* Right: Interactive Academic AI Showcase Card (Bersih tanpa kotak floating overlapping) */}
          <div className="lg:col-span-6">
            <div
              className="surface-card p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.42)] relative overflow-hidden"
              style={{ borderColor: 'var(--primary-border)' }}
            >
              {/* Window Top Bar */}
              <div
                className="flex items-center justify-between gap-3 pb-3.5 mb-4"
                style={{ borderBottom: '1px solid var(--border-color)' }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-400/80 shrink-0" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80 shrink-0" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80 shrink-0" />
                  <span
                    className="ml-2 text-[11.5px] font-mono font-medium truncate"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {activeShowcase.command}
                  </span>
                </div>
                <span
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.08em] shrink-0"
                  style={{
                    background: 'var(--primary-subtle)',
                    color: 'var(--primary)',
                  }}
                >
                  Preview Interaktif
                </span>
              </div>

              {/* Interactive Topic Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-4">
                {SHOWCASE_TABS.map((tab, idx) => {
                  const isActive = idx === activeShowcaseIdx;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveShowcaseIdx(idx)}
                      className="px-3.5 py-1.5 rounded-lg text-[12px] font-semibold whitespace-nowrap transition-all cursor-pointer border"
                      style={
                        isActive
                          ? {
                              background: 'var(--primary)',
                              borderColor: 'var(--primary)',
                              color: isLightTheme ? '#FFFFFF' : '#060a08',
                            }
                          : {
                              background: 'var(--bg-surface)',
                              borderColor: 'var(--border-color)',
                              color: 'var(--text-body)',
                            }
                      }
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Active Showcase Panel */}
              <div key={activeShowcase.id} className="space-y-4 animate-fade-in">
                <div>
                  <div
                    className="text-[11px] font-semibold uppercase tracking-[0.1em] mb-1.5"
                    style={{ color: 'var(--primary)' }}
                  >
                    {activeShowcase.badge}
                  </div>
                  <h2
                    className="text-[17px] sm:text-[18.5px] font-bold tracking-[-0.015em] leading-snug"
                    style={{ color: 'var(--text-main)' }}
                  >
                    {activeShowcase.title}
                  </h2>
                  <p className="text-[13.5px] mt-1.5 leading-[1.6] text-pretty" style={{ color: 'var(--text-body)' }}>
                    {activeShowcase.description}
                  </p>
                </div>

                {/* Code / Prompt Terminal Block */}
                <div
                  className="rounded-xl p-4 font-mono text-[12px] leading-[1.65] overflow-x-auto"
                  style={{
                    background: isLightTheme ? '#0F172A' : '#050806',
                    border: '1px solid rgba(0, 220, 130, 0.22)',
                    color: '#E2E8F0',
                  }}
                >
                  <pre className="whitespace-pre-wrap break-words m-0">{activeShowcase.snippet}</pre>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {activeShowcase.metrics.map((m) => (
                      <span
                        key={m}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11.5px] font-medium"
                        style={{
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-main)',
                        }}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--primary)' }} />
                        <span>{m}</span>
                      </span>
                    ))}
                  </div>
                  <a
                    href="#kurikulum"
                    onClick={() => handleNavClick('kurikulum')}
                    className="text-xs font-semibold inline-flex items-center gap-1 hover:underline shrink-0"
                    style={{ color: 'var(--primary)' }}
                  >
                    <span>Lihat Kurikulum</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== BENTO GRID KEUNGGULAN ==================== */}
      <section id="keunggulan" className="scroll-mt-24 py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1280px] mx-auto space-y-10">
          <div className="landing-reveal max-w-2xl space-y-3">
            <div
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10.5px] font-semibold uppercase tracking-[0.12em]"
              style={{
                background: 'var(--primary-subtle)',
                border: '1px solid var(--primary-border)',
                color: 'var(--primary)',
              }}
            >
              Keunggulan Ekosistem
            </div>
            <h2
              className="text-[clamp(1.6rem,2.8vw,2.2rem)] font-bold tracking-[-0.025em] leading-[1.18] text-balance"
              style={{ color: 'var(--text-main)' }}
            >
              Dirancang Khusus untuk Kualitas Riset &amp; Karya Ilmiah Anda
            </h2>
            <p className="text-[15px] leading-[1.68] max-w-[58ch] text-pretty" style={{ color: 'var(--text-body)' }}>
              Bukan sekadar kumpulan prompt acak — setiap modul disusun sistematis mengikuti standar
              penulisan akademik, validitas referensi, dan kemudahan praktik langsung.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                icon: GraduationCap,
                title: 'Blueprint Skripsi, Tesis & Scopus',
                desc: 'Alur lengkap Kuantitatif, Kualitatif, RnD, Jurnal Scopus hingga Buku Ajar—mulai dari Judul, Research Gap, Kerangka Berpikir, hingga BAB 5.',
              },
              {
                icon: BookMarked,
                title: 'Anti Sitasi Bodong (Mendeley)',
                desc: 'Panduan konkret mengubah sitasi fiktif hasil AI menjadi referensi jurnal bereputasi yang terverifikasi & tersinkron rapi di Mendeley.',
              },
              {
                icon: FileCheck2,
                title: 'Parafrase Ramah Turnitin & AI Detector',
                desc: 'Skill & prompt parafrase ilmiah untuk menghasilkan narasi natural layaknya peneliti manusia tanpa merusak ketajaman argumen akademik.',
              },
              {
                icon: Terminal,
                title: 'Split-Screen Player & Salin 1-Klik',
                desc: 'Ruang belajar dua kolom modern dengan blok prompt bergaya terminal, tombol Salin 1-klik, dan fitur Simpan Snippet ke koleksi favorit.',
              },
              {
                icon: TrendingUp,
                title: 'Dashboard & Kalender Konsistensi',
                desc: 'Pantau persentase kelulusan modul, total waktu belajar, dan rekam jejak harian melalui Kalender Belajar Bulanan interaktif.',
              },
              {
                icon: Code2,
                title: 'Resource Hub & Update Berkelanjutan',
                desc: 'Akses tautan parafrase pilihan, folder Drive Member, dan pembaruan prompt terbaru langsung dari satu portal tanpa tercecer.',
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  onMouseMove={handleSpotlightMove}
                  style={{ ['--reveal-delay' as string]: `${idx * 65}ms` }}
                  className="landing-reveal spotlight-card surface-card surface-card-hover p-6 flex flex-col gap-4"
                >
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      background: 'var(--primary-subtle)',
                      border: '1px solid var(--primary-border)',
                      color: 'var(--primary)',
                    }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3
                      className="text-[16.5px] font-extrabold mb-1.5"
                      style={{ color: 'var(--text-main)' }}
                    >
                      {item.title}
                    </h3>
                    <p className="text-[13.5px] leading-relaxed" style={{ color: 'var(--text-body)' }}>
                      {item.desc}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== INTERACTIVE CURRICULUM EXPLORER (LIVE SUPABASE) ==================== */}
      <section
        id="kurikulum"
        className="scroll-mt-24 py-16 sm:py-24 px-4 sm:px-6 lg:px-8"
        style={{
          background: isLightTheme
            ? 'rgba(15, 23, 42, 0.025)'
            : 'linear-gradient(180deg, rgba(0,220,130,0.03) 0%, transparent 100%)',
          borderTop: '1px solid var(--border-color)',
          borderBottom: '1px solid var(--border-color)',
        }}
      >
        <div className="max-w-[1280px] mx-auto space-y-8">
          <div className="landing-reveal flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2.5">
              <div
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10.5px] font-semibold uppercase tracking-[0.12em]"
                style={{
                  background: 'var(--primary-subtle)',
                  border: '1px solid var(--primary-border)',
                  color: 'var(--primary)',
                }}
              >
                Kurikulum Real-Time ({data.totalModules} Modul • {data.totalLessons} Materi)
              </div>
              <h2
                className="text-[clamp(1.6rem,2.8vw,2.2rem)] font-bold tracking-[-0.025em] leading-[1.18] text-balance"
                style={{ color: 'var(--text-main)' }}
              >
                Jelajahi Seluruh Peta Materi Kelas
              </h2>
              <p className="text-[14.5px] leading-[1.65]" style={{ color: 'var(--text-body)' }}>
                Daftar modul di bawah ini tersinkron langsung dengan portal LMS Academy AI. Filter
                berdasarkan fokus kebutuhan riset Anda.
              </p>
            </div>

            <Link
              href={activeUser ? '/modul' : '/login?mode=register'}
              className="btn-outline-emerald shrink-0 self-start md:self-auto"
            >
              <BookOpen className="w-4 h-4" />
              <span>{activeUser ? 'Buka Semua di Portal' : 'Akses Penuh Sebagai Member'}</span>
            </Link>
          </div>

          {/* Filter Pills */}
          <div className="landing-reveal flex items-center gap-2 overflow-x-auto pb-2">
            {categoryEntries.map(([catName, count]) => {
              const isActive = catName === activeCategory;
              return (
                <button
                  key={catName}
                  type="button"
                  onClick={() => {
                    setActiveCategory(catName);
                    setShowAllModules(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold border whitespace-nowrap transition-all cursor-pointer min-h-[38px]"
                  style={
                    isActive
                      ? {
                          background: 'var(--primary)',
                          borderColor: 'var(--primary)',
                          color: isLightTheme ? '#FFFFFF' : '#060a08',
                        }
                      : {
                          background: 'var(--bg-card)',
                          borderColor: 'var(--border-color)',
                          color: 'var(--text-body)',
                        }
                  }
                >
                  <span>{catName}</span>
                  <span className="opacity-75">({count})</span>
                </button>
              );
            })}
          </div>

          {/* Curriculum Preview Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleModules.map((mod, idx) => (
              <div
                key={mod.id}
                onMouseMove={handleSpotlightMove}
                className="spotlight-card surface-card surface-card-hover p-5 flex flex-col justify-between gap-4 animate-fade-in"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="px-2.5 py-1 rounded-full text-[10.5px] font-bold uppercase tracking-wider truncate max-w-[70%]"
                      style={{
                        background: 'var(--primary-subtle)',
                        border: '1px solid var(--primary-border)',
                        color: 'var(--primary)',
                      }}
                    >
                      {mod.kategori}
                    </span>
                    <span
                      className="text-[11px] font-mono font-semibold shrink-0"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      #{String(idx + 1).padStart(2, '0')}
                    </span>
                  </div>

                  <h3
                    className="text-[15.5px] font-extrabold leading-snug line-clamp-2"
                    style={{ color: 'var(--text-main)' }}
                  >
                    {mod.judul}
                  </h3>

                  {mod.deskripsi && (
                    <p
                      className="text-[12.5px] leading-relaxed line-clamp-2"
                      style={{ color: 'var(--text-body)' }}
                    >
                      {mod.deskripsi}
                    </p>
                  )}
                </div>

                <div
                  className="pt-3.5 flex items-center justify-between gap-2 text-xs"
                  style={{ borderTop: '1px solid var(--border-color)' }}
                >
                  <div className="flex items-center gap-3 font-medium" style={{ color: 'var(--text-muted)' }}>
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5" style={{ color: 'var(--primary)' }} />
                      {mod.totalMateri} Materi
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {mod.totalDurationLabel}
                    </span>
                  </div>

                  <Link
                    href={activeUser ? `/learn/${encodeURIComponent(mod.id)}` : '/login?mode=register'}
                    className="inline-flex items-center gap-1 font-bold hover:underline"
                    style={{ color: 'var(--primary)' }}
                  >
                    {!activeUser && <Lock className="w-3 h-3" />}
                    <span>{activeUser ? 'Buka' : 'Akses'}</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {filteredModules.length > 9 && (
            <div className="text-center pt-2">
              <button
                type="button"
                onClick={() => setShowAllModules((v) => !v)}
                className="btn-outline !px-6 !py-2.5"
              >
                <span>
                  {showAllModules
                    ? 'Tampilkan Lebih Ringkas'
                    : `Lihat Semua ${filteredModules.length} Modul di Kategori Ini`}
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-200 ${showAllModules ? 'rotate-180' : ''}`}
                />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ==================== ALUR BELAJAR 4 LANGKAH (INTERACTIVE) ==================== */}
      <section id="alur" className="scroll-mt-24 py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1280px] mx-auto space-y-10">
          <div className="landing-reveal text-center max-w-2xl mx-auto space-y-3">
            <div
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10.5px] font-semibold uppercase tracking-[0.12em]"
              style={{
                background: 'var(--primary-subtle)',
                border: '1px solid var(--primary-border)',
                color: 'var(--primary)',
              }}
            >
              Roadmap Terarah
            </div>
            <h2
              className="text-[clamp(1.6rem,2.8vw,2.2rem)] font-bold tracking-[-0.025em] leading-[1.18] text-balance"
              style={{ color: 'var(--text-main)' }}
            >
              4 Langkah Sistematis Menuju Naskah Ilmiah Berkualitas
            </h2>
            <p className="text-[14.5px] leading-[1.65]" style={{ color: 'var(--text-body)' }}>
              Klik setiap tahap untuk melihat fokus pembelajaran dan luaran konkret yang Anda
              dapatkan di dalam portal.
            </p>
          </div>

          <div className="landing-reveal grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Step Selector List */}
            <div className="lg:col-span-5 space-y-2.5">
              {WORKFLOW_STEPS.map((item, idx) => {
                const Icon = item.icon;
                const isActive = idx === activeStepIdx;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => setActiveStepIdx(idx)}
                    className="w-full text-left p-4 rounded-2xl border transition-all duration-200 flex items-center gap-3.5 cursor-pointer"
                    style={
                      isActive
                        ? {
                            background: 'var(--primary-subtle)',
                            borderColor: 'var(--primary)',
                          }
                        : {
                            background: 'var(--bg-card)',
                            borderColor: 'var(--border-color)',
                          }
                    }
                  >
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center font-mono text-xs font-extrabold shrink-0"
                      style={
                        isActive
                          ? {
                              background: 'var(--primary)',
                              color: isLightTheme ? '#FFFFFF' : '#060a08',
                            }
                          : {
                              background: 'var(--bg-surface)',
                              color: 'var(--text-muted)',
                            }
                      }
                    >
                      {item.step}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div
                        className="text-[11px] font-bold uppercase tracking-wider"
                        style={{ color: isActive ? 'var(--primary)' : 'var(--text-muted)' }}
                      >
                        {item.short}
                      </div>
                      <div
                        className="text-[14px] font-bold truncate"
                        style={{ color: 'var(--text-main)' }}
                      >
                        {item.title}
                      </div>
                    </div>
                    <Icon
                      className="w-4 h-4 shrink-0"
                      style={{ color: isActive ? 'var(--primary)' : 'var(--text-muted)' }}
                    />
                  </button>
                );
              })}
            </div>

            {/* Active Step Detail Card */}
            <div
              key={activeWorkflow.step}
              className="lg:col-span-7 surface-card p-6 sm:p-8 flex flex-col justify-between gap-6 animate-fade-in"
              style={{
                background:
                  'linear-gradient(135deg, rgba(0, 220, 130, 0.1) 0%, var(--bg-card) 65%)',
                borderColor: 'var(--primary-border)',
              }}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <span
                    className="px-3 py-1 rounded-full text-xs font-mono font-bold"
                    style={{
                      background: 'var(--primary-subtle)',
                      color: 'var(--primary)',
                    }}
                  >
                    TAHAP {activeWorkflow.step} / 04
                  </span>
                  <activeWorkflow.icon className="w-7 h-7" style={{ color: 'var(--primary)' }} />
                </div>

                <h3
                  className="text-[22px] sm:text-[26px] font-extrabold leading-snug"
                  style={{ color: 'var(--text-main)' }}
                >
                  {activeWorkflow.title}
                </h3>

                <p className="text-[14.5px] leading-relaxed" style={{ color: 'var(--text-body)' }}>
                  {activeWorkflow.desc}
                </p>
              </div>

              <div
                className="p-4 rounded-xl flex flex-wrap items-center justify-between gap-3"
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <div>
                  <div
                    className="text-[10.5px] font-bold uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Output &amp; Target Tahap Ini
                  </div>
                  <div className="text-sm font-bold mt-0.5" style={{ color: 'var(--primary)' }}>
                    {activeWorkflow.deliverable}
                  </div>
                </div>
                <Link
                  href={activeUser ? '/home' : '/login?mode=register'}
                  className="btn-emerald !py-2 !px-4 !text-xs"
                >
                  <span>Mulai Sekarang</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== TESTIMONI MEMBER (LIVE SUPABASE) ==================== */}
      {data.testimonials.length > 0 && (
        <section
          id="testimoni"
          className="scroll-mt-24 py-16 sm:py-24 px-4 sm:px-6 lg:px-8"
          style={{
            borderTop: '1px solid var(--border-color)',
            borderBottom: '1px solid var(--border-color)',
          }}
        >
          <div className="max-w-[1280px] mx-auto space-y-10">
            <div className="landing-reveal text-center max-w-2xl mx-auto space-y-3">
              <div
                className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10.5px] font-semibold uppercase tracking-[0.12em]"
                style={{ background: 'rgba(245, 158, 11, 0.14)', color: '#F59E0B' }}
              >
                <Star className="w-3.5 h-3.5" fill="currentColor" />
                <span>Cerita Nyata Member</span>
              </div>
              <h2
                className="text-[clamp(1.6rem,2.8vw,2.2rem)] font-bold tracking-[-0.025em] leading-[1.18] text-balance"
                style={{ color: 'var(--text-main)' }}
              >
                Apa Kata Peserta Academy AI?
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {data.testimonials.map((t, idx) => (
                <article
                  key={t.id}
                  style={{ ['--reveal-delay' as string]: `${idx * 75}ms` }}
                  className="landing-reveal surface-card surface-card-hover p-6 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-center gap-1 text-amber-400">
                      {Array.from({ length: 5 }).map((_, starIdx) => (
                        <Star
                          key={starIdx}
                          className={`w-4 h-4 ${starIdx < t.rating ? 'text-amber-400' : 'opacity-25'}`}
                          fill={starIdx < t.rating ? 'currentColor' : 'none'}
                        />
                      ))}
                    </div>
                    <p
                      className="text-[13.5px] leading-relaxed italic"
                      style={{ color: 'var(--text-body)' }}
                    >
                      &ldquo;{t.isi}&rdquo;
                    </p>
                  </div>

                  <div
                    className="flex items-center gap-3 pt-3.5"
                    style={{ borderTop: '1px solid var(--border-color)' }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getAvatarUrl(t.nama)}
                      alt={t.nama}
                      className="w-10 h-10 rounded-full shrink-0"
                      style={{ border: '1.5px solid var(--primary)' }}
                    />
                    <div className="min-w-0">
                      <div
                        className="text-[13.5px] font-bold truncate"
                        style={{ color: 'var(--text-main)' }}
                      >
                        {t.nama}
                      </div>
                      <div
                        className="text-[11.5px] font-semibold truncate"
                        style={{ color: 'var(--primary)' }}
                      >
                        {t.profesi}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ==================== FAQ ACCORDION ==================== */}
      <section id="faq" className="scroll-mt-24 py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[880px] mx-auto space-y-8">
          <div className="landing-reveal text-center space-y-2.5">
            <div
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10.5px] font-semibold uppercase tracking-[0.12em]"
              style={{
                background: 'var(--primary-subtle)',
                border: '1px solid var(--primary-border)',
                color: 'var(--primary)',
              }}
            >
              Pertanyaan Umum
            </div>
            <h2
              className="text-[clamp(1.6rem,2.8vw,2.2rem)] font-bold tracking-[-0.025em] leading-[1.18] text-balance"
              style={{ color: 'var(--text-main)' }}
            >
              Hal yang Sering Ditanyakan
            </h2>
          </div>

          <div className="landing-reveal space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={item.q}
                  className="surface-card overflow-hidden transition-colors"
                  style={isOpen ? { borderColor: 'var(--primary-border)' } : undefined}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full text-left px-5 py-4 min-h-[54px] flex items-center justify-between gap-4 cursor-pointer"
                  >
                    <span
                      className="text-[14.5px] font-bold leading-snug"
                      style={{ color: 'var(--text-main)' }}
                    >
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-300 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      style={{ color: isOpen ? 'var(--primary)' : 'var(--text-muted)' }}
                    />
                  </button>
                  <div className="faq-panel" data-open={isOpen ? 'true' : 'false'}>
                    <div>
                      <p
                        className="px-5 pb-4 text-[13.5px] leading-relaxed"
                        style={{ color: 'var(--text-body)' }}
                      >
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== FINAL CTA BANNER ==================== */}
      <section className="pb-16 sm:pb-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1280px] mx-auto">
          <div
            className="landing-reveal relative overflow-hidden rounded-[24px] p-7 sm:p-12 text-center space-y-6 shadow-[0_20px_50px_rgba(0,0,0,0.4)]"
            style={{
              background:
                'linear-gradient(135deg, rgba(0, 220, 130, 0.16) 0%, var(--bg-card) 55%, rgba(56, 189, 248, 0.08) 100%)',
              border: '1px solid var(--primary-border)',
            }}
          >
            <h2
              className="text-[clamp(1.65rem,3vw,2.35rem)] font-bold tracking-[-0.025em] leading-[1.16] text-balance max-w-2xl mx-auto"
              style={{ color: 'var(--text-main)' }}
            >
              Siap Mengakselerasi Riset &amp; Karya Ilmiah Anda Hari Ini?
            </h2>
            <p
              className="text-[14.5px] sm:text-[15.5px] max-w-xl mx-auto leading-relaxed"
              style={{ color: 'var(--text-body)' }}
            >
              Bergabunglah di Academy AI Member Hub dan akses langsung seluruh {data.totalModules}+
              modul kurikulum, {data.totalLessons}+ materi &amp; prompt teruji, serta panduan
              Mendeley &amp; parafrase akademik.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {activeUser ? (
                <Link href="/home" className="btn-emerald !py-3.5 !px-7 !text-[14.5px] min-h-[48px]">
                  <span>Masuk Portal LMS Sekarang</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <>
                  <Link
                    href="/login?mode=register"
                    className="btn-emerald !py-3.5 !px-7 !text-[14.5px] min-h-[48px]"
                  >
                    <span>Daftar Member Sekarang</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <button
                    type="button"
                    disabled={demoLoading}
                    onClick={() => void handleStartDemo()}
                    className="btn-outline !py-3.5 !px-6 !text-[14px] min-h-[48px]"
                  >
                    <PlayCircle className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                    <span>{demoLoading ? 'Membuka Demo...' : 'Coba Demo Gratis'}</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleConsultWhatsApp}
                className="btn-outline-emerald !py-3.5 !px-6 !text-[14px] min-h-[48px]"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Konsultasi Admin (WA)</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== FOOTER ==================== */}
      <footer
        className="py-8 px-4 sm:px-6 lg:px-8 safe-bottom"
        style={{
          borderTop: '1px solid var(--border-color)',
          background: 'var(--bg-sidebar)',
        }}
      >
        <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandLogo subtitle="MEMBER HUB" />
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs" style={{ color: 'var(--text-muted)' }}>
            <a href="#keunggulan" className="hover:text-[var(--primary)] transition-colors">
              Keunggulan
            </a>
            <a href="#kurikulum" className="hover:text-[var(--primary)] transition-colors">
              Kurikulum
            </a>
            <Link href={activeUser ? '/home' : '/login'} className="hover:text-[var(--primary)] transition-colors">
              {activeUser ? 'Portal LMS' : 'Login Member'}
            </Link>
            <span>•</span>
            <span>&copy; {new Date().getFullYear()} Academy AI Member Hub</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
