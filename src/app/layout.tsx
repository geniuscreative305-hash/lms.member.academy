import type { Metadata } from 'next';
import { Inter, Outfit } from 'next/font/google';
import './globals.css';
import { ToastProvider } from '@/components/ui/ToastProvider';

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-inter',
  display: 'swap',
});

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-outfit',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Academy AI — LMS Mentoring & Kelas Khusus Privat',
  description:
    'Platform Learning Management System (LMS) Mentoring Privat Academy AI dengan kurikulum video, materi dokumen, kalender belajar, dan panel admin.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${inter.variable} ${outfit.variable} dark`}>
      <body className="antialiased bg-[#070B11] text-[#F8FAFC] min-h-screen">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
