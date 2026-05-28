import { NextResponse } from 'next/server';
import { getDb } from '@/lib/mongodb';
import { setSession, verifyPassword } from '@/lib/auth-server';

export const runtime = 'nodejs';

export async function POST(request) {
  const { email, password } = await request.json();
  const normalizedEmail = email?.trim().toLowerCase();

  const db = await getDb();
  const user = await db.collection('users').findOne({ email: normalizedEmail });

  if (!user || !verifyPassword(password || '', user.password_hash)) {
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
  }

  if (user.role !== 'admin') {
    return NextResponse.json({ error: 'Only admin can sign in' }, { status: 403 });
  }

  const { password_hash, ...safeUser } = user;
  setSession(safeUser);

  return NextResponse.json({ user: safeUser });
}
