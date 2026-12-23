import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { requireActiveUser } from '@/lib/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { FavoriteItem, FavoriteType } from '@/types/lms';

export const dynamic = 'force-dynamic';

interface FavoriteRow {
  id: string;
  favorite_code: string;
  tipe_item: FavoriteType;
  target_id: string;
  judul_item: string;
  deskripsi_singkat?: string;
  extra_meta?: {
    lang?: string;
    code?: string;
    moduleTitle?: string;
  };
  created_at: string;
}

export async function GET(request: Request) {
  const auth = await requireActiveUser(true);
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  if (auth.profile.isDemo) {
    return NextResponse.json({ success: true, data: [] });
  }

  try {
    const { searchParams } = new URL(request.url);
    const tipe = (searchParams.get('type') || 'Semua').trim();

    const supabase = await createServerSupabaseClient();
    let query = supabase
      .from('favorites')
      .select('*')
      .eq('user_id', auth.profile.id)
      .order('created_at', { ascending: false });

    if (tipe && tipe !== 'Semua') {
      query = query.eq('tipe_item', tipe);
    }

    const { data: rows, error } = await query;
    if (error) throw new Error(error.message);

    const typedRows = (rows || []) as FavoriteRow[];
    const lessonIds = typedRows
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

    const data: FavoriteItem[] = typedRows.map((r) => ({
      id: r.id,
      favoriteCode: r.favorite_code,
      tipe: r.tipe_item,
      targetId: r.target_id,
      moduleId: r.tipe_item === 'Materi' ? lessonModuleMap.get(r.target_id) : r.target_id,
      judul: r.judul_item,
      deskripsi: r.deskripsi_singkat || '',
      extraMeta: r.extra_meta || undefined,
      tanggal: r.created_at ? r.created_at.slice(0, 10) : '',
    }));

    return NextResponse.json({ success: true, data });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal memuat daftar favorit.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireActiveUser(false);
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const tipeItem = String(body?.tipeItem || 'Modul').trim() as FavoriteType;
    const rawTargetId = String(body?.targetId || '').trim();
    const judulItem = String(body?.judulItem || '').trim();
    const deskripsiSingkat = String(body?.deskripsiSingkat || '').trim();
    const extraMeta = body?.extraMeta && typeof body.extraMeta === 'object' ? body.extraMeta : null;

    if (!['Modul', 'Materi', 'Snippet'].includes(tipeItem)) {
      return NextResponse.json(
        { success: false, message: 'Tipe item favorit tidak valid.' },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();

    // Hapus by favorite row id (untuk snippet)
    if (body?.action === 'delete' && body?.favoriteId) {
      const { error: delErr } = await supabase
        .from('favorites')
        .delete()
        .eq('id', String(body.favoriteId))
        .eq('user_id', auth.profile.id);
      if (delErr) throw new Error(delErr.message);
      return NextResponse.json({
        success: true,
        saved: false,
        message: 'Snippet dihapus dari Favorit & Simpan.',
      });
    }

    if (tipeItem === 'Snippet') {
      const targetId = randomUUID();
      const insertPayload: Record<string, unknown> = {
        user_id: auth.profile.id,
        tipe_item: 'Snippet',
        target_id: targetId,
        judul_item: judulItem || 'Cuplikan Kode',
        deskripsi_singkat: deskripsiSingkat || extraMeta?.code || '',
      };
      if (extraMeta) {
        insertPayload.extra_meta = extraMeta;
      }

      const { error: insErr } = await supabase.from('favorites').insert(insertPayload);
      if (insErr) {
        // Fallback jika kolom extra_meta belum dimigrasi (0002 belum dijalankan)
        if (insErr.message.includes('extra_meta')) {
          delete insertPayload.extra_meta;
          const retry = await supabase.from('favorites').insert(insertPayload);
          if (retry.error) throw new Error(retry.error.message);
        } else {
          throw new Error(insErr.message);
        }
      }

      return NextResponse.json({
        success: true,
        saved: true,
        message: 'Snippet kode berhasil disimpan ke Favorit!',
      });
    }

    if (!rawTargetId) {
      return NextResponse.json(
        { success: false, message: 'Target ID bookmark wajib diisi.' },
        { status: 400 }
      );
    }

    const { data: existing, error: fetchErr } = await supabase
      .from('favorites')
      .select('id')
      .eq('user_id', auth.profile.id)
      .eq('tipe_item', tipeItem)
      .eq('target_id', rawTargetId)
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
      target_id: rawTargetId,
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
