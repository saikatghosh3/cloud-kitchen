import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth-server';
import { getDb } from '@/lib/mongodb';

export const runtime = 'nodejs';

export async function PATCH(request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const updates = await request.json();
  const db = await getDb();
  await db.collection('users').updateOne(
    { id: user.id },
    { $set: { ...updates, updated_at: new Date().toISOString() } }
  );

  const updated = await db.collection('users').findOne(
    { id: user.id },
    { projection: { password_hash: 0 } }
  );

  return NextResponse.json(updated);
}

