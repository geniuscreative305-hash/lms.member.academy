import { NextResponse } from 'next/server';
import { requireActiveUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireActiveUser();
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }
  return NextResponse.json({ success: true, user: auth.profile });
}
