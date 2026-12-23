'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail, Phone, User } from 'lucide-react';
import { BrandLogo } from '@/components/lms/BrandLogo';
import { useToast } from '@/components/ui/ToastProvider';

export default function LoginPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [showPass, setShowPass] = useState(false);

  // Login form state
  const [identifier, setIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');

  // Register form state
  const [namaLengkap, setNamaLengkap] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regLoading, setRegLoading] = useState(false);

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
        `Selamat datang kembali, ${json.user?.nama || json.user?.username || 'Member'}!`,
        'success'
      );
      router.push('/');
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

      showToast(json.message, 'success');
      setTab('login');
      setIdentifier(email.trim());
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
    <div
      className="min-h-screen flex items-center justify-center p-5"
      style={{
        background:
          'radial-gradient(circle at top right, rgba(0, 229, 153, 0.09) 0%, transparent 55%), #070B11',
      }}
    >
      <div className="w-full max-w-[440px] rounded-[20px] bg-[#0F172A] border border-[#1E293B] p-7 sm:p-8 shadow-[0_24px_48px_rgba(0,0,0,0.55)] animate-fade-in">
        <div className="mb-6">
          <BrandLogo subtitle="LMS MENTORING PRIVAT" />
        </div>

        {/* Auth Tab Switcher */}
        <div className="grid grid-cols-2 bg-[#0B111D] p-1 rounded-xl mb-6 border border-white/[0.04]">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setErrorBanner('');
            }}
            className={`py-2 text-[13px] font-semibold rounded-lg transition-all cursor-pointer ${
              tab === 'login'
                ? 'bg-[#0F172A] text-[#00E599] shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setErrorBanner('');
            }}
            className={`py-2 text-[13px] font-semibold rounded-lg transition-all cursor-pointer ${
              tab === 'register'
                ? 'bg-[#0F172A] text-[#00E599] shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Daftar Akun
          </button>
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
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                Email atau Username
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
                  aria-label="Tampilkan sandi"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="btn-emerald w-full mt-2"
            >
              <span>{loginLoading ? 'Memverifikasi...' : 'Masuk ke Academy AI'}</span>
              {!loginLoading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                Nama Lengkap Member
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={namaLengkap}
                  onChange={(e) => setNamaLengkap(e.target.value)}
                  placeholder="Nama lengkap Anda"
                  required
                  className="input-dark !pl-10"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                Alamat Email Aktif
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                  Username Pilihan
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
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                  Nomor WhatsApp
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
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
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                Kata Sandi (Minimal 6 karakter)
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
                  aria-label="Tampilkan sandi"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={regLoading}
              className="btn-emerald w-full mt-2"
            >
              <span>{regLoading ? 'Mendaftarkan...' : 'Daftar Menjadi Member'}</span>
              {!regLoading && <ArrowRight className="w-4 h-4" />}
            </button>

            <p className="text-[11.5px] text-slate-400 text-center pt-1 leading-relaxed">
              Pendaftaran baru berstatus <span className="text-amber-300 font-semibold">Pending</span>{' '}
              hingga diverifikasi oleh Admin Academy AI.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
