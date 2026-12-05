import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'crypto';
import { pool, ensureSchema } from '../../../lib/db';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get('ep_access')?.value;
    if (!token || !process.env.DATABASE_URL) {
      return NextResponse.json({ hasAccess: false });
    }

    await ensureSchema();
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const result = await pool.query(
      `SELECT 1 FROM entitlements WHERE access_token_hash = $1 LIMIT 1`,
      [tokenHash]
    );

    return NextResponse.json({ hasAccess: Boolean(result.rowCount) });
  } catch (error) {
    console.error('Access check error:', error);
    return NextResponse.json({ hasAccess: false }, { status: 500 });
  }
}
