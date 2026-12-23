'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  Shield,
  User,
  Zap,
} from 'lucide-react';
import { BrandLogo } from '@/components/lms/BrandLogo';
import { useToast } from '@/components/ui/ToastProvider';

function LoginPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [showPass, setShowPass] = useState(false);

  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState<'Member' | 'Admin' | null>(null);
  const [errorBanner, setErrorBanner] = useState('');
  const [pendingDialog, setPendingDialog] = useState<{ open: boolean; name: string; email: string }>({
    open: false,
    name: '',
    email: '',
  });

  const [namaLengkap, setNamaLengkap] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regLoading, setRegLoading] = useState(false);

  useEffect(() => {
    if (searchParams.get('mode') === 'register') {
      setTab('register');
    }
  }, [searchParams]);

  async function handleQuickDemo(role: 'Member' | 'Admin') {
    if (demoLoading) return;
    setDemoLoading(role);
    setErrorBanner('');
    try {
      const res = await fetch('/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast(json.message || 'Gagal memulai Mode Demo.', 'danger');
        return;
      }
      showToast(json.message, 'info');
      router.push('/home');
      router.refresh();
    } catch {
      showToast('Koneksi bermasalah saat membuka Mode Demo.', 'danger');
    } finally {
      setDemoLoading(null);
    }
  }

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loginLoading) return;
    setErrorBanner('');
    setLoginLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password: loginPassword,
        }),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        const msg = json.message || 'Login gagal. Periksa kembali kredensial Anda.';
        setErrorBanner(msg);
        showToast(msg, 'danger');
        return;
      }

      showToast(
        `Login berhasil! Selamat datang kembali, ${json.user?.nama || json.user?.username || 'Member'}`,
        'success'
      );
      router.push('/home');
      router.refresh();
    } catch {
      const msg = 'Terjadi kesalahan jaringan saat menghubungi server.';
      setErrorBanner(msg);
      showToast(msg, 'danger');
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleRegisterSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (regLoading) return;
    setErrorBanner('');
    setRegLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          namaLengkap: namaLengkap.trim(),
          email: email.trim(),
          username: username.trim(),
          whatsapp: whatsapp.trim(),
          password: regPassword,
        }),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        const msg = json.message || 'Pendaftaran gagal.';
        setErrorBanner(msg);
        showToast(msg, 'danger');
        return;
      }

      const regName = namaLengkap.trim();
      const regMail = email.trim();
      setPendingDialog({ open: true, name: regName, email: regMail });
      setTab('login');
      setIdentifier(regMail);
      setNamaLengkap('');
      setEmail('');
      setUsername('');
      setWhatsapp('');
      setRegPassword('');
    } catch {
      const msg = 'Terjadi kesalahan jaringan saat mendaftar.';
      setErrorBanner(msg);
      showToast(msg, 'danger');
    } finally {
      setRegLoading(false);
    }
  }

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center p-5 relative z-[1]">
      <div className="w-full max-w-[450px] mb-3 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors"
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-body)',
          }}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Kembali ke Beranda</span>
        </Link>
      </div>
      <div className="w-full max-w-[450px] surface-card p-7 sm:p-8 shadow-[0_24px_50px_rgba(0,0,0,0.55)] animate-fade-in">
        <div className="flex flex-col items-center text-center mb-6">
          <BrandLogo subtitle="MEMBER HUB" />
          <h1 className="text-[20px] font-extrabold mt-4" style={{ color: 'var(--text-main)' }}>
            {tab === 'login' ? 'Masuk ke Academy AI' : 'Daftar Akun Member Baru'}
          </h1>
          <p className="text-[12.5px] mt-1" style={{ color: 'var(--text-body)' }}>
            Akses kurikulum modul pembelajaran dan tracking progres Anda.
          </p>
        </div>

        {/* Quick Demo Login (1-Click Sandbox) */}
        <div
          className="rounded-xl p-3.5 mb-5"
          style={{
            background: 'var(--primary-subtle)',
            border: '1px dashed var(--primary-border)',
          }}
        >
          <div
            className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider mb-2.5"
            style={{ color: 'var(--primary)' }}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Quick Demo Login (Sekali Klik)</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={demoLoading !== null}
              onClick={() => void handleQuickDemo('Member')}
              className="btn-emerald !py-2 !px-3 !text-xs !rounded-lg"
            >
              <User className="w-3.5 h-3.5" />
              <span>{demoLoading === 'Member' ? 'Membuka...' : 'Login sbg Member'}</span>
            </button>
            <button
              type="button"
              disabled={demoLoading !== null}
              onClick={() => void handleQuickDemo('Admin')}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white transition-all cursor-pointer disabled:opacity-60"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>{demoLoading === 'Admin' ? 'Membuka...' : 'Login sbg Admin'}</span>
            </button>
          </div>
        </div>

        {errorBanner && (
          <div className="mb-4 rounded-xl bg-red-500/10 border border-red-500/30 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
            <span>{errorBanner}</span>
          </div>
        )}

        {tab === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-body)' }}>
                Email atau Username
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="nama@email.com atau username"
                  required
                  autoComplete="username"
                  className="input-dark !pl-10"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-body)' }}>
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
                  className="input-dark !pl-10 !pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                  aria-label="Tampilkan sandi"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loginLoading} className="btn-emerald w-full mt-2">
              <span>{loginLoading ? 'Memverifikasi...' : 'Masuk Sekarang'}</span>
              {!loginLoading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-body)' }}>
                Nama Lengkap
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  value={namaLengkap}
                  onChange={(e) => setNamaLengkap(e.target.value)}
                  placeholder="Nama Anda"
                  required
                  className="input-dark !pl-10"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-body)' }}>
                Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  required
                  className="input-dark !pl-10"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-body)' }}>
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="contoh: archana"
                  required
                  minLength={3}
                  className="input-dark"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-body)' }}>
                  WhatsApp
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    required
                    className="input-dark !pl-9"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-body)' }}>
                Password (Minimal 6 karakter)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  required
                  minLength={6}
                  className="input-dark !pl-10 !pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={regLoading} className="btn-emerald w-full mt-2">
              <span>{regLoading ? 'Mendaftarkan...' : 'Daftar Sekarang'}</span>
              {!regLoading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        )}

        <div className="text-center mt-5 text-[12.5px]" style={{ color: 'var(--text-body)' }}>
          <span>{tab === 'login' ? 'Belum punya akun?' : 'Sudah memiliki akun?'}</span>{' '}
          <button
            type="button"
            onClick={() => {
              setTab(tab === 'login' ? 'register' : 'login');
              setErrorBanner('');
            }}
            className="font-bold hover:underline cursor-pointer"
            style={{ color: 'var(--primary)' }}
          >
            {tab === 'login' ? 'Daftar Member Baru' : 'Masuk di Sini'}
          </button>
        </div>
      </div>

      {/* Pending Approval Success Dialog */}
      {pendingDialog.open && (
        <div
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPendingDialog((s) => ({ ...s, open: false }));
          }}
        >
          <div className="w-full max-w-[440px] surface-card p-7 text-center animate-fade-in">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4"
              style={{ background: 'var(--primary-subtle)', color: 'var(--primary)' }}
            >
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 className="text-[19px] font-extrabold mb-2" style={{ color: 'var(--text-main)' }}>
              Pendaftaran Berhasil!
            </h3>
            <p className="text-[13.5px] leading-relaxed mb-6" style={{ color: 'var(--text-body)' }}>
              Akun Anda atas nama{' '}
              <strong style={{ color: 'var(--text-main)' }}>{pendingDialog.name}</strong> (
              {pendingDialog.email}) berhasil didaftarkan dengan status{' '}
              <strong className="text-amber-400">Menunggu Persetujuan Admin</strong>. Administrator
              akan memeriksa dan mengaktifkan akun Anda sebelum Anda dapat masuk.
            </p>
            <button
              type="button"
              onClick={() => setPendingDialog((s) => ({ ...s, open: false }))}
              className="btn-emerald !px-7"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <LoginPageInner />
    </Suspense>
  );
}
