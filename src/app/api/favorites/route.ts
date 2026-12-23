import { NextResponse } from 'next/server';
import { requireActiveUser } from '@/lib/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { FavoriteItem, FavoriteType } from '@/types/lms';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireActiveUser();
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const tipe = (searchParams.get('type') || 'Semua').trim();

    const supabase = await createServerSupabaseClient();
    let query = supabase
      .from('favorites')
      .select('id, favorite_code, tipe_item, target_id, judul_item, deskripsi_singkat, created_at')
      .eq('user_id', auth.profile.id)
      .order('created_at', { ascending: false });

    if (tipe && tipe !== 'Semua') {
      query = query.eq('tipe_item', tipe);
    }

    const { data: rows, error } = await query;
    if (error) throw new Error(error.message);

    // Untuk favorit bertipe 'Materi', ambil module_id agar tombol "Buka Materi" langsung membuka player pada modulnya
    const lessonIds = (rows || [])
      .filter((r) => r.tipe_item === 'Materi')
      .map((r) => r.target_id);

    const lessonModuleMap = new Map<string, string>();
    if (lessonIds.length > 0) {
      const { data: lessons } = await supabase
        .from('lessons')
        .select('id, module_id')
        .in('id', lessonIds);
      for (const l of lessons || []) {
        lessonModuleMap.set(l.id, l.module_id);
      }
    }

    const data: FavoriteItem[] = (rows || []).map((r) => ({
      id: r.id,
      favoriteCode: r.favorite_code,
      tipe: r.tipe_item as FavoriteType,
      targetId: r.target_id,
      moduleId: r.tipe_item === 'Materi' ? lessonModuleMap.get(r.target_id) : r.target_id,
      judul: r.judul_item,
      deskripsi: r.deskripsi_singkat || '',
      tanggal: r.created_at ? r.created_at.slice(0, 10) : '',
    }));

    return NextResponse.json({ success: true, data });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal memuat daftar favorit.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireActiveUser();
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const tipeItem = String(body?.tipeItem || 'Modul').trim() as FavoriteType;
    const targetId = String(body?.targetId || '').trim();
    const judulItem = String(body?.judulItem || '').trim();
    const deskripsiSingkat = String(body?.deskripsiSingkat || '').trim();

    if (!targetId || !['Modul', 'Materi', 'Snippet'].includes(tipeItem)) {
      return NextResponse.json(
        { success: false, message: 'Data bookmark tidak valid.' },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();
    const { data: existing, error: fetchErr } = await supabase
      .from('favorites')
      .select('id')
      .eq('user_id', auth.profile.id)
      .eq('tipe_item', tipeItem)
      .eq('target_id', targetId)
      .maybeSingle();

    if (fetchErr) throw new Error(fetchErr.message);

    if (existing) {
      const { error: delErr } = await supabase.from('favorites').delete().eq('id', existing.id);
      if (delErr) throw new Error(delErr.message);
      return NextResponse.json({
        success: true,
        saved: false,
        message: 'Item dihapus dari Favorit & Simpan.',
      });
    }

    const { error: insErr } = await supabase.from('favorites').insert({
      user_id: auth.profile.id,
      tipe_item: tipeItem,
      target_id: targetId,
      judul_item: judulItem || 'Materi Tersimpan',
      deskripsi_singkat: deskripsiSingkat,
    });

    if (insErr) throw new Error(insErr.message);

    return NextResponse.json({
      success: true,
      saved: true,
      message: 'Berhasil disimpan ke Favorit!',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal memperbarui favorit.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
