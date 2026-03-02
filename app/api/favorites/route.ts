import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { auth } from '../../../auth';
import {
  fetchFavorites,
  addFavorite,
  removeFavorite,
} from '../../lib/data';

// helper to extract user id from auth wrapper
function getUserIdFromReq(req: NextRequest) {
  // auth wrapper will populate req.auth.user if session exists
  // user object may contain id, email, name
  // fall back to email lookup if id missing
  const u = (req as any).auth?.user;
  return u?.id || null;
}

export const GET = auth(async (req: NextRequest) => {
  const userId = getUserIdFromReq(req);
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const favs = await fetchFavorites(userId);
    return NextResponse.json(favs);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to load favorites' }, { status: 500 });
  }
});

export const POST = auth(async (req: NextRequest) => {
  const userId = getUserIdFromReq(req);
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json();
  const { name, href } = body;
  if (typeof name !== 'string' || typeof href !== 'string') {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  try {
    await addFavorite(userId, name, href);
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to add favorite' }, { status: 500 });
  }
});

export const DELETE = auth(async (req: NextRequest) => {
  const userId = getUserIdFromReq(req);
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let href = req.nextUrl.searchParams.get('href');
  if (!href) {
    const body = await req.json().catch(() => ({}));
    href = body.href;
  }

  if (typeof href !== 'string') {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  try {
    await removeFavorite(userId, href);
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: 'Failed to remove favorite' }, { status: 500 });
  }
});
